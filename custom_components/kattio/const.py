"""Constants for the Kattio integration (the Kattio panel in Home Assistant)."""

from typing import Final

DOMAIN: Final = "kattio"

CONF_TITLE: Final = "title"
CONF_ICON: Final = "icon"
CONF_PIPELINE: Final = "pipeline"
CONF_USERS: Final = "users"
CONF_TURN_SERVER: Final = "turn_server"
CONF_OWNER: Final = "owner"
# the turn and speech service's HTTP API (tuning, trace) and the agent service's (tuning, trace), by service type
CONF_TURN_SERVICE_URL: Final = "turn_service_url"
CONF_TURN_SERVICE_TOKEN: Final = "turn_service_token"
CONF_AGENT_SERVICE_URL: Final = "agent_service_url"
CONF_AGENT_SERVICE_TOKEN: Final = "agent_service_token"

DEFAULT_OPTIONS: Final = {
    CONF_TITLE: "Kattio",
    CONF_ICON: "mdi:cat",
    # empty: the preferred Assist pipeline
    CONF_PIPELINE: "",
    # who may use the panel (Home Assistant user ids); empty: everyone
    CONF_USERS: [],
    # a turn detection service ("host" or "host:port", UDP); empty: Home Assistant's own end-of-speech detection
    CONF_TURN_SERVER: "",
    # the person (person.*) who gets what has no clear receiver: heartbeats, wake-ups nobody can be tied to
    CONF_OWNER: "",
    # the turn and speech service's HTTP API ("http://host:port"); empty: tuning and trace are not exchanged with it
    CONF_TURN_SERVICE_URL: "",
    CONF_TURN_SERVICE_TOKEN: "",
    # the conversation agent service's HTTP API (its /v1/tuning and /v1/trace); empty: not exchanged
    CONF_AGENT_SERVICE_URL: "",
    CONF_AGENT_SERVICE_TOKEN: "",
}

# Messages kept per conversation: the same cap for the history, the page and the apps
MAX_MESSAGES: Final = 200

# The turn detection service's port when none is given
DEFAULT_TURN_PORT: Final = 10330

# Where the panel lives in the frontend (/kattio) and where its files are served from
PANEL_URL_PATH: Final = "kattio"
STATIC_URL: Final = "/kattio_static"
PANEL_ELEMENT: Final = "kattio-panel"
PANEL_MODULE: Final = "kattio-panel.js"
