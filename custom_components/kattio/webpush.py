"""Browser notifications (Web Push): a browser turns them on in the Kattio page, and gets Kattio's notifications
even with no Home Assistant tab open. The integration has its own key pair (VAPID, made once and kept) and keeps
each user's browsers; nothing to set up in YAML.

Pushes go through the browser maker's push service (Google, Mozilla, Apple); clicking one opens the page in that
conversation, which then needs Home Assistant to be reachable from that browser.
"""

from __future__ import annotations

import base64
import json
import logging
import time
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

STORAGE_KEY = f"{DOMAIN}.push"
STORAGE_VERSION = 1
DATA_PUSH = f"{DOMAIN}_push"
DATA_COMMANDS = f"{DOMAIN}_push_commands"
# per user
MAX_BROWSERS = 10
# a push nobody's browser fetched within this time is dropped by the push service
TTL_S = 12 * 3600
# who the push services may contact about this key (required by them; no personal address)
CONTACT = "mailto:kattio@localhost"


class WebPush:
    """The key pair and the browsers, saved by Home Assistant"""

    def __init__(self, hass: HomeAssistant, store: Store, data: dict[str, Any]) -> None:
        self.hass = hass
        self.store = store
        self.private_pem: str = data["private_pem"]
        self.public_key: str = data["public_key"]
        # user_id -> [{"endpoint", "keys": {"p256dh", "auth"}, "label", "created"}]
        self.browsers: dict[str, list[dict[str, Any]]] = data.get("browsers", {})

    def _save(self) -> None:
        self.store.async_delay_save(
            lambda: {"private_pem": self.private_pem, "public_key": self.public_key, "browsers": self.browsers}, 1
        )

    @callback
    def register(self, user_id: str, subscription: dict[str, Any], label: str) -> None:
        mine = [b for b in self.browsers.get(user_id, []) if b["endpoint"] != subscription["endpoint"]]
        mine.append({**subscription, "label": label[:80], "created": time.time()})
        self.browsers[user_id] = mine[-MAX_BROWSERS:]
        self._save()

    @callback
    def unregister(self, user_id: str, endpoint: str) -> None:
        self.browsers[user_id] = [b for b in self.browsers.get(user_id, []) if b["endpoint"] != endpoint]
        self._save()

    def has(self, user_id: str, endpoint: str) -> bool:
        return any(b["endpoint"] == endpoint for b in self.browsers.get(user_id, []))

    async def send(self, user_id: str, payload: dict[str, Any]) -> int:
        """Push to every browser of this user; browsers the push service no longer knows are forgotten. How many
        it reached."""
        reached = 0
        for browser in list(self.browsers.get(user_id, [])):
            status = await self.hass.async_add_executor_job(self._push, browser, payload)
            if status in (404, 410):
                self.unregister(user_id, browser["endpoint"])
            elif status is not None and status < 300:
                reached += 1
        return reached

    def _push(self, browser: dict[str, Any], payload: dict[str, Any]) -> int | None:
        from py_vapid import Vapid  # noqa: PLC0415 - heavy, only when pushing
        from pywebpush import WebPushException, webpush  # noqa: PLC0415

        try:
            resp = webpush(
                subscription_info={"endpoint": browser["endpoint"], "keys": browser["keys"]},
                data=json.dumps(payload),
                vapid_private_key=Vapid.from_pem(self.private_pem.encode()),
                vapid_claims={"sub": CONTACT},
                ttl=TTL_S,
                timeout=10,
            )
            return resp.status_code
        except WebPushException as err:
            status = err.response.status_code if err.response is not None else None
            _LOGGER.debug("Web Push to %s failed (%s): %s", browser.get("label"), status, err)
            return status
        except Exception:  # noqa: BLE001 - one browser must not stop the others
            _LOGGER.warning("Web Push to %s failed", browser.get("label"), exc_info=True)
            return None


def _new_keys() -> tuple[str, str]:
    """A new VAPID key pair: the private key (PEM) and the public key as browsers want it (base64url, raw point)"""
    from cryptography.hazmat.primitives import serialization  # noqa: PLC0415
    from py_vapid import Vapid  # noqa: PLC0415

    vapid = Vapid()
    vapid.generate_keys()
    pem = vapid.private_pem().decode()
    raw = vapid.public_key.public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)
    return pem, base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


async def async_setup(hass: HomeAssistant) -> WebPush:
    """Load (or make) the key pair and the browsers, once; add the websocket commands"""
    if (push := hass.data.get(DATA_PUSH)) is None:
        store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY, private=True)
        data = await store.async_load() or {}
        if not data.get("private_pem"):
            pem, public = await hass.async_add_executor_job(_new_keys)
            data = {"private_pem": pem, "public_key": public, "browsers": {}}
            await store.async_save(data)
        push = WebPush(hass, store, data)
        hass.data[DATA_PUSH] = push
    if not hass.data.get(DATA_COMMANDS):
        hass.data[DATA_COMMANDS] = True
        for command in (ws_key, ws_register, ws_unregister):
            websocket_api.async_register_command(hass, command)
    return push


def get(hass: HomeAssistant) -> WebPush | None:
    return hass.data.get(DATA_PUSH)


@websocket_api.websocket_command(
    {vol.Required("type"): "kattio/push/key", vol.Optional("endpoint"): vol.Any(str, None)}
)
@callback
def ws_key(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """The public key to subscribe with; and whether this browser (its endpoint) is registered for this user"""
    if (push := get(hass)) is None:
        connection.send_error(msg["id"], "not_loaded", "Kattio is not set up")
        return
    endpoint = msg.get("endpoint")
    connection.send_result(
        msg["id"], {"public_key": push.public_key, "registered": bool(endpoint) and push.has(connection.user.id, endpoint)}
    )


SUBSCRIPTION = vol.Schema(
    {
        vol.Required("endpoint"): vol.All(str, vol.Match(r"^https://"), vol.Length(max=2000)),
        vol.Required("keys"): {vol.Required("p256dh"): str, vol.Required("auth"): str},
    },
    extra=vol.REMOVE_EXTRA,
)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "kattio/push/register",
        vol.Required("subscription"): SUBSCRIPTION,
        vol.Optional("label", default=""): str,
    }
)
@callback
def ws_register(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """This browser gets this user's Kattio notifications"""
    if (push := get(hass)) is None:
        connection.send_error(msg["id"], "not_loaded", "Kattio is not set up")
        return
    push.register(connection.user.id, dict(msg["subscription"]), msg["label"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command({vol.Required("type"): "kattio/push/unregister", vol.Required("endpoint"): str})
@callback
def ws_unregister(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    if (push := get(hass)) is None:
        connection.send_error(msg["id"], "not_loaded", "Kattio is not set up")
        return
    push.unregister(connection.user.id, msg["endpoint"])
    connection.send_result(msg["id"])
