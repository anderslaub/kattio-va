"""Delivery of what Kattio says by itself: the open page, the box, or notifications that open the conversation."""

import base64

import pytest

from homeassistant import config_entries
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.setup import async_setup_component

from pytest_homeassistant_custom_component.common import MockConfigEntry, async_mock_service

from custom_components.kattio import delivery, webpush
from custom_components.kattio.const import DEFAULT_OPTIONS, DOMAIN
from custom_components.kattio.history import DATA_HISTORY

ANDERS = "person.anders_laub"
OPTIONS = {**DEFAULT_OPTIONS, "owner": ANDERS}


def _phone(hass: HomeAssistant, name: str, tracker: str, os_name: str, manufacturer: str, model: str | None = None) -> None:
    entry = MockConfigEntry(domain="mobile_app", data={"os_name": os_name, "device_name": name})
    entry.add_to_hass(hass)
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id, identifiers={("mobile_app", tracker)}, name=name, manufacturer=manufacturer,
        model=model,
    )
    er.async_get(hass).async_get_or_create(
        "device_tracker", "mobile_app", tracker, suggested_object_id=tracker, device_id=device.id, config_entry=entry
    )


@pytest.fixture
async def house(hass: HomeAssistant, hass_admin_user, hass_read_only_user):
    """Anders (an Android phone) and Jonas (an iPhone), Kattio set up with Anders as owner"""
    assert await async_setup_component(hass, "websocket_api", {})
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    await hass.config_entries.flow.async_configure(result["flow_id"], {k: v for k, v in OPTIONS.items() if v != ""})
    await hass.async_block_till_done()
    _phone(hass, "Pixel 9 Pro", "pixel_9_pro", "Android", "Google", "Pixel 9 Pro")
    _phone(hass, "Jonas iPhone", "jonas_iphone", "iOS", "Apple")
    hass.states.async_set(
        ANDERS, "home",
        {"friendly_name": "Anders Laub", "user_id": hass_admin_user.id, "device_trackers": ["device_tracker.pixel_9_pro"]},
    )
    hass.states.async_set(
        "person.jonas", "home",
        {"friendly_name": "Jonas", "user_id": hass_read_only_user.id, "device_trackers": ["device_tracker.jonas_iphone"]},
    )
    return {
        "anders": async_mock_service(hass, "notify", "mobile_app_pixel_9_pro"),
        "jonas": async_mock_service(hass, "notify", "mobile_app_jonas_iphone"),
        "announce": async_mock_service(hass, "assist_satellite", "announce"),
        "admin": hass_admin_user,
        "jonas_user": hass_read_only_user,
    }


async def test_a_prompt_kattio_started_goes_to_the_owner(hass: HomeAssistant, house) -> None:
    went = await delivery.async_deliver(
        hass, OPTIONS, {"kind": "prompt", "started_by": "self", "text": "Good morning.", "open_conversation_id": "pi-run-1"}
    )
    assert "phone:mobile_app_pixel_9_pro" in went and not house["jonas"]
    data = house["anders"][0].data
    assert data["message"] == "Good morning."
    assert data["data"]["clickAction"] == "/kattio?conversation=pi-run-1"
    # the conversation is in Anders's history, to be there when the notification is opened
    c = hass.data[DATA_HISTORY].conversations["pi-run-1"]
    assert c["user_id"] == house["admin"].id
    assert {k: v for k, v in c["messages"][-1].items() if k != "id"} == {"role": "assistant", "text": "Good morning."}
    assert c["messages"][-1]["id"]


