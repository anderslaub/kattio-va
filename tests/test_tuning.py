"""Conversation tuning: the file checked against the contract, its hash, the options editor, and the push to the
boxes (set_tuning), the turn and speech service, the agent service and the page (I1, I2)."""

from datetime import timedelta
from pathlib import Path

from homeassistant import config_entries
from homeassistant.components.frontend import DATA_PANELS
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import entity_registry as er
from homeassistant.setup import async_setup_component
import homeassistant.util.dt as dt_util

from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed, async_mock_service

from custom_components.kattio import push, tuning
from custom_components.kattio.const import DEFAULT_OPTIONS, DOMAIN, PANEL_URL_PATH

TURN = "http://turns.test:10400"
AGENT = "http://agent.test:8080"


async def _add(hass: HomeAssistant, **options):
    assert await async_setup_component(hass, "websocket_api", {})
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    await hass.config_entries.flow.async_configure(
        result["flow_id"], {**{k: v for k, v in DEFAULT_OPTIONS.items() if v != ""}, **options}
    )
    await hass.async_block_till_done()
    return hass.config_entries.async_entries(DOMAIN)[0]


def test_validate_keys_and_types() -> None:
    checked = tuning.validate(
        {
            "version": 1,
            "turn": {"end": {"complete_p": 0.8, "check_after_s": 0.6}, "continue_window_s": 2},
            "answer": {"early": True},
            "voice": {"short_known_sim": 0.5, "max_prints": 6, "mystery_sim": 0.1},
            "newsection": {"x": 1},
        }
    )
    assert not checked.errors
    assert checked.tuning["turn"] == {"end": {"complete_p": 0.8, "check_after_s": 0.6}, "continue_window_s": 2}
    # unknown keys are warned about, and passed on
    assert sorted(w.split(":")[0] for w in checked.warnings) == ["newsection", "voice.mystery_sim"]
    assert checked.tuning["voice"]["mystery_sim"] == 0.1

    bad = tuning.validate(
        {
            "version": 2,
            "turn": {"end": {"complete_p": 1.5, "silence_s": "1"}},
            "voice": {"max_prints": 2.5, "known_sim": True},
            "answer": {"early": 1},
            "interrupt": 3,
            "trace": {"keep_d": -1},
        }
    )
    problems = " ".join(bad.errors)
    for key in ("version", "turn.end.complete_p", "turn.end.silence_s", "voice.max_prints", "voice.known_sim",
                "answer.early", "interrupt:", "trace.keep_d"):
        assert key in problems, key
    assert tuning.validate("just text").errors
    assert tuning.parse_text("turn: [unclosed")[0].errors


def test_hash_and_defaults() -> None:
    a = tuning.make_payload({"turn": {"end": {"complete_p": 0.8}}})
    b = tuning.make_payload({"turn": {"end": {"complete_p": 0.8}}})
    c = tuning.make_payload({"turn": {"end": {"complete_p": 0.81}}})
    assert a == b and a["hash"] != c["hash"] and len(a["hash"]) == 8 and int(a["hash"], 16) >= 0
    assert a["version"] == 1 and a["tuning"] == {"turn": {"end": {"complete_p": 0.8}}}
    assert tuning.value(a, "turn.end.complete_p") == 0.8
    assert tuning.value(a, "turn.end.silence_s") == 1.0
    assert tuning.value(a, "conversation.notice_expects_answer_p") == 0.5
    # every key of the contract has a default of its own kind
    for key, (kind, default) in tuning.DEFAULTS.items():
        assert tuning._check_value(key, default) is None, key
    assert set(tuning.BOX_KEYS) <= set(tuning.DEFAULTS)


