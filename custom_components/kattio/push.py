"""Distribution of the conversation tuning (tuning.py) to the parts that apply it:

- voice boxes (ESPHome): their API action `set_tuning(key, value)`, once per key a box owns (tuning.BOX_KEYS, with
  the value in effect, so a key taken out of the file goes back to its default), then the key `hash`. On every
  change, when a box's action appears, and when a box comes back after being away (its entities become available);
- the turn and speech service: `POST <url>/turns/config` and `POST <url>/speakers/config`;
- the agent service: `POST <url>/v1/tuning`.

The HTTP services get the payload as it is (each takes its own keys). Their URLs (and tokens) are the integration's
options; an empty one is skipped quietly. Every SYNC_S each service is asked (GET on the same path) which tuning it
has; one with another hash (it was restarted with an old file, or could not be reached) gets it again.
"""

from __future__ import annotations

import asyncio
from datetime import timedelta
import logging
from typing import Any

import aiohttp

from homeassistant.const import EVENT_SERVICE_REGISTERED, EVENT_STATE_CHANGED, STATE_UNAVAILABLE
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_call_later, async_track_time_interval

from . import tuning as tuning_mod

_LOGGER = logging.getLogger(__name__)

ESPHOME = "esphome"
BOX_ACTION = "set_tuning"
SYNC_S = 60
HTTP_TIMEOUT_S = 10
# a box's entities come back one by one: one push a moment after the first
BOX_SETTLE_S = 3.0


def box_value(value: Any) -> str:
    """The action's value is text; the box parses it as a number"""
    if isinstance(value, bool):
        return "1" if value else "0"
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value)


class HttpTarget:
    """One service path that takes the payload"""

    def __init__(self, name: str, url: str, token: str | None) -> None:
        self.name = name
        self.url = url
        self.token = token or None
        self.pushed: str | None = None
        self.failing = False

    @property
    def headers(self) -> dict[str, str]:
        return {"Authorization": f"Bearer {self.token}"} if self.token else {}


def http_targets(turn_url: str | None, turn_token: str | None, agent_url: str | None, agent_token: str | None) -> list[HttpTarget]:
    out: list[HttpTarget] = []
    if turn_url := (turn_url or "").strip().rstrip("/"):
        out.append(HttpTarget("turn service", f"{turn_url}/turns/config", turn_token))
        out.append(HttpTarget("speech service", f"{turn_url}/speakers/config", turn_token))
    if agent_url := (agent_url or "").strip().rstrip("/"):
        out.append(HttpTarget("agent service", f"{agent_url}/v1/tuning", agent_token))
    return out


