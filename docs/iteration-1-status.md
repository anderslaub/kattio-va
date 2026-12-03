# Iteration 1: status (2026-12-03)

Where iteration 1 of [platform-roadmap.md](platform-roadmap.md) stands, for picking up iteration 2 with a clear
context. The plan, issue list and interfaces (I1–I8) are in the roadmap; the contracts are
[contracts/tuning.md](contracts/tuning.md) and [contracts/trace.md](contracts/trace.md).

## Read first (state after the real-voice tests, 2026-12-03)

Next step: review [conversation-engine-plan.md](conversation-engine-plan.md) with the stronger model and recommend
the path before any code.

- **Open bug:** box 1 stays "listening" after every answer; the HA API connection drops as the next run starts.
  Box 1 has **not** been rolled back (offered: commit `6f5921d`).
- SYSTEM.md on minifoo is back to the user's pre-merge text (merged copy: `SYSTEM.md.merged-2026-12-03`).
- The short-term memory note was corrected by hand (`.bak-2026-12-03`).
- Kattio 0.3.1 (a notice waits while the box is busy) is pushed; the user updates it in HA.
- Hamster skill: questions about hamsters are answered from the type list (pushed, deployed).
- Worse recognition: cause untested (see the plan, section 3).

## Deployed

| Part | Version | Where |
|---|---|---|
| wygate (turn + speech service) | v49-2899ec6 | Orin, `orin.lpc.one:8088` (HTTP), KTS2/KTE2 UDP 10330 |
| pi bridge + hamsters | bridge 0.11.1 | minifoo, docker, host port 32221 → 8787 (`~/Projects/ha-pi-agent/docker`) |
| Pi Agent HA integration | 0.10.1 (pushed; the user updates it in HA) | Home Assistant |
| Kattio HA integration | 0.3.0 + announce-warning fix | Home Assistant |
| Box 1 firmware | iteration 1 (flashed OTA 2026-12-03) | 10.100.66.20, full duplex, external PCM5102A speaker |
| Box 2 | not flashed | off: moving to another room, getting an external speaker |

Repos: kattio-va (firmware, Kattio integration, panel, Android app, docs), ha-pi-agent (bridge, hamsters, Pi Agent
integration, docker), wygate (GitHub push from the dev PC fails: push to the `orin` remote, see the memory note
minifoo-deploy-permission). All committed and pushed.

Network (moving minifoo to another VLAN put it behind the firewall): Orin ↔ minifoo, HA → minifoo:32221, minifoo →
Caddy (`https://ha.lpc.one`, HA_URL) and minifoo → HA host 10.100.150.100 (all; the HA MCP server is
`:9584/private_…`) are open. The box's UDP 18512 broadcast (wake word arbitration) is blocked by the firewall and
harmless.

## Built in iteration 1 (WP1–WP6 + integration)

- Central tuning (91 keys) owned by the Kattio integration, pushed to box (`set_tuning`), wygate and bridge (I1/I2).
- One trace: box `esphome.conversation_trace`, HA bus `conversation_trace`, wygate `GET /trace`, bridge
  `GET /v1/trace`; files under `/opt/voice/state/trace` (Orin) and `pi-home/agent/va-bridge-trace` (minifoo).
- Threads (I4) in Pi Agent `threads.py`: session key `thread:<id>`; continues by conversation, notice
  (`notice_reply_s` 300), person on any device (voice label or HA user, `rewake_continue_s` 120), device rewake;
  an unknown voice on rewake continues on trial with `voice_check` (the agent asks "is that still you?"; the next
  answer's voice decides); a recognised other person gets their own thread.
- Bridge: one session queue, cut-off notes, empty-answer retry, `[Waiting for]` scope, memory note, `/v1/decide`
  (decision model, `weigh_readings` tool), continuation (I6), stop-meaning control verdicts (I7), notices with
  `expects_answer`.
- Firmware: multi-turn always on, phrase lists gone, duck on "Stop", `conversation_control` action, continuation
  event 18, `set_tuning`, trace events.
- wygate: Smart Turn + decision-model judge, continuation event, speaker hint shared with the STT labeller.
- Hamsters: report ack (I8), filled placeholders, type index, lost-job age.

## Fixed after deploy (2026-12-02/03)

- wygate: no words recognised → the voice alone never ends the turn (waits `max_pause_s`).
- wygate: an empty STT final takes the turn service's live transcript of that turn (a clear sentence came out
  empty; the cause given then, echo cancellation on the pipeline audio only, is **disproven**: both paths read
  `box_mic`; cause unknown; trace `stt.result` `source: "turn"`). Re-transcription only
  without a turn service.