async def test_open_page_gets_it_live(hass: HomeAssistant, house, hass_ws_client) -> None:
    ws = await hass_ws_client(hass)
    await ws.send_json_auto_id({"type": "kattio/subscribe", "page": "page-one-1", "conversation_id": "kattio-c1"})
    sub = await ws.receive_json()
    assert sub["success"]
    hass.data[DATA_HISTORY].save(house["admin"].id, "kattio-c1", [{"role": "user", "text": "news?"}], None)
    went = await delivery.async_deliver(
        hass, OPTIONS, {"kind": "hamster", "text": "Three headlines.", "conversation_id": "kattio-c1", "quiet_s": 400}
    )
    assert went == ["page", "history"]
    event = await ws.receive_json()
    assert event["event"]["text"] == "Three headlines." and event["event"]["conversation_id"] == "kattio-c1"
    assert not house["anders"]
    # kept in the history with the id the page gets, so the page's own save does not add it twice
    kept = hass.data[DATA_HISTORY].conversations["kattio-c1"]["messages"]
    assert kept[-1]["id"] == event["event"]["message_id"] and kept[-1]["text"] == "Three headlines."
    hass.data[DATA_HISTORY].save(
        house["admin"].id, "kattio-c1",
        [{"id": kept[0]["id"], "role": "user", "text": "news?"}, {"id": event["event"]["message_id"], "role": "assistant", "text": "Three headlines."}],
        None,
    )
    assert len(hass.data[DATA_HISTORY].conversations["kattio-c1"]["messages"]) == 2

    # hidden: a notification (and the page shows a banner)
    await ws.send_json_auto_id({"type": "kattio/presence", "page": "page-one-1", "visible": False})
    assert (await ws.receive_json())["success"]
    went = await delivery.async_deliver(
        hass, OPTIONS, {"kind": "hamster", "text": "More news.", "conversation_id": "kattio-c1", "quiet_s": 400}
    )
    assert "phone:mobile_app_pixel_9_pro" in went and "history" in went
    banner = await ws.receive_json()
    assert banner["event"]["type"] == "notice" and banner["event"]["conversation_id"] == "kattio-c1"
    assert hass.data[DATA_HISTORY].conversations["kattio-c1"]["messages"][-1]["text"] == "More news."


async def test_box_while_someone_is_there_else_a_notification(hass: HomeAssistant, house) -> None:
    hass.states.async_set("assist_satellite.kattio_box_2", "idle", {"supported_features": 2})
    notice = {
        "kind": "task",
        "text": "The lights are on.",
        "conversation_id": "01M8KK2WTAKC9J2H496AETZXVB",
        "open_conversation_id": "pi-01M8KK2WTAKC9J2H496AETZXVB",
        "satellite_id": "assist_satellite.kattio_box_2",
        "person": "Anders",
    }
    assert await delivery.async_deliver(hass, OPTIONS, {**notice, "quiet_s": 20}) == ["box", "history"]
    assert house["announce"][0].data["message"] == "The lights are on." and not house["anders"]
    # said on the box, and in Anders's history too (#27)
    kept = hass.data[DATA_HISTORY].conversations["pi-01M8KK2WTAKC9J2H496AETZXVB"]
    assert kept["messages"][-1]["text"] == "The lights are on."
    went = await delivery.async_deliver(hass, OPTIONS, {**notice, "quiet_s": 300})
    assert "phone:mobile_app_pixel_9_pro" in went and len(house["announce"]) == 1
    # opens the box conversation under the id Home Assistant keeps
    assert house["anders"][0].data["data"]["clickAction"] == "/kattio?conversation=pi-01M8KK2WTAKC9J2H496AETZXVB"


async def test_wakeup_on_a_box_is_said_there_and_notified(hass: HomeAssistant, house) -> None:
    hass.states.async_set("assist_satellite.kattio_box_2", "idle")
    went = await delivery.async_deliver(
        hass, OPTIONS, {"kind": "wakeup", "text": "Time for the dentist.", "satellite_id": "assist_satellite.kattio_box_2",
                        "person": "Jonas", "open_conversation_id": "pi-w1"}
    )
    assert "box" in went and "phone:mobile_app_jonas_iphone" in went and not house["anders"]


async def test_message_for_jonas_reaches_his_iphone(hass: HomeAssistant, house) -> None:
    went = await delivery.async_deliver(
        hass, OPTIONS,
        {"kind": "message", "text": "Anders asks if you're home for dinner.", "to": "Jonas", "from": "Anders Laub",
         "conversation_id": "pi-msg-1", "open_conversation_id": "pi-msg-1"},
    )
    assert "phone:mobile_app_jonas_iphone" in went and not house["anders"]
    data = house["jonas"][0].data
    assert data["data"]["url"] == "/kattio?conversation=pi-msg-1"
    assert data["title"] == "Kattio: from Anders Laub"
    c = hass.data[DATA_HISTORY].conversations["pi-msg-1"]
    assert c["user_id"] == house["jonas_user"].id and c["title"] == "Message from Anders Laub"
    assert [m["role"] for m in c["messages"]] == ["note", "assistant"]


