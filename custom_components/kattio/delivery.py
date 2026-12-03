"""What Kattio says by itself (the Pi Agent integration's pi_agent_notice event: a finished task, a wake-up, a
hamster, a prompt run by an automation, a message passed on) goes to the right person, where they are:

1. the conversation is open in one of their Kattio pages, visible and used within the last minute: shown there;
2. it is a voice box's conversation that had a request within the last minute: said on the box (with
   `assist_satellite.start_conversation` when the notice expects an answer, so the box listens for it; otherwise
   announced);
3. otherwise a notification on their phones (Companion app) and browsers (Web Push), which opens the
   conversation. Wake-ups with a box are also said on it.

Whatever the route, the message is added to the receiver's conversation in their history (with its own message
id, which the page keeps too), so it is there when the conversation is opened later. Afterwards the bus event
`conversation_trace` {type: "notice", thread, satellite, route: page|box|phone|none, listen, kind,
conversation_id} says where it went (the Pi Agent binds the satellite to the notice's thread with it).

The receiver: the person a message is for; for a prompt run by an automation (kattio.run_prompt), the person it
was run for, or the owner when Kattio started it itself; else the user whose page conversation it is; else the
voice the conversation was with; else the owner (Kattio's options).

What is shown (pages, history, notifications) is the written answer (`display`: Markdown, links) when the bridge
sends one; a box says the spoken `text`.
"""

from __future__ import annotations

import asyncio

import logging
from typing import Any
from urllib.parse import quote

from homeassistant.components import persistent_notification
from homeassistant.core import Event, HomeAssistant

from . import live as live_mod, trace, webpush
from .const import CONF_OWNER, CONF_TITLE, PANEL_URL_PATH
from .history import DATA_HISTORY, History, message_id
from .people import Person, find_person, get_person, person_for_user, phones

_LOGGER = logging.getLogger(__name__)

EVENT_NOTICE = "pi_agent_notice"
# a box conversation that had a request this recently has someone there
ACTIVE_S = live_mod.ACTIVE_S
MAX_TEXT = 1000
# what may be said on a box when nobody is known to be there (they are about the house, or set there)
ALSO_ON_BOX = ("wakeup",)
# prompts run by kattio.run_prompt: conversation id -> the person (person.*) it was run for
DATA_RUNS = "kattio_runs"
# Android: tapping opens the Kattio app in the conversation (it handles kattio://conversation/<id>)
APP_LINK = "kattio://conversation/{id}"


def page_url(conversation_id: str) -> str:
    return f"/{PANEL_URL_PATH}?conversation={quote(conversation_id, safe='')}"


def app_link(conversation_id: str) -> str:
    return APP_LINK.format(id=quote(conversation_id, safe=""))


async def async_handle(hass: HomeAssistant, options: dict[str, Any], event: Event) -> list[str]:
    try:
        return await async_deliver(hass, options, dict(event.data))
    except Exception:  # noqa: BLE001 - one notice must never break the next
        _LOGGER.exception("Could not deliver a notice")
        return []


async def async_deliver(hass: HomeAssistant, options: dict[str, Any], data: dict[str, Any]) -> list[str]:
    """Deliver one notice; where it went ("page", "box", "phone:<service>", "browsers", "history", "persistent").
    The trace event says where it went"""
    outcome: dict[str, Any] = {"satellite": None, "listen": False}
    went = await _async_deliver(hass, options, data, outcome)
    if went or str(data.get("text") or data.get("display") or "").strip():
        route = (
            "page" if "page" in went
            else "box" if "box" in went
            else "phone" if any(w.startswith("phone:") or w == "browsers" for w in went)
            else "none"
        )
        trace.fire(
            hass,
            {
                "type": "notice",
                "kind": str(data.get("kind") or "notice"),
                "route": route,
                "thread": data.get("thread"),
                "satellite": outcome["satellite"] if route in ("page", "box") else None,
                "listen": bool(outcome["listen"]) if route == "box" else False,
                "conversation_id": data.get("conversation_id") or data.get("open_conversation_id"),
            },
        )
    return went


