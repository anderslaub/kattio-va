"""kattio.run_prompt: wake Kattio from an automation (a heartbeat, a dreaming summary, a hamster check, "the owner
is home"). The prompt runs in a new conversation through the Pi Agent integration (pi_agent.run_prompt); Kattio's
answer comes back as a notice and is delivered like any other (delivery.py): to the person it was run for, or to
the owner when Kattio started it itself. `data` passes values along (who came home, which sensor): each fills its
{name} placeholder in the prompt, the rest are listed under it."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv

from .const import DOMAIN
from .delivery import DATA_RUNS
from .people import get_person

SERVICE_RUN_PROMPT = "run_prompt"
SELF = "self"
# conversations of runs remembered (who they were for)
KEEP_RUNS = 200

SCHEMA = vol.Schema(
    {
        vol.Optional("prompt"): cv.string,
        vol.Optional("file"): cv.string,
        vol.Optional("only_if_idle", default=False): cv.boolean,
        vol.Optional("started_by", default=SELF): vol.Any(None, cv.string),
        vol.Optional("title"): cv.string,
        vol.Optional("data"): vol.Any(None, dict),
    }
)


def async_setup(hass: HomeAssistant) -> None:
    """Register kattio.run_prompt (once)"""
    if hass.services.has_service(DOMAIN, SERVICE_RUN_PROMPT):
        return

    async def run_prompt(call: ServiceCall) -> ServiceResponse:
        if not hass.services.has_service("pi_agent", "run_prompt"):
            raise ServiceValidationError("The Pi Agent integration (0.9 or later) is needed to run prompts")
        started_by = (call.data.get("started_by") or SELF).strip()
        person = None
        if started_by != SELF:
            person = get_person(hass, started_by)
            if person is None:
                raise ServiceValidationError(f"{started_by} is not a person in Home Assistant")
        request: dict[str, Any] = {"only_if_idle": call.data["only_if_idle"]}
        for key, to in (("prompt", "text"), ("file", "file"), ("title", "title")):
            if value := (call.data.get(key) or "").strip():
                request[to] = value
        if person:
            request["person"] = person.name
        if data := call.data.get("data"):
            request["data"] = {str(k): v for k, v in data.items()}
        result = await hass.services.async_call(
            "pi_agent", "run_prompt", request, blocking=True, return_response=True
        )
        result = dict(result or {})
        if person and (cid := result.get("conversation_id")):
            runs: dict[str, str] = hass.data.setdefault(DATA_RUNS, {})
            runs[cid] = person.entity_id
            for old in list(runs)[:-KEEP_RUNS]:
                runs.pop(old, None)
        return {
            "started": bool(result.get("started")),
            "reason": result.get("reason"),
            "conversation_id": result.get("conversation_id"),
        }

    hass.services.async_register(
        DOMAIN, SERVICE_RUN_PROMPT, run_prompt, schema=SCHEMA, supports_response=SupportsResponse.OPTIONAL
    )