async def test_message_for_someone_unknown_goes_back_to_the_owner(hass: HomeAssistant, house) -> None:
    await delivery.async_deliver(hass, OPTIONS, {"kind": "message", "text": "Hi.", "to": "Magnus", "conversation_id": "pi-msg-2"})
    assert "couldn't find Magnus" in house["anders"][0].data["message"]
    assert "pi-msg-2" not in hass.data[DATA_HISTORY].conversations


async def test_kattio_app_users_get_the_app_link(hass: HomeAssistant, house, hass_ws_client) -> None:
    ws = await hass_ws_client(hass)
    await ws.send_json_auto_id({"type": "kattio/subscribe", "page": "page-app-1", "app": True})
    assert (await ws.receive_json())["success"]
    await delivery.async_deliver(hass, OPTIONS, {"kind": "prompt", "started_by": "self", "text": "Hi.", "open_conversation_id": "pi-h 2"})
    assert house["anders"][0].data["data"]["clickAction"] == "deep-link://kattio://conversation/pi-h%202"


async def test_the_app_link_goes_only_to_the_phone_with_the_app(hass: HomeAssistant, house, hass_ws_client) -> None:
    """#29: the Kattio app on a tablet does not make the Pixel's notifications open an app it doesn't have"""
    ws = await hass_ws_client(hass)
    await ws.send_json_auto_id(
        {"type": "kattio/subscribe", "page": "page-tab-1", "app": True, "device": {"manufacturer": "Lenovo", "model": "Tab M10"}}
    )
    assert (await ws.receive_json())["success"]
    await delivery.async_deliver(hass, OPTIONS, {"kind": "prompt", "started_by": "self", "text": "Hi.", "open_conversation_id": "pi-a"})
    assert house["anders"][0].data["data"]["clickAction"] == "/kattio?conversation=pi-a"
    # ... and on the Pixel itself it does (the manufacturer and model as the Companion app registered them)
    ws = await hass_ws_client(hass)
    await ws.send_json_auto_id(
        {"type": "kattio/subscribe", "page": "page-pix-1", "app": True, "device": {"manufacturer": "google", "model": "Pixel 9  Pro"}}
    )
    assert (await ws.receive_json())["success"]
    await delivery.async_deliver(hass, OPTIONS, {"kind": "prompt", "started_by": "self", "text": "Hi.", "open_conversation_id": "pi-b"})
    assert house["anders"][1].data["data"]["clickAction"] == "deep-link://kattio://conversation/pi-b"


async def test_a_notice_that_expects_an_answer_starts_a_conversation_on_the_box(hass: HomeAssistant, house) -> None:
    """I4: expects_answer -> start_conversation (the box listens), otherwise announce; the trace says so"""
    start = async_mock_service(hass, "assist_satellite", "start_conversation")
    traced = []
    hass.bus.async_listen("conversation_trace", lambda e: traced.append(dict(e.data)))
    hass.states.async_set("assist_satellite.kattio_box_2", "idle", {"supported_features": 3})
    notice = {
        "kind": "task", "text": "The lights are on. Anything else", "satellite_id": "assist_satellite.kattio_box_2",
        "person": "Anders", "quiet_s": 10, "thread": "t-0123456789ab", "conversation_id": "01KB",
    }
    assert "box" in await delivery.async_deliver(hass, OPTIONS, {**notice, "expects_answer": True})
    assert start[0].data["start_message"] == "The lights are on. Anything else" and not house["announce"]
    # a question mark does not decide it when the agent service said no
    assert "box" in await delivery.async_deliver(hass, OPTIONS, {**notice, "text": "Done?", "expects_answer": False})
    assert len(start) == 1 and house["announce"][0].data["message"] == "Done?"
    await hass.async_block_till_done()
    notices = [t for t in traced if t["type"] == "notice"]
    assert [(n["route"], n["listen"], n["satellite"], n["thread"], n["kind"]) for n in notices] == [
        ("box", True, "assist_satellite.kattio_box_2", "t-0123456789ab", "task"),
        ("box", False, "assist_satellite.kattio_box_2", "t-0123456789ab", "task"),
    ]
    assert all(isinstance(n["t"], int) and n["tuning"] for n in notices)


