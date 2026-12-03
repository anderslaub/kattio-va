# Platform roadmap: from today's Kattio to a natural, generic voice assistant

Written 2026-12-02, after the review in [conversation-flow.md](conversation-flow.md). That document describes how
conversations work today and lists the issues found (#1–#33). This one says where the platform should go and how to
get there in steps. **Iteration 1 fixes every issue found**, puts every tuning value in one place and traces
conversations end to end.

## 1. Goals
1. **Speaking to Kattio feels like speaking to a real person.** This comes first. It means:
   - **quick:** Kattio answers as soon as the turn has certainly ended, and never earlier;
   - **nothing is lost:** a last sentence, a reply to Kattio's own question, an interruption;
   - **the context of the conversation is kept**, across turns, re-wakes and Kattio's own announcements;
   - **whole sentences are understood by their meaning.**
2. **Intent decides, never single words.** One decision model (Jev today) reads what was meant and decides whether it
   ends the turn, interrupts, or ends the conversation.
   - "Stop" can mean "stop the TV", "stop talking and listen", or "end this conversation".
   - When Kattio is unsure what someone meant, it can ask the decision model in real time how probable each reading
     is.
3. **Multi-turn is always on.** A conversation ends when the person wants it to, says nothing, or taps.
4. **Kattio gets things done faster than the person could alone.** Switching a light takes one turn and a few
   seconds.
5. **Hamsters (subagents) are fast single-purpose runners.** They take a task off the chat and do it quickly. Only
   their result enters the chat model's context.
6. **The parts are independent and replaceable:**
   - wygate is interchangeable with any Wyoming STT/TTS;
   - the turn service is optional;
   - the pi bridge connects pi to Home Assistant's voice assistant and knows nothing about Kattio;
   - pi itself can be replaced by another conversation agent.
7. **The persona belongs to the installation.** Name, face, voice, wake words, sounds, phrases and even "hamsters"
   change per installation: another home runs "Doggio" with cats.
8. **Everything that shapes a conversation is tunable in one place** ([contracts/tuning.md](contracts/tuning.md)),
   from traces of real conversations ([contracts/trace.md](contracts/trace.md)).

## 2. Where the platform is today
| Boundary | Distance | Why |
|---|---|---|
| Speech (STT/TTS) | close | Wyoming is standard; voice labels are a documented extension of the transcript text, and a plain STT simply leaves them out. Word corrections and voices are config. |
| Turn service | partly | KTS2/KTE2 is a custom UDP protocol that only Kattio's firmware and page speak; it is optional, but not specified as its own contract. Its judges are endpoints of the pi bridge (`/v1/turn-check`, `/v1/interrupt-check`, `/v1/prepare`), so the decision model sits in the agent backend. |
| Backend (pi) | far | The box calls actions named after the backend (`pi_agent_working`, `_end`, `_dismiss`, `_listen`, `_loading`); the Kattio integration listens to `pi_agent_notice` and calls `pi_agent.run_prompt`. The bridge holds voice-layer logic: noise screening, end check, voice-label meaning, person routing, interruption notes, early answers. Replacing pi breaks the box and notice delivery. |
| Persona | partly | Installation-specific already: SYSTEM.md, corrections, voice sample. In code: "hamster" (30 places in the bridge's server.ts, HA events `pi_agent_hamster_*`, the logbook), the firmware's phrase lists, face, sounds, persona wording in tool descriptions ("sarcastic remark"). |
| Tuning | far | About 60 values in six places, many hard-coded and none tuned ([contracts/tuning.md](contracts/tuning.md)). |
| Diagnostics | far | Four logs with different ids; the bridge's timing line misled the review once (#33). |

The platform grew turn by turn, so its abstractions are missing rather than wrong. Three are missing:
1. **A neutral satellite-control contract** between the voice device and whatever decides the conversation.
2. **A backend-agnostic conversation layer** in Home Assistant. It would own continuity, screening, turn and end
   decisions, notice delivery and tuning, and wrap any conversation agent.
3. **One tuning source and one trace.**

Iteration 1 builds the third and fixes all issues without moving responsibilities. Iterations 2–4 build the first two
and separate the persona.

## 3. Tuning values that already look wrong
The full list is in [contracts/tuning.md](contracts/tuning.md). From the review:
- `turn.end.*` (Jev 0.7, Smart Turn 0.5, 0.4 s): too eager, so the last sentence is lost (the user's observation).
- `conversation.end_p` 0.8: "Thanks that uh yeah" scored 0.76 and the conversation went on.
- `voice.short_known_sim` 0.6: the user's own voice scores 0.45–0.65 through the box, so short replies become
  strangers.
- `memory.summary_after_min` 1: too late for the next conversation, and the same conversation is summarised again
  and again.
- `conversation.resume_after_notice_s` 600, while HA's chat log lasts 300 s.
- `answer.budget_s` 15 together with tool flailing: simple tasks detach and then pile up follow-ups.
- `conversation.elsewhere_active_s` 30 and `answer.speech_cps` 14: guesses.
- Panel/app `turn.listen.quiet_end_s` 8 and `speech_rms` 0.02: guesses.

## 4. Iteration 1: fix everything found, central tuning, trace

### 4.1 Work items
- **1.1 Central tuning.**
  - `conversation-tuning.yaml` per [contracts/tuning.md](contracts/tuning.md), owned by the Kattio integration: it
    validates the file and pushes it to the box, the turn/speech service and the bridge.
  - Every hard-coded value in the table becomes a key with today's value as its default.
- **1.2 Trace.** Events and the merged per-turn record per [contracts/trace.md](contracts/trace.md). The collector
  lives in the Kattio integration, with a list/get API for the panel.
- **1.3 Continuity.**
  - A device keeps one conversation thread:
    - a wake word within `conversation.rewake_continue_s` continues it;
    - a reply after a notice within `conversation.notice_reply_s` continues the notice's conversation;
    - HA's 5-minute chat-log expiry no longer starts a new agent session, because the session key is the thread,
      not HA's id.
  - Notices that expect an answer are spoken with `start_conversation` and listened to in that thread.
  - Person routing by voice label goes; the person is metadata only. "Elsewhere" stays in the turn service.
  - Memory note:
    - written when a conversation ends;
    - summarises only messages that are new since the last summary;
    - job and automation sessions don't count as "the last conversation";
    - recent talk is not framed as "probably unrelated".
  - The notice device follows the latest request for every session key. Wake-ups remember their session for every
    key type.
- **1.4 Voice identity.**
  - The turn service shares the conversation's speaker fingerprint with the STT labeller (the same wygate process,
    matched by satellite address). Within a conversation, `voice.in_conversation_sim` keeps the speaker's name.
  - Short or ambiguous stretches never mint a new unknown id (`voice.new_id_min_s`).
  - In the bridge, an unknown voice that the turn service attributes to the conversation's speaker gets no
    stranger/TV note.
  - `voice_learn` accepts ids heard in this conversation, and its result is reported truthfully (the tool text says
    exactly what was and wasn't remembered).
- **1.5 Bridge concurrency.**
  - One queue per session for user turns, own turns (job reports, prompt runs), wake-ups and early answers. Nothing
    calls `prompt()` on a busy session.
  - A background task's answer is taken from its own messages. A follow-up is answered as a turn of its own (or
    steered in), never replacing the task's result.
  - A job is marked reported only after its report was delivered. Lost jobs older than
    `jobs.lost_report_max_age_h` are dropped.
  - The interruption note is kept per session. Early answers keep their key, label and file mapping right.
- **1.6 Less noise from background work.**
  - A prompt run that only dispatched a job answers `[quiet]`; the result comes once.
  - One delivery path: the Kattio integration delivers; the Pi Agent's announce defaults to off when it does.
  - `[Waiting for]` lists only this conversation's work, including finished jobs whose report is still on its way.
  - An empty answer is asked once more (`answer.empty_retries`), then a short fallback is spoken.
  - Report templates are filled (no `{room}`).
  - The summary keeps who spoke; no summary is written in the middle of an own turn.
  - SYSTEM.md.example and the skills explain the notes and give a fast home-control path.
- **1.7 Cut-off answers.** When an answer is dropped (abort, Stop, tap, error), the next prompt says it was cut off
  and, when known, how much was heard.
- **1.8 Other surfaces.**
  - The panel and app follow HA's continue/end flags; the goodbye lists go.
  - Delete is guarded during a talk.
  - Presence is refreshed by voice activity and after a reconnect.
  - Notices spoken on a box go into history; a notice without an id shows as a banner.
  - History is merged by message id with one cap.
  - Deep links are chosen per phone; IPv6 turn servers work; `kattio/subscribe` checks allowed users; clean unload;
    the turn server gets the user id, not the name.
  - **Deferred** until conversations work as intended (user, 2026-12-02): the car (Android Auto, #23 and the car
    parts of #28/#29) is not working yet; and the privacy issue #25 is accepted for now.
- **1.9 Diagnostics.**
  - The speech filter removes a leading echoed `[Time:]`/`[System:]`/`[Waiting for:]` note instead of dropping the
    whole line.
  - The timing line counts text sent at the final flush.
- **1.10 Intent, not words.**
  - Multi-turn is always on: `chat_mode` is always true, and the Multi-turn switch and the "let's talk" trigger go.
  - The firmware and panel phrase lists go: "let's talk", volume words, goodbyes. Volume becomes an ordinary request
    (an HA intent or a tool).
  - "Stop" (the wake word model, or speech while Kattio talks) **ducks** Kattio's voice at once
    (`interrupt.duck_level`). The decision model then decides what it meant: stop the media/device, be quiet and
    listen, or end the conversation. The box acts on the verdict, and un-ducks if it was nothing.
  - All decisions go through one decision-model interface, with the conversation context (Kattio's last answer plus
    the turn): turn end, continuation, interruption, meant-for-me, end, stop-meaning. Every cutoff comes from tuning.
  - Kattio gets a tool, `weigh_readings(text, readings[])`, that asks the decision model how probable each reading
    is. It asks the person only when no reading is clearly ahead.
- **1.11 Answer when the turn is certainly over, and lose nothing.**
  - Slightly stricter defaults (`turn.end.*`, tuned from traces).
  - A **continuation** event: if the speaker goes on within `turn.continue_window_s` after an end of turn, the turn
    service sends it. Then:
    - the box un-silences HA's copy of the mic and keeps the words;
    - the bridge aborts the answer it started (nothing spoken yet, or Kattio stops);
    - the new words are appended to the same request.
- **1.12 Fast tasks.**
  - Home control goes through the agent, fast: a home-control skill with entity search and one service call, a
    smaller tool set for voice turns, and no shell or file hunting. Continuity keeps the model's prompt cache warm, so
    there is no 18 s first token after a re-wake.
  - Not HA's "prefer handling commands locally": that is Home Assistant's own sentence-template intent matching
    in front of the agent. A matched command never reaches the agent, so Kattio's session never learns it happened.
    It would also answer in HA's voice-assistant style instead of Kattio's, match only the pipeline language, and
    likely miss the transcript's `[Anders]` label prefix.
  - Hamsters: fast types (a small model, minimal tools: lights = entity search + call, no shell), chosen from a
    short type index in the prompt (no file hunting). Only the result line goes back into the chat. Job start and
    end are traced.

### 4.2 Every issue mapped
| Issue (conversation-flow.md §8) | Work item | Package |
|---|---|---|
| #1 replies to announcements start a new conversation | 1.3 | WP4, WP1, WP5 |
| #2 every wake word a new session; weak memory note | 1.3 | WP4, WP3 |
| #3 own voice treated as a stranger mid-conversation | 1.4 | WP3, WP2 |
| #4 voice matching strict, no conversation context | 1.4 | WP2 |
| #5 voice_learn can't repair; false claim | 1.4 | WP3 |
| #6 person sessions never run / fragile | 1.3 | WP3, WP4 |
| #7 cut-off answers kept as heard | 1.7 | WP3, WP4 |
| #8 job context invisible from a new conversation | 1.3, 1.6 | WP3 |
| #9 work longer than HA's chat log | 1.3 | WP4, WP1 |
| #10 user turn during an own turn fails | 1.5 | WP3 |
| #11 follow-up replaces the task's answer | 1.5 | WP3 |
| #12 wake-ups collide with own turns | 1.5 | WP3 |
| #13 two or three announcements per job | 1.6 | WP3, WP4, WP5, WP6 |
| #14 work done twice | 1.6 | WP3, WP6 |
| #15 `[Waiting for]` everywhere | 1.6 | WP3 |
| #16 empty answers silent | 1.6 | WP3 |
| #17 lost reports | 1.5 | WP6, WP3 |
| #18 announcements to the first device | 1.3 | WP3 |
| #19 summary loses who spoke; reap mid own turn | 1.6 | WP3 |
| #20 unfilled report placeholder | 1.6, 1.12 | WP6 |
| #21 tool flailing, prompt gaps | 1.6, 1.12 | WP6 |
| #22 goodbye lists, continue flags ignored | 1.8, 1.10 | WP5 |
| #23 car ignores id, no notices | deferred (car not working yet) | later |
| #24 delete splits a talk | 1.8 | WP5 |
| #25 privacy: other user's conversation | deferred (accepted for now) | later |
| #26 stale presence | 1.8 | WP5 |
| #27 box notices not in history; null-id notice; read-only loss | 1.8 | WP5 |
| #28 history last writer wins, caps | 1.8 | WP5 |
| #29 smaller surface issues (car parts deferred) | 1.8 | WP5 |
| #30 early-answer key/label bugs | 1.5 | WP3, WP2 |
| #31 global interruption slot | 1.5 | WP3 |
| #32 speech filter line rules | 1.9 | WP3 |
| #33 timing line "no text" | 1.9 | WP3 |
| (user) multi-turn always on | 1.10 | WP1, WP4 |
| (user) end of turn too eager | 1.11 | WP2, WP1, WP3 |
| (user) intent, not words; weigh_readings | 1.10 | WP1, WP3, WP4, WP5 |
| (user) lights in one turn | 1.12 | WP6, WP3 |

### 4.3 Work packages
They are written so that each can go to one subagent with this document, conversation-flow.md and the two contracts
as its brief. Packages touch separate folders, so they can run at the same time in one working tree. **No package
commits or pushes**: the orchestrator asks the user. Each package adds tests for what it changes, and runs the
existing ones.

**WP1 Firmware** (kattio-va: `kattio-common.yaml`, `components/turn_stream`, `components/mic_tap`, `audio/*`)
- Multi-turn always on: remove the Multi-turn switch and `chat_mode` toggling; keep the "end" paths (decision model
  end, silence, tap).
- Remove the phrase lists in `on_stt_end`.
- "Stop" and speech while talking duck the voice (`interrupt.duck_level`) instead of stopping it. Add an action
  `conversation_control(command)` with the commands `stop_speaking`, `resume_speaking`, `listen`, `end`, `dismiss`,
  `working`, `ready`. The old `pi_agent_*` actions stay as aliases until iteration 2.
- After every notice that expects an answer, listen in the same conversation. The box keeps the HA conversation id it
  is given by `start_conversation`.
- Handle the turn service's new continuation event: un-silence `va_mic`, keep listening, cancel `turn_end_guard`.
- Add `set_tuning(key, value)` for every firmware timer in the tuning table. Store the values in flash.
- Report trace events (`esphome.conversation_trace`) with `box_session` and `turn`.
- Acceptance: `esphome config` and build for both boxes (distrobox `esp-box`, ESPHome 2026.10.2).

**WP2 Turn and speech service** (wygate: `turns.py`, `speakers.py`, `wyoming_stt.py`, `http_api.py`, `config.py`,
tests)
- `POST /turns/config` and `POST /speakers/config` take the tuning sections (persisted).
- All constants in the tuning table become config.
- Continuation event (KTE2 event 18, u16 ms since the end of turn): the speaker goes on within
  `turn.continue_window_s`. Document it in the protocol header.
- Share the conversation speaker with the STT labeller: the STT handler finds the turn session by the satellite's
  address and passes its speaker fingerprint as a hint. Within a conversation, `voice.in_conversation_sim` keeps the
  name. No new unknown id under `voice.new_id_min_s` or when ambiguous.
- `prepare` sends a proper label (an id for unknown voices).
- A generic judge interface: one HTTP call shape, `{question, context, text}` → `{p}`, configured by URL. The bridge's
  endpoints stay as one implementation.
- Trace events with `GET /trace`.
- Acceptance:
  - `pytest`;
  - replay a recorded conversation with the scratchpad simulator (`sim_sat.py`, TTS → KTS2) and check that the last
    sentence is no longer cut;
  - deploy to the Orin (allowed: `scripts/deploy.sh`).

**WP3 Bridge** (ha-pi-agent `bridge/src`, `bridge/test`)
- One session queue (#10–#12): turns, own turns, wake-ups and early answers go through it.
- Detached-task answers kept separate from follow-ups (#11).
- Interruption note per session (#31); early-answer key/label/file fixes (#30).
- Cut-off note on abort (#7); empty-answer retry and fallback (#16).
- `[Waiting for]` scope (#14, #15).
- Memory note (#2, #19).
- Notice device per key; wake-up session for every key type (#18).
- Unknown voice handling within a conversation; truthful `voice_learn` for this conversation's ids (#3, #5).
- Person routing removed (#6); the session key comes from the request (`thread`).
- Speech filter and timing line (#32, #33).
- `POST /v1/tuning`, `GET /v1/trace`.
- Continuation: the abort and append path.
- The `weigh_readings` tool and a general `POST /v1/decide` (question + context → p) used for turn, interrupt, end
  and stop-meaning.
- Acceptance: `npm test` and strict `tsc` in `bridge/`; a test per issue fixed.

**WP4 Pi Agent integration** (ha-pi-agent `custom_components/pi_agent`, `tests/`)
- Thread continuity (#1, #2, #8, #9): map satellite → thread (`rewake_continue_s`, `notice_reply_s`), and send
  `session_key = thread:<id>` instead of HA's id. HA's chat-log expiry no longer changes it.
- Notices that expect an answer use `start_conversation` with the thread's conversation id.
- Announce defaults to off when the Kattio integration delivers (#13).
- Always continue (multi-turn) unless the end verdict or noise dismiss says otherwise.
- Send the stop-meaning verdicts to the box (`conversation_control`).
- Read its own tuning keys; send `thread` and trace ids to the bridge.
- Acceptance: `pytest tests/`.

**WP5 Kattio integration, panel, app** (kattio-va `custom_components/kattio`, `panel/src`, `android/` except `car/`, `tests/`)
- Owns `conversation-tuning.yaml`: load, validate, the options UI, and the push to the box, wygate and the bridge;
  shares it in `hass.data`.
- Trace collector and `kattio/trace/*`.
- #22, #24, #26–#29 (not the car, not #25): continue/end flags instead of goodbye lists; presence;
  history merge by message id; box notices into history; null-id notices; per-phone deep links; IPv6;
  subscribe auth; unload; user id.
- Acceptance: `pytest`, the panel build, `./gradlew test`.

**WP6 Hamsters and prompts** (ha-pi-agent `hamsters/`, `docker/SYSTEM.md.example`, `bridge/skills`,
`hamsters/skills`)
- Fast single-purpose types: an example `lights` type with a small model and entity search + call.
- A short type index for the chat model's prompt; result-only reports; filled placeholders (#20).
- `reported` set after delivery and a lost-job age limit (#17).
- Home-control skill; SYSTEM.md.example guidance on the notes, `[quiet]`, and not doing a job twice (#14, #21).
- Acceptance: the hamsters tests; a lights job finishing in under 5 s against the live HA.

**Order:**
1. The contracts (this document, [tuning.md](contracts/tuning.md), [trace.md](contracts/trace.md)) are fixed first.
2. Then WP1–WP6 in parallel.
3. Then an integration pass by the orchestrator:
   - the wiring between the packages: tuning push, continuation event, thread and trace ids;
   - deploy wygate and flash box 2;
   - ask the user to rebuild the bridge on minifoo and update both HA integrations;
   - turn off the Pi Agent's announce (the Kattio integration delivers notices).
4. Then real-voice tests against the exit criteria, and tuning from the first traces.

### 4.4 Interfaces between the packages
Fixed by the orchestrator on 2026-12-02 so the packages can be built at the same time. A package that needs to change
one of these says so in its report instead of changing it alone.

**I1 Tuning payload.** Every push (wygate `POST /turns/config` and `POST /speakers/config`, bridge `POST /v1/tuning`)
sends the same JSON: `{"version": 1, "hash": "<8 hex>", "tuning": {<the file's nested sections, as written>}}`. Only
the keys the file sets are sent; a missing key means the component's own default, which is the contract table's
value (for new keys, the proposed value). Each component takes the keys it owns, ignores the rest, persists the last
payload, applies it at once, and answers `{"ok": true, "hash": "…"}`. `GET` on the same path returns the payload in
effect. In Home Assistant, `hass.data["conversation_tuning"]` holds the same dict, and the Kattio integration fires
the bus event `conversation_tuning_updated` (`{hash}`) when it changes. A `trace` section is added to tuning.md:
`trace.text` (true) and `trace.keep_d` (14); every component that writes trace files owns them.

**I2 Box tuning.** One ESPHome API action `set_tuning(key: string, value: string)`; the value is parsed as a number,
and the key `hash` stores the hash. The box owns: `turn.ha_end_guard_s`, `interrupt.replay_lead_ms`,
`interrupt.replay_window_ms`, `interrupt.duck_level`, `conversation.resume_after_notice_s`,
`conversation.stream_idle_s`, `conversation.after_answer_wait_s`, `conversation.after_answer_pause_ms`. The Kattio
integration pushes these on change and when the box (re)connects.

**I3 Trace events.**
- wygate `GET /trace?since=<seq>` and bridge `GET /v1/trace?since=<seq>` answer `{"seq": <last>, "events": [...]}`.
- The box fires the HA event `esphome.conversation_trace` with the trace event's fields flat (`type`, `box_session`
  as 8-hex, `turn`, …). The collector stamps `t` on receipt if missing, and maps the ESPHome `device_id` to the
  satellite entity.
- Home Assistant components (Pi Agent, Kattio) fire the bus event `conversation_trace` with the trace event as data.
- The bridge's `agent.turn` carries `thread`, `conversation_id` and `satellite` from the request.

**I4 Thread.** The Pi Agent integration owns `thread` (`t-<12 hex>`), kept per satellite (`rewake_continue_s`) and
taken over from a notice (`notice_reply_s`). Its request to the bridge gains `thread`, and `session_key` becomes
`thread:<id>`. The bridge treats `thread:` keys like `conversation:` keys (memory note, notices, `[Waiting for]`),
puts `thread` on every notice it raises (`pi_agent_notice` data), and decides `expects_answer` (bool) for a notice
with the decision model (`decide` question `expects_answer`, cutoff `conversation.notice_expects_answer_p`, default
0.5, a new tuning key). The Kattio integration, after delivering a notice, fires `conversation_trace` with
`{type: "notice", thread, satellite, route, listen, kind}`; the Pi Agent integration listens to it to bind that
satellite to the notice's thread. A notice with `expects_answer` is spoken on a box with
`assist_satellite.start_conversation`, otherwise announced.

**I5 Decision model.** The bridge serves `POST /v1/decide`: `{question, context, text, readings?}` →
`{p}`, or `{readings: [{reading, p}]}` when readings are given. Questions: `turn_end`, `continuation`, `interruption`,
`meant_for_me`, `end`, `stop_meaning`, `expects_answer`. `context` is Kattio's last answer (and, for `stop_meaning`,
what is playing if known). The existing `/v1/turn-check`, `/v1/interrupt-check` and `/v1/prepare` stay. wygate's
generic judge client calls a configured URL with `{question, context, text}` → `{p}`.

**I6 Continuation.** wygate sends KTE2 event 18 with a u16 payload (ms since the end of turn) when the turn's speaker
goes on within `turn.continue_window_s`. The box then un-silences `va_mic`, cancels `turn_end_guard`, stops or ducks
any answer audio that started, keeps listening (a new pipeline run if HA already took the text), and fires the trace
event `box.continuation`. The Pi Agent integration listens to `esphome.conversation_trace` `box.continuation`
events; the next request from that satellite within `turn.continue_window_s` + 10 s carries `continuation: true`.
The bridge, on `continuation: true`, aborts the session's answer if it is running or finished less than
`turn.continue_window_s` + 10 s ago, and answers the previous user text and the new text as one request (the
cut-off note applies if part of the old answer was heard).

**I7 Stop and other control verdicts.** The box ducks on "stop" or speech while it talks, and the request goes the
normal way. The bridge decides what was meant (`stop_meaning`: `stop_media`, `quiet_listen`, `end`, `nothing`;
stopping media is done by the agent as a tool call) and adds `control` to its final answer: one of `stop_speaking`,
`resume_speaking`, `listen`, `end`, or none. The Pi Agent integration calls the box's
`conversation_control(command: string)` action (commands: `stop_speaking`, `resume_speaking`, `listen`, `end`,
`dismiss`, `working`, `ready`) for that satellite, and maps `end` to `continue_conversation: false` for every surface.

**I8 Hamster reports.** The bridge's report listener returns `Promise<boolean>` (true = spoken or delivered to the
conversation). The hamsters runner sets `reported` only on true, and retries on the next listener otherwise.

### 4.5 Exit criteria
- A light switches on/off in one turn, with the first audio of the answer in under 3 s.
- The last sentence is never cut: no `turn.continuation` that lost words, over a day of traces.
- A reply to a notice, and a re-wake within `rewake_continue_s`, keep the conversation's context.
- No "who is that?" to a known speaker in the middle of a conversation.
- "Stop" ducks within 200 ms, and what follows matches the decision model's reading.
- An unclear request gets a `weigh_readings` check instead of a guess.
- No double announcements; one result per job.
- Every value in [tuning.md](contracts/tuning.md) is read from the file.
- Any conversation can be followed end to end in one trace.

> **2026-12-03:** iterations 2+ are under review: see [conversation-engine-plan.md](conversation-engine-plan.md).

## 5. Iteration 2: neutral contracts
- **Satellite control:** the `conversation_control` action replaces `pi_agent_*` everywhere. It is emitted by the
  voice layer, never by a backend.
- **Notices:** a neutral `conversation_notice` event with a documented schema, and a neutral `run_prompt` service.
  The Kattio integration no longer names the Pi Agent.
- **Turn protocol:** a versioned spec in its own document. The page and the box are two clients of it.
- **Decision model:** a pluggable "decision service" HTTP interface (Jev is one implementation). The turn service and
  the voice layer call it directly, not through the agent backend.
- **Duck, then decide (left over from 1.10).** ESPHome runs one pipeline per device, and starting the run that
  carries "Stop …" ends the answer that is playing, so in iteration 1 the duck only shortens the moment before the
  answer stops. The turn service should ask the decision model about the stop-meaning while the answer plays ducked,
  and tell the box to resume or stop before any new run starts.

## 6. Iteration 3: a backend-agnostic conversation layer
- Screening, end and stop decisions, voice-label handling, thread continuity, notice delivery, tuning and trace move
  out of the bridge into a Home Assistant integration that wraps any conversation agent.
- The bridge becomes a thin pi adapter: turns, sessions, and an optional background-job/notice API.
- Proof: the same box runs with a second backend, one of HA's built-in LLM agents without background jobs.

## 7. Iteration 4: the persona as an installation profile
- One profile folder holds:
  - the name, wake word models, word corrections and voice sample;
  - the face theme, sounds and petting behaviour;
  - the helper label ("hamsters");
  - SYSTEM.md and skills.
- Firmware substitutions and integration options are generated from the profile.
- Code, events and logs use neutral words (`job_*`, `assistant`). The persona appears only in what is said and shown.

## 8. Iteration 5: tune from traces
- Replay recorded turns offline through the turn service and the decision model under candidate settings, and compare
  the decisions.
- A daily miss report: cut-off sentences, late ends, continuations, unknown-speaker turns, detaches, slow first audio.

## 9. Starting iteration 1
Start from a fresh session. This document, [conversation-flow.md](conversation-flow.md) and the two contracts are the
brief.
