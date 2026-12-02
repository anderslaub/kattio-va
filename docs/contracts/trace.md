# Contract: conversation trace

One record per turn: everything each part decided, with the numbers behind it. It joins records across parts.
It is the basis for tuning ([tuning.md](tuning.md)) and for finding out why a conversation went wrong, without
reading four logs.

## Ids that join records
| Id | Made by | Meaning |
|---|---|---|
| `thread` | voice layer (Pi Agent today) | one conversation as the person experiences it. It spans re-wakes, notices and HA's chat-log expiry (roadmap 1.3). |
| `conversation_id` | Home Assistant | HA's conversation id for the request (can change within a thread) |
| `satellite` | Home Assistant | the voice device's entity id (`assist_satellite.…`), or `page:<user>` / `car:<user>` |
| `box_session` | box | the turn stream's u32 session, hex (wake word → end of conversation) |
| `turn` | box / page | the listening turn's number within `box_session` (1, 2, …) |
| `session` | backend (bridge) | the agent session (`conversation:<id>` key and pi session id) |
| `job` | backend | a background job (hamster) or task id |

`box_session` and `turn` travel with the audio (KTS2), so the turn service has them. The box reports them to HA with
each pipeline run (the `trace` event below). The bridge gets `thread` and `satellite` in the turn request.

## How records are made
- **Each part writes its own events** as JSON lines, keeps the last 2000 in memory, and appends them to a daily file
  (`trace/YYYY-MM-DD.jsonl`, kept `trace.keep_d` days). It serves them with `GET /trace?since=<seq>`:
  - wygate: turn service + STT;
  - bridge: `/v1/trace`.

  The box sends its events as Home Assistant events (`esphome.conversation_trace`).
- **The collector** in the Kattio integration pulls and receives them. It merges them into one record per turn
  (joined on `satellite` + `box_session` + `turn`, then `conversation_id`/`thread`), and writes
  `<config>/kattio/traces/YYYY-MM-DD.jsonl`. It also serves them to the panel (`kattio/trace/list`, `…/get`) and to
  replay tools.
- **Text** (transcripts, answers) is included only when `trace.text: true`, which is the default. Traces hold
  personal data: they stay local and are deleted after `trace.keep_d` days (default 14).
- Times are epoch milliseconds (`t`). Durations are ms, relative to the turn's `t0` (when listening began).

## Event types (every event has `t`, `type`, `seq`, `tuning` = hash, and the ids it knows; Home Assistant components add `source`)
| type | by | fields |
|---|---|---|
| `box.wake` | box | `phrase`, `won` (arbiter), `score` |
| `box.listen` | box | `turn`, `replay_ms` |
| `box.end_of_turn` | box | `source`: `turn_service` / `ha_vad` / `guard`, `reason` |
| `box.continuation` | box | `after_ms` (since the end of turn) |
| `box.speak` | box | `state`: `start` / `end` / `ducked` / `unducked` / `stopped`, `why` |
| `box.after_answer` | box | `decision`: `listen` / `end` / `wait_working` / `listen_quietly`, `by` (`assistant` / `box`) when it listens |
| `turn.decision` | turn service | `partials` [{ms, text}], `judge` [{ms, p}], `smart_turn` [{ms, p}], `speaker`, `similarity` [{ms, sim}], `end`: {reason, ms, p_text, p_audio} |
| `turn.continuation` | turn service | `gap_ms`, `text` |
| `turn.interrupt` | turn service | `who`, `text`, `p`, `echo_sim`, `heard_part`, `decided` (true/false and why) |
| `turn.elsewhere` | turn service | `person`, `other_satellite`, `why` |
| `stt.result` | speech service | `text`, `parts` [{voice, name, score, start, end}], `ms` (STT time), `conversation_speaker_hint` |
| `agent.turn` | backend | `session`, `from` (the client's address), `new_session`, `notes` (which notes went in front: context, time, waiting, unknown-voice, voice-check, interruption, cut-off), `screen` {stage, p, verdict}, `end_p`, `decision_queries` [{question, readings, p}], `timing` (first token, first text, done), `tools` [{name, ms}], `detached`, `empty_retry`, `aborted` {why, heard_chars} |
| `agent.job` | backend | `job`, `job_type`, `model`, `queued_ms`, `run_ms`, `status`, `reported` |
| `voice.thread` | voice layer | `thread`, `new`, `why` (`new` / `conversation` / `notice` / `person` / `rewake` / `check` / `other_person`), `session`, `person` (the voice label or the Home Assistant user's first name; `?` for an unknown voice), `voice_check` (whose voice to check, when a new wake word continued a conversation on trial) |
| `voice.continuation` | voice layer | `after_ms`: the next request is marked a continuation |
| `voice.control` | voice layer | `command`, `action` (the box action called), `sent` |
| `voice.after_answer` | voice layer | `continue_conversation`, `why`, `control` |
| `notice` | voice layer | `kind`, `route` (page / box / phone / none), `thread`, `listen` (bool) |

## The merged record (one per turn)
```json
{"thread": "t-…", "conversation_id": "01M8…", "satellite": "assist_satellite.kattio_box_2",
 "box_session": "9f3a21c0", "turn": 3, "t0": 1764670000000, "tuning": "a1b2c3",
 "heard": "[Anders] turn on the living room lights", "events": [ … the events above, in time order … ],
 "summary": {"end_source": "turn_service", "end_ms": 2140, "first_audio_ms": 3020, "session_new": false,
             "speaker": "Anders", "outcome": "answered"}}
```
A notice makes a record of its own, with `summary.notice` = `{kind, route, listen}` and no outcome when nobody
answered. `summary.outcome` is one of: `answered`, `detached`, `noise`, `ended`, `interrupted`, `continued`, `error`, `empty`.
