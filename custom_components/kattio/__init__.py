"""Kattio: the Kattio voice assistant's page in Home Assistant, each user's conversation history, turn detection
for conversations spoken on the page, getting what Kattio says by itself to the right person (delivery.py), the
conversation tuning (tuning.py, pushed by push.py) and the conversation trace (trace.py)."""

from __future__ import annotations

from datetime import timedelta
import logging
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import Event, HomeAssistant, ServiceCall, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers.event import async_track_time_interval

from . import delivery, history, live, panel, prompts, push, trace, tuning, voice, webpush
from .const import (
    CONF_AGENT_SERVICE_TOKEN,
    CONF_AGENT_SERVICE_URL,
    CONF_TURN_SERVER,
    CONF_TURN_SERVICE_TOKEN,
    CONF_TURN_SERVICE_URL,
    CONF_USERS,
    DEFAULT_OPTIONS,
    DOMAIN,
)

_LOGGER = logging.getLogger(__name__)

SERVICE_RELOAD_TUNING = "reload_tuning"
# the tuning file is looked at this often (a hand edit is put in effect without a restart)
TUNING_CHECK_S = 30


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Add the panel, the conversation history, the delivery of notices, the tuning and the trace"""
    options = {**DEFAULT_OPTIONS, **entry.options}
    await history.async_setup(hass, list(entry.options.get(CONF_USERS) or []))
    history.set_loaded(hass, True)
    await live.async_setup(hass)
    await webpush.async_setup(hass)
    await voice.async_setup(hass, entry.options.get(CONF_TURN_SERVER))
    await tuning.async_load(hass, force=True)
    await panel.async_register(hass, dict(entry.options))
    prompts.async_setup(hass)

    @callback
    def on_notice(event: Event) -> None:
        hass.async_create_task(delivery.async_handle(hass, options, event))

    entry.async_on_unload(hass.bus.async_listen(delivery.EVENT_NOTICE, on_notice))

    # the tuning: to the boxes and the services, and to the page with the panel's config
    services = (
        options.get(CONF_TURN_SERVICE_URL),
        options.get(CONF_TURN_SERVICE_TOKEN),
        options.get(CONF_AGENT_SERVICE_URL),
        options.get(CONF_AGENT_SERVICE_TOKEN),
    )
    distributor = push.Distributor(hass, push.http_targets(*services))
    distributor.start()
    entry.async_on_unload(distributor.stop)
    entry.async_on_unload(
        tuning.add_listener(hass, lambda _payload: hass.async_create_task(panel.async_refresh(hass)))
    )
    async def check_tuning(_now: Any) -> None:
        await tuning.async_load(hass)

    entry.async_on_unload(async_track_time_interval(hass, check_tuning, timedelta(seconds=TUNING_CHECK_S)))

    async def reload_tuning(_call: ServiceCall) -> None:
        await tuning.async_load(hass, force=True)
        if errors := tuning.state(hass).errors:
            raise ServiceValidationError(f"{tuning.FILE_NAME} is not used: {'; '.join(errors)}")

    hass.services.async_register(DOMAIN, SERVICE_RELOAD_TUNING, reload_tuning)

    # the trace
    collector = await trace.async_setup(hass, trace.sources(*services))
    hass.data.setdefault(DOMAIN, {})["collector"] = collector

    for pi in hass.config_entries.async_entries("pi_agent"):
        # Pi Agent 0.10+: "auto" (and the old true) means off while Kattio delivers; only "on" announces twice
        if pi.options.get("announce") == "on":
            _LOGGER.warning(
                "Pi Agent (%s) announces results itself: set its 'Announce what the assistant says by itself' "
                "option to auto or off, or results are delivered twice",
                pi.title,
            )
    entry.async_on_unload(entry.add_update_listener(_async_options_changed))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Remove the panel, the actions and the open pages; write what the trace still holds (the history and the
    tuning file stay)"""
    panel.async_unregister(hass)
    history.set_loaded(hass, False)
    await live.async_unload(hass)
    for service in (prompts.SERVICE_RUN_PROMPT, SERVICE_RELOAD_TUNING):
        hass.services.async_remove(DOMAIN, service)
    store: dict[str, Any] = hass.data.get(DOMAIN) or {}
    if (collector := store.pop("collector", None)) is not None:
        await collector.stop()
    hass.data.pop(trace.DATA_TRACE, None)
    return True


async def _async_options_changed(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)
