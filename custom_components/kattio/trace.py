"""The conversation trace collector (docs/contracts/trace.md): one record per turn, with what every part decided.

Events come from:
- the turn and speech service: pulled from `GET <url>/trace?since=<seq>`;
- the agent service: pulled from `GET <url>/v1/trace?since=<seq>`;
- the voice boxes: the Home Assistant event `esphome.conversation_trace` (fields flat; the ESPHome device is mapped
  to its assist_satellite entity, `t` is stamped on receipt when missing);
- Home Assistant components (the Pi Agent, this integration's notices): the bus event `conversation_trace`.

They are merged into one record per turn: joined on `box_session` + `turn` (the box, the turn service and the speech
service know them), then on `conversation_id`, the satellite (the agent's turn for that device's latest turn) and
`thread`. A record is written once nothing has been added to it for FINAL_S, as one JSON line to
`<config>/kattio/traces/YYYY-MM-DD.jsonl` (the day its turn began). Files older than `trace.keep_d` days are
deleted; with `trace.text: false` transcripts and answers are left out.

Websocket commands (administrators only: traces hold what people said):
- `kattio/trace/list` {date?: "YYYY-MM-DD" (default today), limit?: 1..1000 (100), satellite?, thread?} ->
  {"dates": ["YYYY-MM-DD", ...] newest first, "records": [the records without their events, plus "event_count"
  and "open" (still being merged)], newest first}
- `kattio/trace/get` {record_id, date?} -> the whole record, or null
"""

from __future__ import annotations

import asyncio
from dataclasses import dataclass, field
from datetime import timedelta
import json
import logging
from pathlib import Path
import re
import secrets
import time
from typing import Any

import aiohttp
import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.util import dt as dt_util

from . import tuning as tuning_mod
from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

EVENT_TRACE = "conversation_trace"
EVENT_BOX_TRACE = "esphome.conversation_trace"
DATA_TRACE = f"{DOMAIN}_trace"
DATA_COMMANDS = f"{DOMAIN}_trace_commands"
FOLDER = "kattio/traces"

PULL_S = 5
FLUSH_S = 10
# a record nothing was added to for this long is complete
FINAL_S = 90
# an agent's turn belongs to the latest turn of its satellite that began at most this long before
MATCH_S = 120
CLEAN_S = 6 * 3600
HTTP_TIMEOUT_S = 10
MAX_PULL = 5000
IDS = ("thread", "conversation_id", "satellite", "box_session", "turn")
# what holds what people said, left out with trace.text: false
TEXT_FIELDS = ("text", "heard", "phrase", "prompt", "answer", "partials", "display")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
# outcomes of a turn (trace.md)
NOISE_VERDICTS = ("noise", "drop", "dropped", "dismiss", "dismissed", "not_meant", "ignored")


def _now_ms() -> int:
    return int(time.time() * 1000)


def _number(value: Any) -> Any:
    """ESPHome sends every event field as text: numbers and true/false back to what they are"""
    if not isinstance(value, str):
        return value
    v = value.strip()
    if v in ("true", "false"):
        return v == "true"
    if re.fullmatch(r"-?\d+", v):
        return int(v)
    if re.fullmatch(r"-?\d+\.\d*(e-?\d+)?", v):
        return float(v)
    return value


def box_session(value: Any) -> str | None:
    if value is None or value == "":
        return None
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return f"{value & 0xFFFFFFFF:08x}"
    text = str(value).strip().lower()
    text = text.removeprefix("0x")
    if re.fullmatch(r"[0-9a-f]{1,8}", text):
        return text.rjust(8, "0")
    return text or None


def _strip_text(event: dict[str, Any]) -> dict[str, Any]:
    out = {}
    for k, v in event.items():
        if k in TEXT_FIELDS:
            if k == "partials" and isinstance(v, list):
                out[k] = [{kk: vv for kk, vv in p.items() if kk != "text"} for p in v if isinstance(p, dict)]
            continue
        if k == "parts" and isinstance(v, list):
            out[k] = [p for p in v if isinstance(p, dict)]
            continue
        out[k] = v
    return out


def _speak_phase(event: dict[str, Any]) -> str | None:
    for k in ("phase", "what", "state", "action", "event"):
        if isinstance(event.get(k), str):
            return event[k]
    for k in ("start", "end", "ducked", "stopped"):
        if event.get(k) is True:
            return k
    return None


