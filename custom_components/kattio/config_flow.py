"""Config flow for Kattio: one entry; what the panel uses is set in its options, and the conversation tuning
(conversation-tuning.yaml) can be edited there too."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.selector import (
    AssistPipelineSelector,
    EntitySelector,
    EntitySelectorConfig,
    IconSelector,
    SelectOptionDict,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
    TextSelector,
    TextSelectorConfig,
    TextSelectorType,
)

from . import tuning as tuning_mod

from .const import (
    CONF_AGENT_SERVICE_TOKEN,
    CONF_AGENT_SERVICE_URL,
    CONF_ICON,
    CONF_OWNER,
    CONF_PIPELINE,
    CONF_TITLE,
    CONF_TURN_SERVER,
    CONF_TURN_SERVICE_TOKEN,
    CONF_TURN_SERVICE_URL,
    CONF_USERS,
    DEFAULT_OPTIONS,
    DOMAIN,
)


async def _schema(hass: HomeAssistant, chosen: list[str]) -> vol.Schema:
    """The options; the people to choose from are Home Assistant's users (admins or not)"""
    users = [u for u in await hass.auth.async_get_users() if not u.system_generated and u.is_active]
    choices = [SelectOptionDict(value=u.id, label=u.name or u.id) for u in sorted(users, key=lambda u: u.name or "")]
    # someone chosen earlier and since removed stays listed, so saving does not fail
    known = {c["value"] for c in choices}
    choices += [SelectOptionDict(value=i, label=i) for i in chosen if i not in known]
    return vol.Schema(
        {
            vol.Required(CONF_TITLE): TextSelector(),
            vol.Required(CONF_ICON): IconSelector(),
            vol.Optional(CONF_PIPELINE): AssistPipelineSelector(),
            vol.Optional(CONF_USERS): SelectSelector(
                SelectSelectorConfig(options=choices, multiple=True, mode=SelectSelectorMode.DROPDOWN)
            ),
            vol.Optional(CONF_TURN_SERVER): TextSelector(),
            vol.Optional(CONF_OWNER): EntitySelector(EntitySelectorConfig(domain="person")),
            vol.Optional(CONF_TURN_SERVICE_URL): TextSelector(TextSelectorConfig(type=TextSelectorType.URL)),
            vol.Optional(CONF_TURN_SERVICE_TOKEN): TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD)),
            vol.Optional(CONF_AGENT_SERVICE_URL): TextSelector(TextSelectorConfig(type=TextSelectorType.URL)),
            vol.Optional(CONF_AGENT_SERVICE_TOKEN): TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD)),
        }
    )

TUNING_FIELD = "tuning"


def _clean(user_input: dict[str, Any]) -> dict[str, Any]:
    return {**DEFAULT_OPTIONS, **{k: v for k, v in user_input.items() if v is not None}}


class KattioConfigFlow(ConfigFlow, domain=DOMAIN):
    """Add the Kattio panel."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")
        if user_input is not None:
            options = _clean(user_input)
            return self.async_create_entry(title=options[CONF_TITLE], data={}, options=options)
        return self.async_show_form(
            step_id="user",
            data_schema=self.add_suggested_values_to_schema(await _schema(self.hass, []), DEFAULT_OPTIONS),
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return KattioOptionsFlow()


class KattioOptionsFlow(OptionsFlow):
    """Change what the panel uses, or the conversation tuning."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return self.async_show_menu(step_id="init", menu_options=["settings", "tuning"])

    async def async_step_settings(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            # a field cleared in the form is left out: back to its default
            return self.async_create_entry(data=_clean(user_input))
        current = {**DEFAULT_OPTIONS, **self.config_entry.options}
        return self.async_show_form(
            step_id="settings",
            data_schema=self.add_suggested_values_to_schema(
                await _schema(self.hass, list(current[CONF_USERS] or [])), current
            ),
        )

    async def async_step_tuning(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """conversation-tuning.yaml as text: checked against the contract's keys before it is saved"""
        state = tuning_mod.state(self.hass)
        errors: dict[str, str] = {}
        problems = ""
        if user_input is not None:
            text = str(user_input.get(TUNING_FIELD) or "")
            checked = await tuning_mod.async_save_text(self.hass, text)
            if not checked.errors:
                # the options stay as they are (the panel is not reloaded for this)
                return self.async_create_entry(data=dict(self.config_entry.options))
            errors["base"] = "invalid_tuning"
            problems = "\n".join(f"- {e}" for e in checked.errors)
        else:
            text = await self.hass.async_add_executor_job(tuning_mod.read_text, state.path)
            if state.errors:
                problems = "\n".join(f"- {e}" for e in state.errors)
        notes = "\n".join(f"- {w}" for w in state.warnings) if not errors else ""
        payload = tuning_mod.current(self.hass)
        return self.async_show_form(
            step_id="tuning",
            data_schema=vol.Schema(
                {vol.Required(TUNING_FIELD, default=text): TextSelector(TextSelectorConfig(multiline=True))}
            ),
            errors=errors,
            description_placeholders={
                "file": tuning_mod.FILE_NAME,
                "hash": str(payload.get("hash")),
                "problems": problems or "none",
                "notes": notes or "none",
            },
        )
