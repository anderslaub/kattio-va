"""Kattio: the Kattio voice assistant's page in Home Assistant, each user's conversation history, turn detection
for conversations spoken on the page, and getting what Kattio says by itself to the right person (delivery.py)."""

from __future__ import annotations

import logging

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import Event, HomeAssistant, callback

from . import delivery, history, live, panel, prompts, voice, webpush
from .const import CONF_TURN_SERVER, CONF_USERS, DEFAULT_OPTIONS

_LOGGER = logging.getLogger(__name__)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Add the panel, the conversation history and the delivery of notices"""
    await history.async_setup(hass, list(entry.options.get(CONF_USERS) or []))
    history.set_loaded(hass, True)
    await live.async_setup(hass)
    await webpush.async_setup(hass)
    await voice.async_setup(hass, entry.options.get(CONF_TURN_SERVER))
    await panel.async_register(hass, dict(entry.options))
    prompts.async_setup(hass)
    options = {**DEFAULT_OPTIONS, **entry.options}

    @callback
    def on_notice(event: Event) -> None:
        hass.async_create_task(delivery.async_handle(hass, options, event))

    entry.async_on_unload(hass.bus.async_listen(delivery.EVENT_NOTICE, on_notice))
    for pi in hass.config_entries.async_entries("pi_agent"):
        if pi.options.get("announce", True):
            _LOGGER.warning(
                "Pi Agent (%s) announces results itself: turn off its 'Announce what the assistant says by itself' "
                "option, or results are delivered twice",
                pi.title,
            )
    entry.async_on_unload(entry.add_update_listener(_async_options_changed))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Remove the panel (the history stays saved)"""
    panel.async_unregister(hass)
    history.set_loaded(hass, False)
    return True


async def _async_options_changed(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)