def summarize(record: dict[str, Any]) -> dict[str, Any]:
    """The record's summary (trace.md): how the turn ended, how fast, with whom, how it came out"""
    events: list[dict[str, Any]] = record["events"]
    t0 = record.get("t0") or 0
    by_type: dict[str, list[dict[str, Any]]] = {}
    for e in events:
        by_type.setdefault(str(e.get("type")), []).append(e)
    first = lambda t: by_type.get(t, [None])[0]  # noqa: E731
    out: dict[str, Any] = {}
    if (eot := first("box.end_of_turn")) is not None:
        out["end_source"] = eot.get("source")
    decision = first("turn.decision")
    end = decision.get("end") if decision and isinstance(decision.get("end"), dict) else None
    if end and isinstance(end.get("ms"), (int, float)):
        out["end_ms"] = end["ms"]
    elif eot is not None:
        out["end_ms"] = eot["t"] - t0
    for e in by_type.get("box.speak", []):
        if _speak_phase(e) == "start":
            out["first_audio_ms"] = e["t"] - t0
            break
    agent = first("agent.turn")
    if agent is not None and "new_session" in agent:
        out["session_new"] = bool(agent["new_session"])
    speaker = decision.get("speaker") if decision else None
    if not speaker and (stt := first("stt.result")) is not None:
        parts = stt.get("parts") if isinstance(stt.get("parts"), list) else []
        speaker = next((p.get("name") or p.get("voice") for p in parts if isinstance(p, dict) and (p.get("name") or p.get("voice"))), None)
    if speaker:
        out["speaker"] = speaker
    out["outcome"] = _outcome(by_type, agent)
    if (notice := first("notice")) is not None:
        out["notice"] = {k: notice.get(k) for k in ("kind", "route", "listen")}
    return out


def _outcome(by_type: dict[str, list[dict[str, Any]]], agent: dict[str, Any] | None) -> str | None:
    if any(t.endswith("error") for t in by_type) or (agent is not None and agent.get("error")):
        return "error"
    if "turn.continuation" in by_type or "box.continuation" in by_type:
        return "continued"
    if any(e.get("decided") is True or (isinstance(e.get("decided"), dict) and e["decided"].get("value")) for e in by_type.get("turn.interrupt", [])):
        return "interrupted"
    if any(_speak_phase(e) == "stopped" for e in by_type.get("box.speak", [])):
        return "interrupted"
    if agent is not None:
        screen = agent.get("screen") if isinstance(agent.get("screen"), dict) else {}
        if str(screen.get("verdict") or "").lower() in NOISE_VERDICTS:
            return "noise"
        if agent.get("detached"):
            return "detached"
        if agent.get("empty") or (agent.get("empty_retry") and not agent.get("answered", True)):
            return "empty"
    if any(e.get("decision") == "end" for e in by_type.get("box.after_answer", [])) or (
        agent is not None and agent.get("control") == "end"
    ):
        return "ended"
    if agent is not None:
        return "answered"
    if (stt := by_type.get("stt.result")) and not any(str(e.get("text") or "").strip() for e in stt):
        return "empty"
    return None


@dataclass
class Source:
    name: str
    url: str
    token: str | None = None
    since: int = 0
    failing: bool = False

    @property
    def headers(self) -> dict[str, str]:
        return {"Authorization": f"Bearer {self.token}"} if self.token else {}


def sources(turn_url: str | None, turn_token: str | None, agent_url: str | None, agent_token: str | None) -> list[Source]:
    out = []
    if turn_url := (turn_url or "").strip().rstrip("/"):
        out.append(Source("turn_service", f"{turn_url}/trace", turn_token or None))
    if agent_url := (agent_url or "").strip().rstrip("/"):
        out.append(Source("agent", f"{agent_url}/v1/trace", agent_token or None))
    return out


