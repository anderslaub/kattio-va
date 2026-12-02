"""Conversation tuning: every timing, sensitivity and probability cutoff that shapes a conversation, in one file
(`<config>/conversation-tuning.yaml`, docs/contracts/tuning.md). This integration owns the file:

- it loads and validates it (unknown keys are warned about and passed on, wrong types and values out of range
  reject the file: the last good one stays in effect), on start, when the file changes, and from the options;
- it keeps the payload in `hass.data["conversation_tuning"]` and fires `conversation_tuning_updated` ({hash}) when it
  changes, so other integrations (the Pi Agent) read their own keys from it;
- it pushes it (push.py) to the voice boxes, the turn and speech service and the agent service, and gives it to the
  page with the panel config.

The payload (the same for every receiver): {"version": 1, "hash": "<8 hex>", "tuning": {<the file's nested
sections, as written>}}. Only the keys the file sets are in it: a missing key means the receiver's own default,
which is the contract table's value (DEFAULTS below).
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field
import hashlib
import json
import logging
import os
from pathlib import Path
from typing import Any

import yaml

from homeassistant.core import HomeAssistant, callback

_LOGGER = logging.getLogger(__name__)

FILE_NAME = "conversation-tuning.yaml"
SCHEMA_VERSION = 1
DATA_TUNING = "conversation_tuning"
EVENT_TUNING_UPDATED = "conversation_tuning_updated"
DATA_STATE = "kattio_tuning_state"

# kinds: "fraction" a number 0..1 (probabilities, similarities, shares, levels); "number" >= 0; "int" a whole
# number >= 0; "bool"
DEFAULTS: dict[str, tuple[str, Any]] = {
    # turn: when the speaker's turn is over
    "turn.end.complete_p": ("fraction", 0.7),
    "turn.end.smart_turn_p": ("fraction", 0.5),
    "turn.end.check_after_s": ("number", 0.4),
    "turn.end.silence_s": ("number", 1.0),
    "turn.end.max_pause_s": ("number", 3.0),
    "turn.end.max_turn_s": ("number", 30),
    "turn.continue_window_s": ("number", 2.0),
    "turn.partial_every_s": ("number", 0.5),
    "turn.judge_every_s": ("number", 0.8),
    "turn.smart_turn_after_s": ("number", 0.2),
    "turn.same_voice_sim": ("fraction", 0.4),
    "turn.recent_speech_s": ("number", 0.4),
    "turn.voice_window_s": ("number", 1.5),
    "turn.voice_check_every_s": ("number", 0.25),
    "turn.tail_s": ("number", 0.15),
    "turn.smart_turn_tail_s": ("number", 0.2),
    "turn.ha_end_guard_s": ("number", 5),
    "turn.early_transcript_silence_s": ("number", 0.25),
    "turn.prepare_p": ("fraction", 0.7),
    "turn.listen.quiet_end_s": ("number", 8),
    "turn.listen.speech_rms": ("fraction", 0.02),
    "turn.listen.speech_ms": ("number", 250),
    # interrupt: someone talks while the assistant speaks
    "interrupt.p": ("fraction", 0.7),
    "interrupt.min_speech_s": ("number", 0.8),
    "interrupt.assistant_voice_sim": ("fraction", 0.5),
    "interrupt.echo_word_share": ("fraction", 0.6),
    "interrupt.utterance_gap_s": ("number", 1.0),
    "interrupt.recheck_s": ("number", 0.6),
    "interrupt.max_utterance_s": ("number", 8),
    "interrupt.carry_s": ("number", 12),
    "interrupt.replay_lead_ms": ("number", 400),
    "interrupt.replay_window_ms": ("number", 4000),
    "interrupt.duck_level": ("fraction", 0.2),
    "interrupt.stop_meaning_p": ("fraction", 0.5),
    "interrupt.note_max_age_s": ("number", 60),
    # conversation: who it is for, whether it goes on, how it ends
    "conversation.end_p": ("fraction", 0.8),
    "conversation.meant_p": ("fraction", 0.3),
    "conversation.meant_unknown_retry_p": ("fraction", 0.8),
    "conversation.noise_retry_s": ("number", 120),
    "conversation.rewake_continue_s": ("number", 120),
    "conversation.notice_reply_s": ("number", 300),
    "conversation.notice_expects_answer_p": ("fraction", 0.5),
    "conversation.resume_after_notice_s": ("number", 600),
    "conversation.stream_idle_s": ("number", 180),
    "conversation.after_answer_wait_s": ("number", 0.6),
    "conversation.after_answer_pause_ms": ("number", 400),
    "conversation.elsewhere_active_s": ("number", 30),
    "conversation.elsewhere_voice_sim": ("fraction", 0.6),
    "conversation.same_words_s": ("number", 8),
    "conversation.active_s": ("number", 60),
    # voice: who is speaking
    "voice.known_sim": ("fraction", 0.48),
    "voice.short_s": ("number", 2.0),
    "voice.short_known_sim": ("fraction", 0.6),
    "voice.known_margin": ("fraction", 0.06),
    "voice.in_conversation_sim": ("fraction", 0.4),
    "voice.unknown_sim": ("fraction", 0.55),
    "voice.new_id_min_s": ("number", 2.0),
    "voice.adapt_sim": ("fraction", 0.55),
    "voice.adapt_min_s": ("number", 2.0),
    "voice.learn_sim": ("fraction", 0.4),
    "voice.same_print_sim": ("fraction", 0.7),
    "voice.max_prints": ("int", 8),
    "voice.min_stretch_s": ("number", 1.2),
    "voice.vad_p": ("fraction", 0.5),
    "voice.vad_min_silence_s": ("number", 0.3),
    "voice.wake_min_speech_s": ("number", 0.4),
    "voice.unknown_keep_h": ("number", 24),
    "voice.asked_keep_d": ("number", 365),
    "voice.ask_again_d": ("number", 30),
    # answer: how the assistant answers and works
    "answer.budget_s": ("number", 15),
    "answer.slow_factor": ("number", 3),
    "answer.mid_sentence_s": ("number", 1.5),
    "answer.task_timeout_min": ("number", 10),
    "answer.task_check_s": ("number", 180),
    "answer.abort_settle_ms": ("number", 150),
    "answer.abandoned_wait_s": ("number", 5),
    "answer.empty_retries": ("int", 1),
    "answer.speech_cps": ("number", 14),
    "answer.early": ("bool", False),
    "answer.early_keep_s": ("number", 20),
    # memory and jobs
    "memory.summary_after_min": ("number", 1),
    "memory.recent_talk_min": ("number", 120),
    "memory.session_idle_min": ("number", 120),
    "memory.note_keep_d": ("number", 3),
    "memory.conversations_keep_d": ("number", 30),
    "jobs.report_wait_s": ("number", 600),
    "jobs.lost_report_max_age_h": ("number", 2),
    "jobs.wakeup_max_late_min": ("number", 30),
    "jobs.max_running": ("int", 4),
    # trace
    "trace.text": ("bool", True),
    "trace.keep_d": ("number", 14),
}

# What the voice boxes own (set with their set_tuning action, roadmap I2)
BOX_KEYS: tuple[str, ...] = (
    "turn.ha_end_guard_s",
    "interrupt.replay_lead_ms",
    "interrupt.replay_window_ms",
    "interrupt.duck_level",
    "conversation.resume_after_notice_s",
    "conversation.stream_idle_s",
    "conversation.after_answer_wait_s",
    "conversation.after_answer_pause_ms",
)

# Section paths (turn, turn.end, ...): a mapping is expected there
_SECTIONS = {".".join(k.split(".")[:i]) for k in DEFAULTS for i in range(1, k.count(".") + 1)}

TEMPLATE = f"""# Conversation tuning (docs/contracts/tuning.md in the Kattio repository).
# Only set what you change: every other key keeps its default.
version: {SCHEMA_VERSION}
"""


@dataclass
class Checked:
    """A validated file: the sections to send, what is wrong (the file is not used), what is only odd"""

    tuning: dict[str, Any] = field(default_factory=dict)
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)


def _check_value(key: str, value: Any) -> str | None:
    kind = DEFAULTS[key][0]
    if kind == "bool":
        return None if isinstance(value, bool) else f"{key}: true or false expected, not {value!r}"
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return f"{key}: a number expected, not {value!r}"
    if kind == "int" and not float(value).is_integer():
        return f"{key}: a whole number expected, not {value!r}"
    if value != value or value in (float("inf"), float("-inf")):
        return f"{key}: not a number"
    if value < 0:
        return f"{key}: must not be negative ({value!r})"
    if kind == "fraction" and value > 1:
        return f"{key}: must be between 0 and 1 ({value!r})"
    return None


def validate(data: Any) -> Checked:
    """The file's content (parsed YAML) against the contract's keys"""
    out = Checked()
    if data is None:
        return out
    if not isinstance(data, dict):
        out.errors.append("the file must be a mapping of sections (turn:, interrupt:, ...)")
        return out
    version = data.get("version", SCHEMA_VERSION)
    if version != SCHEMA_VERSION or isinstance(version, bool):
        out.errors.append(f"version: {SCHEMA_VERSION} expected, not {version!r}")

    def walk(node: dict[str, Any], prefix: str, into: dict[str, Any]) -> None:
        for name, value in node.items():
            if not isinstance(name, str):
                out.errors.append(f"{prefix or 'the file'}: key {name!r} is not text")
                continue
            path = f"{prefix}.{name}" if prefix else name
            if not prefix and name == "version":
                continue
            if path in DEFAULTS:
                if (problem := _check_value(path, value)) is not None:
                    out.errors.append(problem)
                else:
                    into[name] = value
            elif path in _SECTIONS:
                if not isinstance(value, dict):
                    out.errors.append(f"{path}: a section (a mapping of keys) expected, not {value!r}")
                    continue
                sub: dict[str, Any] = {}
                walk(value, path, sub)
                if sub:
                    into[name] = sub
            else:
                # passed on: a component newer than this integration may know it
                out.warnings.append(f"{path}: not a known tuning key (passed on, but nothing here uses it)")
                into[name] = value

    walk(data, "", out.tuning)
    return out


def content_hash(tuning: dict[str, Any]) -> str:
    """A short hash of the content: every receiver and every trace record names it"""
    text = json.dumps({"version": SCHEMA_VERSION, "tuning": tuning}, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(text.encode()).hexdigest()[:8]


def make_payload(tuning: dict[str, Any]) -> dict[str, Any]:
    return {"version": SCHEMA_VERSION, "hash": content_hash(tuning), "tuning": tuning}


def value(payload: dict[str, Any] | None, key: str) -> Any:
    """The value in effect: the file's, else the contract's default"""
    node: Any = (payload or {}).get("tuning") or {}
    for part in key.split("."):
        if not isinstance(node, dict) or part not in node:
            return DEFAULTS[key][1] if key in DEFAULTS else None
        node = node[part]
    return node


def parse_text(text: str) -> tuple[Checked, Any]:
    """YAML text to a checked file"""
    try:
        data = yaml.safe_load(text) if text.strip() else None
    except yaml.YAMLError as err:
        return Checked(errors=[f"not valid YAML: {err}"]), None
    return validate(data), data


def current(hass: HomeAssistant) -> dict[str, Any]:
    """The payload in effect (an empty file's until one is loaded)"""
    return hass.data.get(DATA_TUNING) or make_payload({})


@dataclass
class TuningState:
    """What was loaded: the file's text and when it changed, the last problems"""

    path: Path
    mtime: float | None = None
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    listeners: list[Callable[[dict[str, Any]], None]] = field(default_factory=list)


def state(hass: HomeAssistant) -> TuningState:
    if (s := hass.data.get(DATA_STATE)) is None:
        s = TuningState(Path(hass.config.path(FILE_NAME)))
        hass.data[DATA_STATE] = s
    return s


def _read(path: Path) -> tuple[str | None, float | None]:
    try:
        return path.read_text(encoding="utf-8"), path.stat().st_mtime
    except FileNotFoundError:
        return None, None


def read_text(path: Path) -> str:
    text, _ = _read(path)
    return text if text is not None else TEMPLATE


def _write(path: Path, text: str) -> float:
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, path)
    return path.stat().st_mtime


