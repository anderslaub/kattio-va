"""The trace collector (I3): events from the box, the turn service, the agent service and Home Assistant merged into
one record per turn, written per day, listed and read over the websocket (administrators only)."""

from datetime import timedelta
import json
import os
from pathlib import Path
import time

from homeassistant import config_entries
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.setup import async_setup_component
import homeassistant.util.dt as dt_util

from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed

from custom_components.kattio import trace, tuning
from custom_components.kattio.const import DEFAULT_OPTIONS, DOMAIN

TURN = "http://turns.test:10400"
AGENT = "http://agent.test:8080"
SAT = "assist_satellite.kattio_box_2"


async def _add(hass: HomeAssistant, **options) -> trace.Collector:
    assert await async_setup_component(hass, "websocket_api", {})
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    await hass.config_entries.flow.async_configure(
        result["flow_id"], {**{k: v for k, v in DEFAULT_OPTIONS.items() if v != ""}, **options}
    )
    await hass.async_block_till_done()
    return trace.get(hass)


def _box(hass: HomeAssistant) -> str:
    """A box (ESPHome device) with its satellite entity; returns the device id"""
    entry = MockConfigEntry(domain="esphome", data={"device_name": "kattio-box-2"})
    entry.add_to_hass(hass)
    device = dr.async_get(hass).async_get_or_create(config_entry_id=entry.entry_id, identifiers={("esphome", "box2")})
    er.async_get(hass).async_get_or_create(
        "assist_satellite", "esphome", "box2-sat", config_entry=entry, device_id=device.id, suggested_object_id="kattio_box_2"
    )
    return device.id


def test_box_session_and_numbers() -> None:
    assert trace.box_session(0x9F3A21C0) == "9f3a21c0"
    assert trace.box_session("0x9F3A21C0") == "9f3a21c0"
    assert trace.box_session("1c0") == "000001c0"
    assert trace._number("3") == 3 and trace._number("0.5") == 0.5 and trace._number("true") is True
    assert trace._number("listen") == "listen"


async def test_one_record_per_turn(hass: HomeAssistant, hass_ws_client, hass_admin_user, config_dir: Path) -> None:
    collector = await _add(hass)
    device_id = _box(hass)
    t0 = int(time.time() * 1000)
    # the box: flat fields, as text (ESPHome), no satellite (its device instead)
    hass.bus.async_fire("esphome.conversation_trace", {"device_id": device_id, "type": "box.wake", "box_session": "9f3a21c0", "phrase": "Hey Kattio", "t": str(t0 - 500)})
    hass.bus.async_fire("esphome.conversation_trace", {"device_id": device_id, "type": "box.listen", "box_session": "9f3a21c0", "turn": "1", "replay_ms": "0", "t": str(t0)})
    # the turn service and the speech service (pulled; given here directly)
    collector.add({"type": "turn.decision", "box_session": "9f3a21c0", "turn": 1, "t": t0 + 2200, "seq": 4, "speaker": "Anders",
                   "partials": [{"ms": 500, "text": "turn on"}], "end": {"reason": "complete", "ms": 2140, "p_text": 0.8}}, "turn_service")
    collector.add({"type": "stt.result", "box_session": "9f3a21c0", "turn": 1, "t": t0 + 2400, "text": "[Anders] turn on the lights"}, "turn_service")
    hass.bus.async_fire("esphome.conversation_trace", {"device_id": device_id, "type": "box.end_of_turn", "box_session": "9f3a21c0", "turn": "1", "source": "turn_service", "t": str(t0 + 2150)})
    # the agent: by satellite (it does not know the box's session)
    collector.add({"type": "agent.turn", "satellite": SAT, "thread": "t-0123456789ab", "conversation_id": "01KB", "t": t0 + 2600,
                   "session": "thread:t-0123456789ab", "new_session": False, "tuning": "a1b2c3d4"}, "agent")
    hass.bus.async_fire("esphome.conversation_trace", {"device_id": device_id, "type": "box.speak", "box_session": "9f3a21c0", "turn": "1", "phase": "start", "t": str(t0 + 3020)})
    # turn 2 of the same box session, and an agent turn for it
    hass.bus.async_fire("esphome.conversation_trace", {"device_id": device_id, "type": "box.listen", "box_session": "9f3a21c0", "turn": "2", "t": str(t0 + 6000)})
    collector.add({"type": "agent.turn", "satellite": SAT, "conversation_id": "01KB", "t": t0 + 8000, "control": "end"}, "agent")
    await hass.async_block_till_done()

    assert len(collector.open) == 2
    first = next(r for r in collector.open.values() if r["turn"] == 1)
    assert first["satellite"] == SAT and first["box_session"] == "9f3a21c0" and first["thread"] == "t-0123456789ab"
    assert first["conversation_id"] == "01KB" and first["t0"] == t0 and first["heard"] == "[Anders] turn on the lights"
    assert [e["type"] for e in first["events"]] == [
        "box.wake", "box.listen", "box.end_of_turn", "turn.decision", "stt.result", "agent.turn", "box.speak"
    ]
    assert first["events"][0]["phrase"] == "Hey Kattio" and first["events"][1]["replay_ms"] == 0

    ws = await hass_ws_client(hass)
    await ws.send_json_auto_id({"type": "kattio/trace/list"})
    listed = (await ws.receive_json())["result"]
    assert [(r["turn"], r["open"]) for r in listed["records"]] == [(2, True), (1, True)]

    # complete once nothing came for a while: written to today's file
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=trace.FLUSH_S + 1))
    await hass.async_block_till_done()
    assert len(collector.open) == 2  # not yet: too recent
    for rid in collector.touched:
        collector.touched[rid] -= trace.FINAL_S + 1
    await collector.flush()
    day = dt_util.now().strftime("%Y-%m-%d")
    rows = [json.loads(line) for line in (config_dir / "kattio" / "traces" / f"{day}.jsonl").read_text().splitlines()]
    one = next(r for r in rows if r["turn"] == 1)
    assert one["tuning"] == "a1b2c3d4"
    assert one["summary"] == {
        "end_source": "turn_service", "end_ms": 2140, "first_audio_ms": 3020, "session_new": False,
        "speaker": "Anders", "outcome": "answered",
    }
    two = next(r for r in rows if r["turn"] == 2)
    assert two["summary"]["outcome"] == "ended" and two["tuning"] == hass.data["conversation_tuning"]["hash"]

    await ws.send_json_auto_id({"type": "kattio/trace/list", "date": day})
    listed = (await ws.receive_json())["result"]
    assert listed["dates"] == [day] and {r["turn"] for r in listed["records"]} == {1, 2}
    assert all(not r["open"] and "events" not in r and r["event_count"] for r in listed["records"])
    await ws.send_json_auto_id({"type": "kattio/trace/get", "record_id": one["id"]})
    got = (await ws.receive_json())["result"]
    assert got["id"] == one["id"] and len(got["events"]) == 7
    await ws.send_json_auto_id({"type": "kattio/trace/get", "record_id": "nope"})
    assert (await ws.receive_json())["result"] is None