@dataclass
class Collector:
    hass: HomeAssistant
    folder: Path
    sources: list[Source] = field(default_factory=list)
    open: dict[str, dict[str, Any]] = field(default_factory=dict)
    # internal: when each open record last changed (monotonic seconds)
    touched: dict[str, float] = field(default_factory=dict)
    by_turn: dict[tuple[str, int], str] = field(default_factory=dict)
    by_session: dict[str, str] = field(default_factory=dict)
    unsubs: list[Any] = field(default_factory=list)
    write_lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    loaded: bool = True

    # ------------------------------------------------------------------------------------------ merging

    def _text_allowed(self) -> bool:
        return bool(tuning_mod.value(tuning_mod.current(self.hass), "trace.text"))

    def _new(self, event: dict[str, Any]) -> dict[str, Any]:
        rid = f"tr-{dt_util.utcnow().strftime('%Y%m%d%H%M%S')}-{secrets.token_hex(3)}"
        record: dict[str, Any] = {"id": rid, **{k: None for k in IDS}, "t0": event["t"], "tuning": None, "heard": None, "events": [], "summary": {}}
        self.open[rid] = record
        return record

    def _latest(self, match: Any, before_t: int | None = None, without_agent: bool = False) -> dict[str, Any] | None:
        best = None
        for r in self.open.values():
            if not match(r):
                continue
            if without_agent and any(e.get("type") == "agent.turn" for e in r["events"]):
                continue
            if before_t is not None and not (r["t0"] - 5000 <= before_t <= r["t0"] + MATCH_S * 1000):
                continue
            if best is None or r["t0"] > best["t0"]:
                best = r
        return best

    def _find(self, e: dict[str, Any]) -> dict[str, Any]:
        bs, turn, kind = e.get("box_session"), e.get("turn"), str(e.get("type") or "")
        if bs is not None:
            if isinstance(turn, int) and turn > 0:
                rid = self.by_turn.get((bs, turn))
                if rid in self.open:
                    return self.open[rid]
                record = self._new(e)
                record["box_session"], record["turn"] = bs, turn
                return record
            rid = self.by_session.get(bs)
            if rid in self.open:
                return self.open[rid]
            record = self._new(e)
            record["box_session"], record["turn"] = bs, 1
            return record
        agent = kind == "agent.turn"
        if kind == "notice":
            return self._new(e)
        if cid := e.get("conversation_id"):
            if (r := self._latest(lambda r: r["conversation_id"] == cid, e["t"], agent)) is not None:
                return r
        if sat := e.get("satellite"):
            if (r := self._latest(lambda r: r["satellite"] == sat, e["t"], agent)) is not None:
                return r
        if (thread := e.get("thread")) and not agent:
            if (r := self._latest(lambda r: r["thread"] == thread)) is not None:
                return r
        return self._new(e)

    @callback
    def add(self, event: dict[str, Any], src: str | None = None) -> dict[str, Any] | None:
        """One trace event, from wherever it came"""
        if not isinstance(event, dict) or not event.get("type"):
            return None
        e = dict(event)
        if not isinstance(e.get("t"), (int, float)):
            e["t"] = _now_ms()
        if "box_session" in e:
            e["box_session"] = box_session(e["box_session"])
        if "turn" in e:
            e["turn"] = _number(e["turn"]) if isinstance(e["turn"], str) else e["turn"]
            if not isinstance(e["turn"], int) or isinstance(e["turn"], bool):
                e.pop("turn")
        if src and "src" not in e:
            e["src"] = src
        if not self._text_allowed():
            e = _strip_text(e)
        record = self._find(e)
        for k in IDS:
            if record.get(k) is None and e.get(k) is not None:
                record[k] = e[k]
        if record.get("tuning") is None and e.get("tuning"):
            record["tuning"] = e["tuning"]
        if e["type"] == "box.listen" or e["t"] < record["t0"]:
            if e["type"] == "box.listen" or not any(x.get("type") == "box.listen" for x in record["events"]):
                record["t0"] = e["t"]
        if e["type"] == "stt.result" and record.get("heard") is None and e.get("text"):
            record["heard"] = e["text"]
        record["events"].append(e)
        record["events"].sort(key=lambda x: x.get("t", 0))
        if record.get("box_session") and record.get("turn"):
            self.by_turn[(record["box_session"], record["turn"])] = record["id"]
            cur = self.by_session.get(record["box_session"])
            if cur not in self.open or (self.open[cur].get("turn") or 0) <= record["turn"]:
                self.by_session[record["box_session"]] = record["id"]
        self.touched[record["id"]] = time.monotonic()
        return record

    def _finish(self, record: dict[str, Any]) -> dict[str, Any]:
        record["tuning"] = record.get("tuning") or tuning_mod.current(self.hass).get("hash")
        record["summary"] = summarize(record)
        return record

    def _drop(self, rid: str) -> None:
        record = self.open.pop(rid, None)
        self.touched.pop(rid, None)
        if record is None:
            return
        for key in [k for k, v in self.by_turn.items() if v == rid]:
            self.by_turn.pop(key, None)
        for key in [k for k, v in self.by_session.items() if v == rid]:
            self.by_session.pop(key, None)

    # ------------------------------------------------------------------------------------------ files

    def _day(self, t_ms: float) -> str:
        return dt_util.as_local(dt_util.utc_from_timestamp(t_ms / 1000)).strftime("%Y-%m-%d")

    def _append(self, lines: dict[str, list[str]]) -> None:
        self.folder.mkdir(parents=True, exist_ok=True)
        for day, rows in lines.items():
            with (self.folder / f"{day}.jsonl").open("a", encoding="utf-8") as f:
                f.writelines(rows)

    async def flush(self, everything: bool = False) -> int:
        """Write the records that are complete (everything: all, e.g. on unload)"""
        now = time.monotonic()
        done = [rid for rid, at in self.touched.items() if everything or now - at >= FINAL_S]
        if not done:
            return 0
        lines: dict[str, list[str]] = {}
        for rid in done:
            record = self._finish(self.open[rid])
            self._drop(rid)
            lines.setdefault(self._day(record["t0"]), []).append(json.dumps(record, ensure_ascii=False, default=str) + "\n")
        async with self.write_lock:
            await self.hass.async_add_executor_job(self._append, lines)
        return len(done)

    def _clean(self, keep_d: float) -> list[str]:
        if not self.folder.is_dir():
            return []
        oldest = (dt_util.now() - timedelta(days=keep_d)).strftime("%Y-%m-%d")
        gone = []
        for f in self.folder.glob("*.jsonl"):
            if DATE_RE.match(f.stem) and f.stem < oldest:
                f.unlink(missing_ok=True)
                gone.append(f.stem)
        return gone

    async def clean(self) -> list[str]:
        keep = float(tuning_mod.value(tuning_mod.current(self.hass), "trace.keep_d"))
        return await self.hass.async_add_executor_job(self._clean, keep)

    def _dates(self) -> list[str]:
        if not self.folder.is_dir():
            return []
        return sorted((f.stem for f in self.folder.glob("*.jsonl") if DATE_RE.match(f.stem)), reverse=True)

    def _read_day(self, day: str) -> list[dict[str, Any]]:
        path = self.folder / f"{day}.jsonl"
        if not DATE_RE.match(day) or not path.is_file():
            return []
        out = []
        with path.open(encoding="utf-8") as f:
            for line in f:
                try:
                    out.append(json.loads(line))
                except ValueError:
                    continue
        return out

    async def listing(self, day: str | None, limit: int, satellite: str | None, thread: str | None) -> dict[str, Any]:
        today = dt_util.now().strftime("%Y-%m-%d")
        day = day or today
        dates = await self.hass.async_add_executor_job(self._dates)
        records = await self.hass.async_add_executor_job(self._read_day, day)
        rows = [(r, False) for r in records]
        if day == today:
            rows += [(dict(self._finish(dict(r)), events=r["events"]), True) for r in self.open.values()]
        out = []
        for r, is_open in rows:
            if satellite and r.get("satellite") != satellite:
                continue
            if thread and r.get("thread") != thread:
                continue
            out.append({**{k: v for k, v in r.items() if k != "events"}, "event_count": len(r.get("events") or []), "open": is_open})
        out.sort(key=lambda r: r.get("t0") or 0, reverse=True)
        if today not in dates and self.open:
            dates.insert(0, today)
        return {"dates": dates, "records": out[:limit]}

    async def get(self, rid: str, day: str | None) -> dict[str, Any] | None:
        if rid in self.open:
            return self._finish(dict(self.open[rid]))
        days = [day] if day else await self.hass.async_add_executor_job(self._dates)
        for d in days:
            for r in await self.hass.async_add_executor_job(self._read_day, d):
                if r.get("id") == rid:
                    return r
        return None

    # ------------------------------------------------------------------------------------------ sources

    async def pull(self, source: Source) -> int:
        session = async_get_clientsession(self.hass)
        try:
            async with session.get(
                source.url, params={"since": str(source.since)}, headers=source.headers,
                timeout=aiohttp.ClientTimeout(total=HTTP_TIMEOUT_S),
            ) as resp:
                if resp.status >= 300:
                    raise aiohttp.ClientResponseError(resp.request_info, (), status=resp.status)
                body = await resp.json(content_type=None)
        except (aiohttp.ClientError, asyncio.TimeoutError, ValueError) as err:
            if not source.failing:
                _LOGGER.info("Trace from the %s (%s): %s", source.name, source.url, err or type(err).__name__)
            source.failing = True
            return 0
        source.failing = False
        if not isinstance(body, dict):
            return 0
        seq = body.get("seq")
        events = body.get("events") if isinstance(body.get("events"), list) else []
        if isinstance(seq, int) and seq < source.since:
            # the service started again: its numbers start again
            source.since = 0
            return 0
        n = 0
        for e in events[:MAX_PULL]:
            if isinstance(e, dict):
                self.add(e, source.name)
                n += 1
        if isinstance(seq, int):
            source.since = seq
        return n

    async def pull_all(self) -> None:
        for s in self.sources:
            await self.pull(s)

    def satellite_for_device(self, device_id: str | None) -> str | None:
        if not device_id:
            return None
        for entry in er.async_entries_for_device(er.async_get(self.hass), device_id):
            if entry.domain == "assist_satellite":
                return entry.entity_id
        return None

    @callback
    def _on_box(self, event: Event) -> None:
        data = {k: _number(v) if k not in ("box_session", "text", "phrase") else v for k, v in event.data.items()}
        device_id = data.pop("device_id", None)
        if not data.get("satellite") and (sat := self.satellite_for_device(device_id)):
            data["satellite"] = sat
        self.add(data, "box")

    @callback
    def _on_event(self, event: Event) -> None:
        self.add(dict(event.data), str(event.data.get("src") or "ha"))

    async def _pull_tick(self, _now: Any) -> None:
        await self.pull_all()

    async def _flush_tick(self, _now: Any) -> None:
        await self.flush()

    async def _clean_tick(self, _now: Any) -> None:
        await self.clean()

    @callback
    def start(self) -> None:
        self.unsubs.append(self.hass.bus.async_listen(EVENT_BOX_TRACE, self._on_box))
        self.unsubs.append(self.hass.bus.async_listen(EVENT_TRACE, self._on_event))
        if self.sources:
            self.unsubs.append(
                async_track_time_interval(self.hass, self._pull_tick, timedelta(seconds=PULL_S))
            )
        self.unsubs.append(
            async_track_time_interval(self.hass, self._flush_tick, timedelta(seconds=FLUSH_S))
        )
        self.unsubs.append(
            async_track_time_interval(self.hass, self._clean_tick, timedelta(seconds=CLEAN_S))
        )
        self.hass.async_create_task(self.clean())

    async def stop(self) -> None:
        for unsub in self.unsubs:
            unsub()
        self.unsubs.clear()
        self.loaded = False
        await self.flush(everything=True)