async def _async_deliver(
    hass: HomeAssistant, options: dict[str, Any], data: dict[str, Any], outcome: dict[str, Any]
) -> list[str]:
    spoken = str(data.get("text") or "").strip()[:MAX_TEXT]
    text = str(data.get("display") or spoken).strip()[:MAX_TEXT]
    if not text:
        return []
    kind = str(data.get("kind") or "notice")
    history: History | None = hass.data.get(DATA_HISTORY)
    live = live_mod.get(hass)
    conv = data.get("conversation_id")
    open_id = data.get("open_conversation_id") or conv
    ids = {i for i in (conv, open_id) if i}
    owner = get_person(hass, options.get(CONF_OWNER))

    # who it is for
    user_id: str | None = None
    person: Person | None = None
    if kind == "message":
        person = find_person(hass, data.get("to"))
        if person is None:
            text = f"I couldn't find {data.get('to') or 'who that is for'} to pass this on: {text}"
            person = owner
            open_id = None  # the owner gets a notification without the receiver's conversation
            ids = set()
    elif kind == "prompt":
        runs: dict[str, str] = hass.data.get(DATA_RUNS, {})
        run_for = next((runs[i] for i in ids if i in runs), None)
        if data.get("started_by") != "self":
            person = get_person(hass, run_for) if run_for else find_person(hass, data.get("person"))
    else:
        for cid in ids:
            if history and (c := history.conversations.get(cid)):
                user_id = c["user_id"]
                break
        person = person_for_user(hass, user_id) if user_id else find_person(hass, data.get("person"))
    person = person or owner
    user_id = user_id or (person.user_id if person else None)

    # 1. an open page with someone there (the page keeps the message with the history's id)
    if user_id and live and (pages := live.present(user_id, ids)):
        shown = pages[0].conversation_id
        mid = _add_to_history(history, user_id, shown, kind, text, data) if history and shown else None
        live.send(
            pages,
            {"type": "message", "kind": kind, "conversation_id": shown, "text": text, "message_id": mid or message_id()},
        )
        outcome["satellite"] = f"page:{user_id}"
        return ["page", "history"] if mid else ["page"]

    went: list[str] = []
    satellite = data.get("satellite_id")
    quiet = data.get("quiet_s")
    expects = data.get("expects_answer")
    say = spoken or text
    # older agent services don't say whether an answer is expected: a question mark, then
    expects_answer = bool(expects) if expects is not None else say.rstrip().endswith("?")
    # 2. a box conversation with someone there
    if satellite and kind != "message" and isinstance(quiet, (int, float)) and quiet < ACTIVE_S:
        if (how := await _async_say(hass, satellite, say, kind, expects_answer)) is not None:
            outcome.update(satellite=satellite, listen=how == "start_conversation")
            went.append("box")
            # also in the history, to be there when the conversation is opened on a page
            if user_id and open_id and history and _add_to_history(history, user_id, open_id, kind, text, data):
                went.append("history")
            return went
    if satellite and kind in ALSO_ON_BOX and (how := await _async_say(hass, satellite, say, kind, expects_answer)):
        outcome.update(satellite=satellite, listen=how == "start_conversation")
        went.append("box")

    # 3. a notification, opening the conversation
    title = str(options.get(CONF_TITLE) or "Kattio")
    if kind == "message" and data.get("from"):
        title = f"{title}: from {data['from']}"
    elif data.get("title"):
        title = f"{title}: {data['title']}"
    mid = None
    if user_id and open_id and history and (mid := _add_to_history(history, user_id, open_id, kind, text, data)):
        went.append("history")
    link = open_id if user_id and open_id else None
    if person:
        for phone in phones(hass, person):
            app = bool(live and user_id and live.uses_app(user_id, phone))
            payload = _phone_payload(phone.ios, title, text, link, app)
            try:
                await hass.services.async_call("notify", phone.service, payload, blocking=True)
                went.append(f"phone:{phone.service}")
            except Exception:  # noqa: BLE001 - the other targets still get it
                _LOGGER.warning("Could not notify %s", phone.service, exc_info=True)
    if user_id and (push := webpush.get(hass)):
        reached = await push.send(
            user_id, {"title": title, "body": text, "url": page_url(link) if link else f"/{PANEL_URL_PATH}", "tag": f"kattio-{link or kind}"}
        )
        if reached:
            went.append("browsers")
    if user_id and live:
        # open pages of this user (another conversation, or hidden) show it as a banner
        live.broadcast(
            user_id,
            {"type": "notice", "kind": kind, "conversation_id": link, "text": text, "title": title, "message_id": mid},
        )
    if not any(w.startswith("phone:") or w == "browsers" for w in went):
        persistent_notification.async_create(hass, text, title=title)
        went.append("persistent")
    _LOGGER.debug("Notice (%s) for %s: %s -> %s", kind, person.name if person else user_id, text, went)
    return went