@callback
def apply(hass: HomeAssistant, tuning: dict[str, Any]) -> bool:
    """Put this tuning in effect; True when it changed (the event fired, the listeners told)"""
    payload = make_payload(tuning)
    old = hass.data.get(DATA_TUNING)
    if old is not None and old.get("hash") == payload["hash"]:
        return False
    hass.data[DATA_TUNING] = payload
    hass.bus.async_fire(EVENT_TUNING_UPDATED, {"hash": payload["hash"]})
    for listener in list(state(hass).listeners):
        try:
            listener(payload)
        except Exception:  # noqa: BLE001 - one receiver must not stop the others
            _LOGGER.exception("A tuning listener failed")
    _LOGGER.info("Conversation tuning %s in effect", payload["hash"])
    return True


async def async_load(hass: HomeAssistant, force: bool = False) -> bool:
    """Read the file (when it changed); True when the tuning in effect changed"""
    s = state(hass)
    text, mtime = await hass.async_add_executor_job(_read, s.path)
    if not force and mtime == s.mtime and DATA_TUNING in hass.data:
        return False
    s.mtime = mtime
    checked, _ = parse_text(text or "")
    s.errors, s.warnings = checked.errors, checked.warnings
    for w in checked.warnings:
        _LOGGER.warning("%s: %s", FILE_NAME, w)
    if checked.errors:
        _LOGGER.error(
            "%s is not used (the last good tuning stays in effect): %s", FILE_NAME, "; ".join(checked.errors)
        )
        if DATA_TUNING not in hass.data:
            apply(hass, {})
        return False
    return apply(hass, checked.tuning)


async def async_save_text(hass: HomeAssistant, text: str) -> Checked:
    """From the options: check, write the file and put it in effect (nothing is written when it has errors)"""
    checked, _ = parse_text(text)
    if checked.errors:
        return checked
    s = state(hass)
    s.mtime = await hass.async_add_executor_job(_write, s.path, text if text.endswith("\n") else text + "\n")
    s.errors, s.warnings = [], checked.warnings
    apply(hass, checked.tuning)
    return checked


def add_listener(hass: HomeAssistant, listener: Callable[[dict[str, Any]], None]) -> Callable[[], None]:
    s = state(hass)
    s.listeners.append(listener)

    def remove() -> None:
        if listener in s.listeners:
            s.listeners.remove(listener)

    return remove


def panel_values(payload: dict[str, Any]) -> dict[str, Any]:
    """What the page and the app use, with the hash (they fall back to these defaults themselves too)"""
    keys = (
        "turn.listen.quiet_end_s",
        "turn.listen.speech_rms",
        "turn.listen.speech_ms",
        "turn.end.max_turn_s",
        "interrupt.replay_lead_ms",
    )
    return {"hash": payload.get("hash"), "values": {k: value(payload, k) for k in keys}}