async def test_file_is_loaded_shared_and_announced(hass: HomeAssistant, config_dir: Path) -> None:
    (config_dir / "conversation-tuning.yaml").write_text("version: 1\nturn:\n  listen:\n    quiet_end_s: 12\n")
    events = []
    hass.bus.async_listen("conversation_tuning_updated", lambda e: events.append(dict(e.data)))
    await _add(hass)
    payload = hass.data["conversation_tuning"]
    assert payload["tuning"] == {"turn": {"listen": {"quiet_end_s": 12}}}
    assert events == [{"hash": payload["hash"]}]
    # the page gets the values it uses with the panel's config
    config = hass.data[DATA_PANELS][PANEL_URL_PATH].config["tuning"]
    assert config["hash"] == payload["hash"] and config["values"]["turn.listen.quiet_end_s"] == 12

    # a hand edit is picked up by itself; a broken one is not used (the last good one stays)
    (config_dir / "conversation-tuning.yaml").write_text("turn:\n  listen:\n    quiet_end_s: oops\n")
    await tuning.async_load(hass, force=True)
    assert hass.data["conversation_tuning"] == payload and tuning.state(hass).errors
    (config_dir / "conversation-tuning.yaml").write_text("turn:\n  listen:\n    quiet_end_s: 6\n")
    await hass.services.async_call(DOMAIN, "reload_tuning", {}, blocking=True)
    await hass.async_block_till_done()
    assert tuning.value(hass.data["conversation_tuning"], "turn.listen.quiet_end_s") == 6
    assert len(events) == 2
    assert hass.data[DATA_PANELS][PANEL_URL_PATH].config["tuning"]["values"]["turn.listen.quiet_end_s"] == 6


async def test_no_file_means_defaults(hass: HomeAssistant) -> None:
    await _add(hass)
    assert hass.data["conversation_tuning"] == tuning.make_payload({})


async def test_options_edit_the_file(hass: HomeAssistant, config_dir: Path) -> None:
    entry = await _add(hass)
    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"next_step_id": "tuning"})
    assert result["type"] is FlowResultType.FORM and result["step_id"] == "tuning"
    # wrong: shown again, nothing written
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {"tuning": "version: 1\nconversation:\n  end_p: 2\n"}
    )
    assert result["type"] is FlowResultType.FORM and result["errors"] == {"base": "invalid_tuning"}
    assert "conversation.end_p" in result["description_placeholders"]["problems"]
    assert not (config_dir / "conversation-tuning.yaml").exists()
    # right: written and in effect
    text = "version: 1\nconversation:\n  end_p: 0.9\n"
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"tuning": text})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    assert (config_dir / "conversation-tuning.yaml").read_text() == text
    assert tuning.value(hass.data["conversation_tuning"], "conversation.end_p") == 0.9
    # the other options are unchanged
    assert hass.config_entries.async_entries(DOMAIN)[0].options["title"] == "Kattio"
    # opened again: the file's text
    result = await hass.config_entries.options.async_init(entry.entry_id)
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"next_step_id": "tuning"})
    schema = result["data_schema"].schema
    assert next(iter(schema)).default() == text


async def test_pushed_to_the_boxes(hass: HomeAssistant, config_dir: Path) -> None:
    calls = async_mock_service(hass, "esphome", "kattio_box_2_set_tuning")
    (config_dir / "conversation-tuning.yaml").write_text("interrupt:\n  duck_level: 0.3\n")
    await _add(hass)
    await hass.async_block_till_done()
    sent = {c.data["key"]: c.data["value"] for c in calls}
    assert set(sent) == {*tuning.BOX_KEYS, "hash"}
    # the file's value, the default for the rest (a key taken out of the file goes back), the hash last
    assert sent["interrupt.duck_level"] == "0.3" and sent["turn.ha_end_guard_s"] == "5"
    assert sent["conversation.after_answer_wait_s"] == "0.6"
    assert calls[-1].data == {"key": "hash", "value": hass.data["conversation_tuning"]["hash"]}

    # the box comes back after being away: it gets it again (once, a moment after its entities return)
    entry = MockConfigEntry(domain="esphome", data={"device_name": "kattio-box-2"})
    entry.add_to_hass(hass)
    reg = er.async_get(hass)
    reg.async_get_or_create("assist_satellite", "esphome", "box2-sat", config_entry=entry, suggested_object_id="kattio_box_2")
    reg.async_get_or_create("switch", "esphome", "box2-sw", config_entry=entry, suggested_object_id="box2_switch")
    hass.states.async_set("assist_satellite.kattio_box_2", "unavailable")
    hass.states.async_set("switch.box2_switch", "unavailable")
    await hass.async_block_till_done()
    calls.clear()
    hass.states.async_set("assist_satellite.kattio_box_2", "idle")
    hass.states.async_set("switch.box2_switch", "on")
    await hass.async_block_till_done()
    assert not calls
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=push.BOX_SETTLE_S + 1))
    await hass.async_block_till_done()
    assert len(calls) == len(tuning.BOX_KEYS) + 1

    # a change goes out at once
    calls.clear()
    await tuning.async_save_text(hass, "interrupt:\n  duck_level: 0.1\n")
    await hass.async_block_till_done()
    assert {c.data["key"]: c.data["value"] for c in calls}["interrupt.duck_level"] == "0.1"