async def test_notice_trace_for_a_page_and_a_phone(hass: HomeAssistant, house, hass_ws_client) -> None:
    traced = []
    hass.bus.async_listen("conversation_trace", lambda e: traced.append(dict(e.data)))
    ws = await hass_ws_client(hass)
    await ws.send_json_auto_id({"type": "kattio/subscribe", "page": "page-tr-1", "conversation_id": "kattio-t1"})
    assert (await ws.receive_json())["success"]
    hass.data[DATA_HISTORY].save(house["admin"].id, "kattio-t1", [{"role": "user", "text": "hi"}], None)
    await delivery.async_deliver(hass, OPTIONS, {"kind": "hamster", "text": "Done.", "conversation_id": "kattio-t1", "thread": "t-1"})
    await delivery.async_deliver(hass, OPTIONS, {"kind": "prompt", "started_by": "self", "text": "Hi."})
    await hass.async_block_till_done()
    assert [(t["route"], t["satellite"], t["listen"]) for t in traced] == [
        ("page", f"page:{house['admin'].id}", False),
        ("phone", None, False),
    ]


async def test_a_page_in_a_spoken_conversation_counts_as_there(hass: HomeAssistant, house, hass_ws_client) -> None:
    """#26: a hands-free talk keeps the page present (nobody touches it), also after a minute"""
    from custom_components.kattio import live

    ws = await hass_ws_client(hass)
    await ws.send_json_auto_id({"type": "kattio/subscribe", "page": "page-talk-1", "conversation_id": "kattio-c9"})
    assert (await ws.receive_json())["success"]
    await ws.send_json_auto_id({"type": "kattio/presence", "page": "page-talk-1", "talking": True})
    assert (await ws.receive_json())["success"]
    page = live.get(hass).pages["page-talk-1"]
    page.active_at -= 3600
    assert live.get(hass).present(house["admin"].id, {"kattio-c9"})
    await ws.send_json_auto_id({"type": "kattio/presence", "page": "page-talk-1", "talking": False})
    assert (await ws.receive_json())["success"]
    assert not live.get(hass).present(house["admin"].id, {"kattio-c9"})


async def test_subscribe_needs_an_allowed_user(hass: HomeAssistant, house, hass_ws_client) -> None:
    """#29: kattio/subscribe checks the allowed users"""
    other = await hass.auth.async_create_user("Guest")
    entry = hass.config_entries.async_entries("kattio")[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "users": [other.id]})
    await hass.async_block_till_done()
    ws = await hass_ws_client(hass)
    await ws.send_json_auto_id({"type": "kattio/subscribe", "page": "page-no-1"})
    r = await ws.receive_json()
    assert not r["success"] and r["error"]["code"] == "unauthorized"


async def test_the_event_is_delivered(hass: HomeAssistant, house) -> None:
    hass.bus.async_fire("pi_agent_notice", {"kind": "prompt", "started_by": "self", "text": "Evening."})
    await hass.async_block_till_done()
    assert house["anders"][0].data["message"] == "Evening."


async def test_nowhere_to_send_makes_a_persistent_notification(hass: HomeAssistant, house) -> None:
    from homeassistant.components.persistent_notification import _async_get_or_create_notifications

    went = await delivery.async_deliver(hass, {**OPTIONS, "owner": ""}, {"kind": "prompt", "started_by": "self", "text": "Anyone?"})
    assert went == ["persistent"]
    assert any(n["message"] == "Anyone?" for n in _async_get_or_create_notifications(hass).values())


def _browser() -> dict:
    """A browser's push subscription with a real key pair"""
    from cryptography.hazmat.primitives import serialization
    from cryptography.hazmat.primitives.asymmetric import ec

    key = ec.generate_private_key(ec.SECP256R1())
    raw = key.public_key().public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)
    b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b"=").decode()  # noqa: E731
    return {"endpoint": "https://push.example/abc", "keys": {"p256dh": b64(raw), "auth": b64(b"0123456789abcdef")}}


async def test_browsers_get_signed_pushes_and_gone_ones_are_forgotten(
    hass: HomeAssistant, house, hass_ws_client, monkeypatch
) -> None:
    ws = await hass_ws_client(hass)
    await ws.send_json_auto_id({"type": "kattio/push/key"})
    key = (await ws.receive_json())["result"]["public_key"]
    assert len(base64.urlsafe_b64decode(key + "==")) == 65
    await ws.send_json_auto_id({"type": "kattio/push/register", "subscription": _browser(), "label": "Firefox"})
    assert (await ws.receive_json())["success"]

    sent = []

    class Resp:
        def __init__(self, status):
            self.status_code = status
            self.text = ""
            self.headers = {}
            self.reason = "Gone"

    status = [201]

    def post(url, data=None, headers=None, timeout=None, **kw):
        sent.append({"url": url, "headers": headers, "data": data})
        return Resp(status[0])

    import pywebpush

    monkeypatch.setattr(pywebpush.requests, "post", post)
    went = await delivery.async_deliver(hass, OPTIONS, {"kind": "prompt", "started_by": "self", "text": "Hello browser."})
    assert "browsers" in went
    assert sent[0]["url"] == "https://push.example/abc"
    assert sent[0]["headers"]["Authorization"].startswith("vapid t=")
    assert sent[0]["data"]  # encrypted for the browser

    status[0] = 410
    await delivery.async_deliver(hass, OPTIONS, {"kind": "prompt", "started_by": "self", "text": "Gone?"})
    assert webpush.get(hass).browsers[house["admin"].id] == []


