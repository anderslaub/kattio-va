"""Open Kattio pages: each subscribes for live messages, and says which conversation it shows, whether it is
visible and when it was last used. A message for a conversation that is open, visible and used within the last
minute (or in a spoken conversation right then) goes there instead of a notification. The page also says whether
it runs in the Kattio app (Android), and on which phone (manufacturer and model), so notifications on that phone
open the app; the user's other phones open the page in the Companion app.

After its connection to Home Assistant comes back, the page says again what it shows (the subscription itself is
renewed with what it said first). Only users allowed to use Kattio may subscribe."""

from __future__ import annotations

from dataclasses import dataclass
import time
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import DOMAIN
from .history import DATA_HISTORY, DATA_LOADED, History
from .people import Phone, device_key

DATA_LIVE = f"{DOMAIN}_live"
DATA_COMMANDS = f"{DOMAIN}_live_commands"
STORAGE_KEY = f"{DOMAIN}.apps"
STORAGE_VERSION = 1
# a page used this recently counts as someone being there
ACTIVE_S = 60
# apps seen before phones were told apart: on every Android phone of that user
ANY_PHONE = "*"


@dataclass
class Page:
    user_id: str
    connection: websocket_api.ActiveConnection
    msg_id: int
    conversation_id: str | None = None
    visible: bool = True
    active_at: float = 0.0
    # a spoken conversation is going on in the page: someone is there however long ago it was touched
    talking: bool = False

    def present(self, now: float | None = None) -> bool:
        return self.visible and (self.talking or (now or time.time()) - self.active_at < ACTIVE_S)


class Live:
    def __init__(self, store: Store, apps: dict[str, dict[str, float]]) -> None:
        # by the page's own token (it says which page it is in presence updates)
        self.pages: dict[str, Page] = {}
        self.store = store
        # user_id -> {phone (device_key) -> when a page last ran in the Kattio app there}
        self.apps = apps

    def present(self, user_id: str, conversation_ids: set[str], now: float | None = None) -> list[Page]:
        """This user's pages that show one of these conversations and have someone there"""
        return [
            p
            for p in self.pages.values()
            if p.user_id == user_id and p.conversation_id in conversation_ids and p.present(now)
        ]

    def send(self, pages: list[Page], message: dict[str, Any]) -> None:
        for p in pages:
            p.connection.send_message(websocket_api.event_message(p.msg_id, message))

    def broadcast(self, user_id: str, message: dict[str, Any]) -> None:
        """To every open page of this user (they show a banner for another conversation)"""
        self.send([p for p in self.pages.values() if p.user_id == user_id], message)

    def uses_app(self, user_id: str, phone: Phone | None = None) -> bool:
        """The Kattio app runs on this phone of the user's (no phone: on any)"""
        seen = self.apps.get(user_id) or {}
        if phone is None:
            return bool(seen)
        return ANY_PHONE in seen or (bool(phone.key) and phone.key in seen)

    @callback
    def app_seen(self, user_id: str, device: str | None) -> None:
        seen = self.apps.setdefault(user_id, {})
        key = device or ANY_PHONE
        if key not in seen:
            # this phone is known now: the old "any phone" guess goes
            if key != ANY_PHONE:
                seen.pop(ANY_PHONE, None)
            seen[key] = time.time()
            self.store.async_delay_save(lambda: {"apps": self.apps}, 2)

    @callback
    def close(self) -> None:
        self.pages.clear()


def _apps(saved: dict[str, Any]) -> dict[str, dict[str, float]]:
    """Saved before phones were told apart: user -> time"""
    out: dict[str, dict[str, float]] = {}
    for user, value in (saved or {}).items():
        if isinstance(value, dict):
            out[user] = {str(k): float(v) for k, v in value.items()}
        elif isinstance(value, (int, float)):
            out[user] = {ANY_PHONE: float(value)}
    return out


async def async_setup(hass: HomeAssistant) -> Live:
    if (live := hass.data.get(DATA_LIVE)) is None:
        store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY, private=True)
        saved = await store.async_load() or {}
        live = Live(store, _apps(saved.get("apps", {})))
        hass.data[DATA_LIVE] = live
    if not hass.data.get(DATA_COMMANDS):
        hass.data[DATA_COMMANDS] = True
        for command in (ws_subscribe, ws_presence):
            websocket_api.async_register_command(hass, command)
    return live


def get(hass: HomeAssistant) -> Live | None:
    return hass.data.get(DATA_LIVE)


async def async_unload(hass: HomeAssistant) -> None:
    """Open pages are let go (they get no more messages); which phones have the app is saved now"""
    live: Live | None = hass.data.pop(DATA_LIVE, None)
    if live is not None:
        live.close()
        await live.store.async_save({"apps": live.apps})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "kattio/subscribe",
        vol.Required("page"): vol.All(str, vol.Length(min=8, max=64)),
        vol.Optional("conversation_id"): vol.Any(str, None),
        vol.Optional("app", default=False): bool,
        # the phone the Kattio app runs on (it says so itself)
        vol.Optional("device"): vol.Any(
            None, {vol.Optional("manufacturer"): vol.Any(None, str), vol.Optional("model"): vol.Any(None, str)}
        ),
        vol.Optional("visible"): bool,
        vol.Optional("talking"): bool,
    }
)
@callback
def ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """A Kattio page opens: live messages for this user come as events on this subscription"""
    history: History | None = hass.data.get(DATA_HISTORY)
    if (live := get(hass)) is None or history is None or not hass.data.get(DATA_LOADED):
        connection.send_error(msg["id"], "not_loaded", "Kattio is not set up")
        return
    if not history.allowed(connection.user):
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "Not allowed for this user")
        return
    key = msg["page"]
    if (old := live.pages.get(key)) is not None and old.user_id != connection.user.id:
        connection.send_error(msg["id"], "invalid", "That page token is taken")
        return
    live.pages[key] = Page(
        user_id=connection.user.id,
        connection=connection,
        msg_id=msg["id"],
        conversation_id=msg.get("conversation_id"),
        active_at=time.time(),
        visible=msg.get("visible", True),
        talking=msg.get("talking", False),
    )
    if msg["app"]:
        device = msg.get("device") or {}
        live.app_seen(connection.user.id, device_key(device.get("manufacturer"), device.get("model")) or None)

    @callback
    def closed() -> None:
        if (page := live.pages.get(key)) is not None and page.connection is connection:
            live.pages.pop(key, None)

    connection.subscriptions[msg["id"]] = closed
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "kattio/presence",
        vol.Required("page"): str,
        vol.Optional("conversation_id"): vol.Any(str, None),
        vol.Optional("visible"): bool,
        vol.Optional("active", default=False): bool,
        # a spoken conversation started (true) or ended (false) in the page
        vol.Optional("talking"): bool,
    }
)
@callback
def ws_presence(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """The page shows another conversation, was hidden or shown, or was just used"""
    live = get(hass)
    page = live.pages.get(msg["page"]) if live else None
    if page is None or page.user_id != connection.user.id:
        connection.send_error(msg["id"], "not_found", "No such Kattio page")
        return
    if "conversation_id" in msg:
        page.conversation_id = msg["conversation_id"]
    if "visible" in msg:
        page.visible = msg["visible"]
    if "talking" in msg:
        page.talking = msg["talking"]
    if msg["active"]:
        page.active_at = time.time()
    connection.send_result(msg["id"])