- Bridge security: the agent once called its own bridge with curl and the env token (the "default" session, a
  second hamster). Now: token removed from the env the agent's shell inherits; `PI_BRIDGE_REFUSE_LOCAL` (on in
  docker) refuses requests from its own machine; a turn without conversation/thread/session is refused (400); the
  caller's address is logged and traced (`from`). Gap: the shell runs as the bridge's user, so a determined agent
  could still find the token and come in through the host port.
- Kattio keeps `bash`, but its description (bridge `guards.ts` `SHELL_DESCRIPTION`) says: only when asked, else
  ask first, for every task; never for the house, tokens or its own bridge (user decision).
- The `home` hamster (replaces the never-working lights types; the bred `living_room_lights` is in
  `docker/hamsters/retired/`): `home_index` (areas with lights, switches, sensors from
  `pi-home/agent/hamster-cache/home-index.json`, rebuilt after 24 h, `HOME_INDEX_MAX_AGE_H`, or on refresh),
  `home_control` (one ha_call_service via MCP, names unreachable entities), `home_read`. It infers area names
  ("office" → "Ellie Office"). The HA MCP server's skill guide is deliberately not loaded (automations only).
- SYSTEM.md on minifoo merged with the new guidance (backup `SYSTEM.md.bak-2026-12-02`); after editing it, restart
  the container (single-file bind mount keeps the old inode after `sed -i`).

## Open (carry into iteration 2 or finish first)

- Real-voice tests of the new box 1 firmware against the exit criteria (roadmap §4.5): duck within 200 ms, no lost
  last sentence over a day, re-wake/notice context, no "who is that?" to a known speaker, one result per job.
- `home` hamster end to end: under 5 s for a light (models `inkling-2-small`, then `gpt-oss:20b`); not yet run by
  Kattio itself.
- Light in one turn with first audio < 3 s: not met (23:16 test: 31 s total, first text 18 s). Main agent model is
  llama.cpp `HauHauQwen3635A3` on minifoo (see memory minifoo-llm-latency).
- WP2 acceptance replay (`sim_sat.py`) never run.
- Danish speech: the STT garbles Danish (English-tuned); undecided whether Danish should work.
- Speaker hint said "unknown voice" in early turns of a conversation; check after more use.
- Box 2: flash when it is in its new room with its external speaker (`audio/full-duplex-external.yaml`).
- Box firmware: when STT returns nothing in an open conversation, keep listening instead of going idle (now
  mostly covered by the wygate fallback; verify).

## Iteration 2 (roadmap §5) in short

Neutral contracts: `conversation_control` replaces `pi_agent_*` everywhere, no backend names in the box or the
Kattio integration; plus "Duck, then decide" (ESPHome can't keep an answer playing when a new run starts).

## New device (user, 2026-12-03; undecided)

A purpose-built Kattio device instead of the ESP32-S3-BOX-3: round display with 3D-printed cat ears, one INMP441 in
each ear (5–6 cm apart, one I2S bus, stereo), DAC on its own I2S bus. If voice only: PCM5102A with a 3 W amp (as box
1's external speaker); a music/radio player would be its own device with the PCM5122 and the 15/30 W amps. Boards:
N16R8 (older revision with known bugs) or XIAO ESP32S3 Sense (8 MB PSRAM, few pins). Two-mic processing needs
Espressif's AFE (ESP-SR); ESPHome uses one channel today.