async def test_presence_for_an_unknown_page_is_refused(hass: HomeAssistant, house, hass_ws_client) -> None:
    ws = await hass_ws_client(hass)
    await ws.send_json_auto_id({"type": "kattio/presence", "page": "nope-nope", "active": True})
    assert not (await ws.receive_json())["success"]


async def test_a_prompt_run_for_jonas_reaches_him_with_the_written_answer(hass: HomeAssistant, house) -> None:
    """kattio.run_prompt for Jonas: the answer goes to Jonas (not the owner); pages and notifications get the
    written answer, the history the prompt with a note."""

    sent = []

    async def fake_run(call):
        sent.append(dict(call.data))
        return {"started": True, "conversation_id": "pi-run-j"}

    from homeassistant.core import SupportsResponse

    hass.services.async_register("pi_agent", "run_prompt", fake_run, supports_response=SupportsResponse.OPTIONAL)
    r = await hass.services.async_call(
        "kattio", "run_prompt",
        {"prompt": "Welcome {who} home.", "started_by": "person.jonas", "title": "Home", "data": {"who": "Jonas"}},
        blocking=True, return_response=True,
    )
    assert r == {"started": True, "reason": None, "conversation_id": "pi-run-j"}
    assert sent[0]["data"] == {"who": "Jonas"} and sent[0]["person"] == "Jonas"
    went = await delivery.async_deliver(
        hass, OPTIONS,
        {"kind": "prompt", "started_by": "person", "person": "Jonas", "title": "Home", "prompt": "Welcome Jonas home.",
         "text": "Welcome home, the tea is on.", "display": "Welcome home, the **tea** is on.",
         "conversation_id": "pi-run-j", "open_conversation_id": "pi-run-j"},
    )
    assert "phone:mobile_app_jonas_iphone" in went and not house["anders"]
    data = house["jonas"][0].data
    assert data["title"] == "Kattio: Home"
    assert data["message"] == "Welcome home, the **tea** is on."
    c = hass.data[DATA_HISTORY].conversations["pi-run-j"]
    assert c["user_id"] == house["jonas_user"].id and c["title"] == "Home"
    assert [m["role"] for m in c["messages"]] == ["note", "user", "assistant"]


async def test_run_prompt_refuses_someone_unknown(hass: HomeAssistant, house) -> None:
    from homeassistant.core import SupportsResponse
    from homeassistant.exceptions import ServiceValidationError

    hass.services.async_register("pi_agent", "run_prompt", lambda call: {}, supports_response=SupportsResponse.OPTIONAL)
    with pytest.raises(ServiceValidationError, match="not a person"):
        await hass.services.async_call(
            "kattio", "run_prompt", {"prompt": "x", "started_by": "person.nobody"}, blocking=True, return_response=True
        )


async def test_a_notice_waits_while_the_box_is_listening(hass: HomeAssistant, house) -> None:
    """Speaking on a box that is listening would end the person's turn: the notice waits until it is free"""
    import asyncio

    hass.states.async_set("assist_satellite.kattio_box_2", "listening", {"supported_features": 3})
    task = hass.async_create_task(delivery.async_deliver(hass, OPTIONS, {
        "kind": "task", "text": "Done.", "satellite_id": "assist_satellite.kattio_box_2", "person": "Anders",
        "quiet_s": 10, "expects_answer": False,
    }))
    await asyncio.sleep(0.6)
    assert not house["announce"]
    hass.states.async_set("assist_satellite.kattio_box_2", "idle", {"supported_features": 3})
    assert "box" in await asyncio.wait_for(task, 3)
    assert house["announce"][0].data["message"] == "Done."