async def async_setup(hass: HomeAssistant, srcs: list[Source]) -> Collector:
    collector = Collector(hass, Path(hass.config.path(FOLDER)), srcs)
    hass.data[DATA_TRACE] = collector
    collector.start()
    if not hass.data.get(DATA_COMMANDS):
        hass.data[DATA_COMMANDS] = True
        websocket_api.async_register_command(hass, ws_list)
        websocket_api.async_register_command(hass, ws_get)
    return collector


def get(hass: HomeAssistant) -> Collector | None:
    c = hass.data.get(DATA_TRACE)
    return c if c is not None and c.loaded else None


@callback
def fire(hass: HomeAssistant, event: dict[str, Any]) -> None:
    """A trace event of this integration's own (it reaches the collector and anyone else listening)"""
    data = {"t": _now_ms(), "tuning": tuning_mod.current(hass).get("hash"), **event}
    hass.bus.async_fire(EVENT_TRACE, data)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "kattio/trace/list",
        vol.Optional("date"): vol.Any(None, vol.Match(DATE_RE)),
        vol.Optional("limit", default=100): vol.All(int, vol.Range(min=1, max=1000)),
        vol.Optional("satellite"): vol.Any(None, str),
        vol.Optional("thread"): vol.Any(None, str),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_list(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    if (c := get(hass)) is None:
        connection.send_error(msg["id"], "not_loaded", "Kattio is not set up")
        return
    connection.send_result(msg["id"], await c.listing(msg.get("date"), msg["limit"], msg.get("satellite"), msg.get("thread")))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "kattio/trace/get",
        vol.Required("record_id"): str,
        vol.Optional("date"): vol.Any(None, vol.Match(DATE_RE)),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_get(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    if (c := get(hass)) is None:
        connection.send_error(msg["id"], "not_loaded", "Kattio is not set up")
        return
    connection.send_result(msg["id"], await c.get(msg["record_id"], msg.get("date")))