async def test_pushed_to_the_services(hass: HomeAssistant, config_dir: Path, aioclient_mock) -> None:
    (config_dir / "conversation-tuning.yaml").write_text("turn:\n  end:\n    complete_p: 0.8\n")
    payload = tuning.make_payload({"turn": {"end": {"complete_p": 0.8}}})
    ok = {"ok": True, "hash": payload["hash"]}
    for url in (f"{TURN}/turns/config", f"{TURN}/speakers/config", f"{AGENT}/v1/tuning"):
        aioclient_mock.post(url, json=ok)
        aioclient_mock.get(url, json=payload)
    aioclient_mock.get(f"{TURN}/trace", json={"seq": 0, "events": []})
    aioclient_mock.get(f"{AGENT}/v1/trace", json={"seq": 0, "events": []})
    await _add(hass, turn_service_url=TURN + "/", turn_service_token="tt", agent_service_url=AGENT, agent_service_token="secret")
    await hass.async_block_till_done()
    posts = [c for c in aioclient_mock.mock_calls if c[0] == "POST"]
    assert sorted(str(c[1]) for c in posts) == sorted(
        [f"{TURN}/turns/config", f"{TURN}/speakers/config", f"{AGENT}/v1/tuning"]
    )
    # the same payload for every receiver (I1), with each service's token
    assert all(c[2] == payload for c in posts)
    by_url = {str(c[1]): c[3] for c in posts}
    assert by_url[f"{AGENT}/v1/tuning"]["Authorization"] == "Bearer secret"
    assert by_url[f"{TURN}/turns/config"]["Authorization"] == "Bearer tt"

    # the regular check: a service with the same hash is left alone
    aioclient_mock.mock_calls.clear()
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=push.SYNC_S + 1))
    await hass.async_block_till_done()
    assert not [c for c in aioclient_mock.mock_calls if c[0] == "POST"]


async def test_service_restarted_with_another_tuning_gets_it_again(hass: HomeAssistant, aioclient_mock) -> None:
    payload = tuning.make_payload({})
    aioclient_mock.post(f"{AGENT}/v1/tuning", json={"ok": True, "hash": payload["hash"]})
    aioclient_mock.get(f"{AGENT}/v1/tuning", json={"version": 1, "hash": "00000000", "tuning": {}})
    aioclient_mock.get(f"{AGENT}/v1/trace", json={"seq": 0, "events": []})
    await _add(hass, agent_service_url=AGENT)
    await hass.async_block_till_done()
    aioclient_mock.mock_calls.clear()
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=push.SYNC_S + 1))
    await hass.async_block_till_done()
    assert [c[0] for c in aioclient_mock.mock_calls if str(c[1]).endswith("/v1/tuning")] == ["GET", "POST"]


async def test_no_service_urls_no_requests(hass: HomeAssistant, aioclient_mock) -> None:
    await _add(hass)
    await hass.async_block_till_done()
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=push.SYNC_S + 1))
    await hass.async_block_till_done()
    assert aioclient_mock.call_count == 0