class Distributor:
    def __init__(self, hass: HomeAssistant, targets: list[HttpTarget]) -> None:
        self.hass = hass
        self.targets = targets
        self._unsubs: list[Any] = []
        self._box_timers: dict[str, Any] = {}
        self._lock = asyncio.Lock()

    # ------------------------------------------------------------------------------------------ boxes

    def box_actions(self) -> list[str]:
        return sorted(
            s for s in self.hass.services.async_services().get(ESPHOME, {}) if s.endswith(f"_{BOX_ACTION}")
        )

    async def push_box(self, action: str, payload: dict[str, Any] | None = None) -> bool:
        payload = payload or tuning_mod.current(self.hass)
        if not self.hass.services.has_service(ESPHOME, action):
            return False
        try:
            for key in tuning_mod.BOX_KEYS:
                await self.hass.services.async_call(
                    ESPHOME, action, {"key": key, "value": box_value(tuning_mod.value(payload, key))}, blocking=True
                )
            await self.hass.services.async_call(
                ESPHOME, action, {"key": "hash", "value": str(payload["hash"])}, blocking=True
            )
        except Exception as err:  # noqa: BLE001 - the box is away: it gets it when it comes back
            _LOGGER.debug("Tuning to %s.%s: %s", ESPHOME, action, err)
            return False
        _LOGGER.debug("Tuning %s to %s.%s", payload["hash"], ESPHOME, action)
        return True

    @callback
    def _box_later(self, action: str) -> None:
        if (cancel := self._box_timers.pop(action, None)) is not None:
            cancel()

        @callback
        def run(_now: Any) -> None:
            self._box_timers.pop(action, None)
            self.hass.async_create_task(self.push_box(action))

        self._box_timers[action] = async_call_later(self.hass, BOX_SETTLE_S, run)

    def _action_for_entity(self, entity_id: str) -> str | None:
        entry = er.async_get(self.hass).async_get(entity_id)
        if entry is None or entry.platform != ESPHOME or not entry.config_entry_id:
            return None
        config = self.hass.config_entries.async_get_entry(entry.config_entry_id)
        if config is None:
            return None
        name = config.data.get("device_name")
        if not name:
            info = getattr(getattr(config, "runtime_data", None), "device_info", None)
            name = getattr(info, "name", None)
        if not name:
            return None
        return f"{str(name).replace('-', '_')}_{BOX_ACTION}"

    @callback
    def _on_state(self, event: Event) -> None:
        old, new = event.data.get("old_state"), event.data.get("new_state")
        if old is None or new is None or old.state != STATE_UNAVAILABLE or new.state == STATE_UNAVAILABLE:
            return
        if (action := self._action_for_entity(event.data["entity_id"])) and self.hass.services.has_service(
            ESPHOME, action
        ):
            self._box_later(action)

    @callback
    def _on_service(self, event: Event) -> None:
        if event.data.get("domain") == ESPHOME and str(event.data.get("service", "")).endswith(f"_{BOX_ACTION}"):
            self._box_later(event.data["service"])

    # ------------------------------------------------------------------------------------------ services (HTTP)

    async def _post(self, target: HttpTarget, payload: dict[str, Any]) -> bool:
        session = async_get_clientsession(self.hass)
        try:
            async with session.post(
                target.url, json=payload, headers=target.headers, timeout=aiohttp.ClientTimeout(total=HTTP_TIMEOUT_S)
            ) as resp:
                ok = resp.status < 300
                body = await resp.json(content_type=None) if ok else None
        except (aiohttp.ClientError, asyncio.TimeoutError, ValueError) as err:
            if not target.failing:
                _LOGGER.warning("Tuning to the %s (%s): %s", target.name, target.url, err or type(err).__name__)
            target.failing = True
            return False
        if not ok or not isinstance(body, dict) or not body.get("ok"):
            if not target.failing:
                _LOGGER.warning("The %s did not take the tuning (%s): %s", target.name, target.url, body)
            target.failing = True
            return False
        target.failing = False
        target.pushed = payload["hash"]
        return True

    async def _in_effect(self, target: HttpTarget) -> str | None:
        session = async_get_clientsession(self.hass)
        try:
            async with session.get(
                target.url, headers=target.headers, timeout=aiohttp.ClientTimeout(total=HTTP_TIMEOUT_S)
            ) as resp:
                if resp.status >= 300:
                    return None
                body = await resp.json(content_type=None)
        except (aiohttp.ClientError, asyncio.TimeoutError, ValueError):
            return None
        return body.get("hash") if isinstance(body, dict) else None

    async def push_http(self, check: bool = False) -> None:
        """Send the payload to every service (check: only those that have another one)"""
        payload = tuning_mod.current(self.hass)
        async with self._lock:
            for target in self.targets:
                if check and target.pushed == payload["hash"] and await self._in_effect(target) == payload["hash"]:
                    continue
                await self._post(target, payload)

    # ------------------------------------------------------------------------------------------ all

    async def push_all(self, payload: dict[str, Any] | None = None) -> None:
        payload = payload or tuning_mod.current(self.hass)
        for action in self.box_actions():
            await self.push_box(action, payload)
        await self.push_http()

    @callback
    def start(self) -> None:
        self._unsubs.append(self.hass.bus.async_listen(EVENT_STATE_CHANGED, self._on_state))
        self._unsubs.append(self.hass.bus.async_listen(EVENT_SERVICE_REGISTERED, self._on_service))
        self._unsubs.append(tuning_mod.add_listener(self.hass, self._on_tuning))
        if self.targets:
            self._unsubs.append(
                async_track_time_interval(self.hass, self._sync_tick, timedelta(seconds=SYNC_S))
            )
        self.hass.async_create_task(self.push_all())

    async def _sync_tick(self, _now: Any) -> None:
        await self.push_http(check=True)

    @callback
    def _on_tuning(self, payload: dict[str, Any]) -> None:
        self.hass.async_create_task(self.push_all(payload))

    @callback
    def stop(self) -> None:
        for unsub in self._unsubs:
            unsub()
        self._unsubs.clear()
        for cancel in self._box_timers.values():
            cancel()
        self._box_timers.clear()