def _phone_payload(ios: bool, title: str, text: str, conversation_id: str | None, app: bool) -> dict[str, Any]:
    url = page_url(conversation_id) if conversation_id else f"/{PANEL_URL_PATH}"
    if ios:
        return {"title": title, "message": text, "data": {"url": url, "push": {"thread-id": "kattio"}}}
    click = f"deep-link://{app_link(conversation_id)}" if app and conversation_id else url
    return {
        "title": title,
        "message": text,
        "data": {
            "clickAction": click,
            "tag": f"kattio-{conversation_id or 'notice'}",
            "group": "kattio",
            "channel": "Kattio",
            "importance": "high",
        },
    }


def _add_to_history(
    history: History, user_id: str, conversation_id: str, kind: str, text: str, data: dict[str, Any]
) -> str | None:
    """The message goes into the receiver's conversation (a new one if needed), to be there when it is opened.
    Returns the message's id (None: the conversation is someone else's)"""
    old = history.conversations.get(conversation_id)
    if old is not None and old["user_id"] != user_id:
        return None
    added: list[dict[str, str]] = []
    title = None
    if kind == "message":
        note = f"Passed on from {data['from']}" if data.get("from") else "Passed on"
        added.append({"role": "note", "text": note})
        title = f"Message from {data['from']}" if data.get("from") else "A message"
    elif kind == "prompt" and old is None:
        name = str(data.get("title") or "A prompt")
        if data.get("started_by") == "self":
            added.append({"role": "note", "text": f"{name}: Kattio started this by itself"})
        else:
            added.append({"role": "note", "text": f"{name}: started by an automation"})
            if data.get("prompt"):
                added.append({"role": "user", "text": str(data["prompt"])[:MAX_TEXT]})
        title = name
    mid = message_id()
    added = [{**m, "id": message_id()} for m in added] + [{"id": mid, "role": "assistant", "text": text}]
    history.save(user_id, conversation_id, added, title if old is None else None)
    return mid


# the box is listening (someone may be talking), thinking or answering: a notice now would cut that off
BUSY_STATES = ("listening", "processing", "responding")
WAIT_FREE_S = 20.0


async def _async_wait_until_free(hass: HomeAssistant, satellite: str, max_s: float = WAIT_FREE_S, step: float = 0.25):
    """The satellite's state once it is no longer listening, thinking or answering (at most max_s): starting a
    conversation or an announcement on it ends the pipeline run that is on, with whatever the person was saying"""
    waited = 0.0
    state = hass.states.get(satellite)
    while state is not None and state.state in BUSY_STATES and waited < max_s:
        await asyncio.sleep(step)
        waited += step
        state = hass.states.get(satellite)
    if waited:
        _LOGGER.debug("Waited %.1f s for %s to be free before speaking", waited, satellite)
    return state


async def _async_say(hass: HomeAssistant, satellite: str, text: str, kind: str, expects_answer: bool) -> str | None:
    """Said on the voice box: a notice that expects an answer starts a conversation (the box listens for it), any
    other is announced. Returns how ("start_conversation" or "announce"), None when it could not be said"""
    state = await _async_wait_until_free(hass, satellite)
    if state is None:
        return None
    listen = expects_answer and bool(int(state.attributes.get("supported_features", 0)) & 2)
    try:
        if listen:
            await hass.services.async_call(
                "assist_satellite",
                "start_conversation",
                {
                    "start_message": text,
                    "extra_system_prompt": f"You just spoke up by yourself ({kind}) and said: {text}",
                },
                target={"entity_id": satellite},
                blocking=True,
            )
        else:
            await hass.services.async_call(
                "assist_satellite", "announce", {"message": text, "preannounce": False},
                target={"entity_id": satellite}, blocking=True,
            )
    except Exception:  # noqa: BLE001 - falls back to a notification
        _LOGGER.warning("Could not speak on %s", satellite, exc_info=True)
        return None
    return "start_conversation" if listen else "announce"