async def test_bus_events_and_text_left_out(hass: HomeAssistant, config_dir: Path) -> None:
    (config_dir / "conversation-tuning.yaml").write_text("trace:\n  text: false\n")
    collector = await _add(hass)
    hass.bus.async_fire("conversation_trace", {"type": "stt.result", "box_session": 7, "turn": 1, "text": "secret words",
                                               "parts": [{"name": "Anders", "score": 0.6}]})
    await hass.async_block_till_done()
    (record,) = collector.open.values()
    assert record["box_session"] == "00000007" and record["heard"] is None
    event = record["events"][0]
    assert "text" not in event and event["parts"] == [{"name": "Anders", "score": 0.6}] and isinstance(event["t"], int)


async def test_pulled_from_the_services(hass: HomeAssistant, aioclient_mock) -> None:
    payload = tuning.make_payload({})
    for url in (f"{TURN}/turns/config", f"{TURN}/speakers/config", f"{AGENT}/v1/tuning"):
        aioclient_mock.post(url, json={"ok": True, "hash": payload["hash"]})
    aioclient_mock.get(f"{TURN}/trace", params={"since": "0"}, json={"seq": 2, "events": [
        {"type": "turn.decision", "seq": 1, "t": 1000, "box_session": "00000001", "turn": 1},
        {"type": "stt.result", "seq": 2, "t": 1100, "box_session": "00000001", "turn": 1, "text": "hi"},
    ]})
    aioclient_mock.get(f"{AGENT}/v1/trace", params={"since": "0"}, json={"seq": 5, "events": [
        {"type": "agent.job", "seq": 5, "t": 2000, "job": "j1", "thread": "t-1"},
    ]})
    collector = await _add(hass, turn_service_url=TURN, agent_service_url=AGENT, agent_service_token="secret")
    await collector.pull_all()
    assert [s.since for s in collector.sources] == [2, 5]
    assert sorted(len(r["events"]) for r in collector.open.values()) == [1, 2]
    agent_call = next(c for c in aioclient_mock.mock_calls if str(c[1]).startswith(f"{AGENT}/v1/trace"))
    assert agent_call[3]["Authorization"] == "Bearer secret"
    # a service that started again (its seq went back) is read from the start
    aioclient_mock.clear_requests()
    aioclient_mock.get(f"{TURN}/trace", json={"seq": 0, "events": []})
    aioclient_mock.get(f"{AGENT}/v1/trace", json={"seq": 5, "events": []})
    await collector.pull_all()
    assert collector.sources[0].since == 0


async def test_old_files_go_and_non_admins_are_refused(hass: HomeAssistant, hass_ws_client, config_dir: Path) -> None:
    collector = await _add(hass)
    folder = config_dir / "kattio" / "traces"
    folder.mkdir(parents=True)
    old = (dt_util.now() - timedelta(days=20)).strftime("%Y-%m-%d")
    recent = (dt_util.now() - timedelta(days=3)).strftime("%Y-%m-%d")
    for d in (old, recent):
        (folder / f"{d}.jsonl").write_text("{}\n")
    assert await collector.clean() == [old]
    assert sorted(os.listdir(folder)) == [f"{recent}.jsonl"]

    kid = await hass.auth.async_create_user("Kid", group_ids=["system-users"])
    token = hass.auth.async_create_access_token(await hass.auth.async_create_refresh_token(kid, "test"))
    ws = await hass_ws_client(hass, token)
    await ws.send_json_auto_id({"type": "kattio/trace/list"})
    r = await ws.receive_json()
    assert not r["success"] and r["error"]["code"] == "unauthorized"


async def test_unload_writes_what_is_open(hass: HomeAssistant, config_dir: Path) -> None:
    collector = await _add(hass)
    collector.add({"type": "notice", "kind": "task", "route": "box", "thread": "t-9", "satellite": SAT, "listen": True})
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    assert await hass.config_entries.async_unload(entry.entry_id)
    day = dt_util.now().strftime("%Y-%m-%d")
    (row,) = [json.loads(x) for x in (config_dir / "kattio" / "traces" / f"{day}.jsonl").read_text().splitlines()]
    assert row["thread"] == "t-9" and row["summary"]["notice"] == {"kind": "task", "route": "box", "listen": True}
