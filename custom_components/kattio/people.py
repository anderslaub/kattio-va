"""The people Kattio talks to: Home Assistant persons, with their user (the page, the apps) and their phones (the
Companion app's device trackers, whose notify actions reach the phone)."""

from __future__ import annotations

from dataclasses import dataclass, field

from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.util import slugify


@dataclass
class Phone:
    """A phone with the Companion app: its notify action (notify.<service>), whether it is an iPhone, and which
    phone it is (manufacturer and model, as the Kattio app reports its own: see device_key)"""

    service: str
    ios: bool
    key: str = ""


def device_key(manufacturer: str | None, model: str | None) -> str:
    """One phone model, the same however it is written ("Google", "Pixel 9 Pro" -> "google|pixel 9 pro")"""
    m = " ".join(str(manufacturer or "").split()).casefold()
    n = " ".join(str(model or "").split()).casefold()
    return f"{m}|{n}" if m or n else ""


@dataclass
class Person:
    entity_id: str
    name: str
    user_id: str | None = None
    trackers: list[str] = field(default_factory=list)

    @property
    def first_name(self) -> str:
        return self.name.split()[0] if self.name.split() else self.name


def persons(hass: HomeAssistant) -> list[Person]:
    found = []
    for state in hass.states.async_all("person"):
        name = str(state.attributes.get("friendly_name") or state.object_id.replace("_", " "))
        found.append(
            Person(
                entity_id=state.entity_id,
                name=name,
                user_id=state.attributes.get("user_id"),
                trackers=list(state.attributes.get("device_trackers") or []),
            )
        )
    return found


def get_person(hass: HomeAssistant, entity_id: str | None) -> Person | None:
    if not entity_id:
        return None
    return next((p for p in persons(hass) if p.entity_id == entity_id), None)


def person_for_user(hass: HomeAssistant, user_id: str | None) -> Person | None:
    if not user_id:
        return None
    return next((p for p in persons(hass) if p.user_id == user_id), None)


def find_person(hass: HomeAssistant, name: str | None) -> Person | None:
    """A person by name as people say it: full name, first name, or the entity's name ("person.jonas"). Only an
    unambiguous first name counts."""
    if not name or not (wanted := " ".join(name.split()).casefold()):
        return None
    everyone = persons(hass)
    for p in everyone:
        if p.name.casefold() == wanted or p.entity_id.casefold() in (wanted, f"person.{slugify(wanted)}"):
            return p
    by_first = [p for p in everyone if p.first_name.casefold() == wanted.split()[0]]
    return by_first[0] if len(by_first) == 1 else None


def phones(hass: HomeAssistant, person: Person) -> list[Phone]:
    """The person's phones with the Companion app: each device tracker of theirs from the mobile_app integration
    whose notify action exists"""
    ents = er.async_get(hass)
    devs = dr.async_get(hass)
    found: list[Phone] = []
    for tracker in person.trackers:
        entry = ents.async_get(tracker)
        if entry is None or entry.platform != "mobile_app" or not entry.device_id:
            continue
        device = devs.async_get(entry.device_id)
        if device is None:
            continue
        service = f"mobile_app_{slugify(device.name or '')}"
        if not hass.services.has_service("notify", service):
            continue
        os_name = ""
        if entry.config_entry_id and (config := hass.config_entries.async_get_entry(entry.config_entry_id)):
            os_name = str(config.data.get("os_name") or "")
        ios = os_name.casefold() in ("ios", "ipados") or (device.manufacturer or "").casefold() == "apple"
        if all(p.service != service for p in found):
            found.append(Phone(service=service, ios=ios, key=device_key(device.manufacturer, device.model)))
    return found
