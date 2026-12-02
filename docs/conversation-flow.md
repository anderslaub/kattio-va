# Kattio conversation flow

How a conversation with Kattio runs today: every rule, action, event and state change, and which part of the
platform does it. It ends with the issues the review found. Reviewed on 2026-12-02 at these versions:
kattio-va 6f5921d, ha-pi-agent 607ad0d, wygate 00aaa9e. Besides the code, the evidence was the live bridge log
and saved pi sessions from 2026-12-01/02.

> **Every timing, threshold and probability cutoff in this document is provisional.** They were chosen along the
> way and never tuned or approved. Iteration 1 of [platform-roadmap.md](platform-roadmap.md) moves them into one
> central config ([contracts/tuning.md](contracts/tuning.md)), so they can be tuned from traces of real
> conversations ([contracts/trace.md](contracts/trace.md)).

## 0. Why Kattio loses the thread

What you notice:
- Kattio forgets what was just said.
- It asks its owner "Who is that?".
- It answers something other than what was asked.
- It repeats work, or goes quiet.

Each symptom has a chain of causes below, with the evidence that showed it (bridge log and saved pi sessions,
2026-12-01/02). The numbers point to the issue list in §8.

**Background: what a "conversation" is today.** Kattio's memory of a conversation is one pi session in the bridge.
The bridge picks the session by Home Assistant's `conversation_id`. Home Assistant gives the box a new
`conversation_id` at every wake word (the firmware resets it, `kattio-common.yaml:402`), and after 5 minutes without
a request. A new id means a new, empty pi session. The only thing a new session knows about earlier talk is the
short-term memory note: a short summary written at least 1 minute after a conversation goes quiet, framed as
"probably unrelated". So **anything that makes the user say the wake word again, or pause for 5 minutes, wipes
Kattio's context.**

### Chain 1: replying to Kattio's own announcements (#1, #2, #9)
1. Kattio says something by itself: a hamster's result, a finished background task, or a prompt run by an
   automation.
2. Home Assistant speaks it with `assist_satellite.announce`. That only plays audio: the box does not listen
   afterwards.
3. To answer, the user says the wake word. That gives a new `conversation_id`, so a new pi session with no history.
   It also has a cold model cache: about 18 s before the first word.
4. Kattio doesn't know what it just said.

Evidence:
- At 02:19:35 the news hamster's result ended with "want more?".
- At 02:20:19 the user said "Uh, not really". It went to a brand-new session, which answered "Not really what? You
  just walked up to me and say 'not really'". The first token came after 18.7 s.
- The user then said (02:21): "You read me the news? You asked me if I wanted to hear more and". The transcript stops
  mid-sentence there, which is chain 4 at work as well.
- The same happened at 22:27:55 → 22:28:37: the lights hamster's result, then "There are no lights is not on" went to
  a new session.

### Chain 2: the user's own voice not recognised (#3, #4, #5)
1. wygate labels each utterance with who said it: `[Anders] …` or `[unknown voice 4e37] …`.
   - For stretches under 2 s it needs a similarity of 0.60. The user's voice through the box scores 0.45–0.65, so
     short replies ("Yeah", "I'm sitting") are often missed.
   - Each miss creates a new unknown id: 46 in one day.
   - Each utterance is judged alone. The turn service in the same process already knows who this conversation is
     with, but doesn't tell the labeller.
2. For an unknown voice in the middle of a conversation, the bridge puts a note in front of the words. The note says:
   "this may well be the TV… if it was not said to you call not_for_me… if it was, ask who is speaking". It also holds
   back what Kattio says until it decides.
3. So Kattio asks its owner "Who is that?", or stays quiet.

   Evidence: session of 2026-12-02 10:11. "[unknown voice 4e37] Yeah" got "Who is that?", and
   "[unknown voice 8536] I'm sitting" got "Who is that?" again. Then "[Anders] … how come you can't recognize my
   voice again".
4. Kattio then tries to attach the missed ids to Anders with `voice_learn`. The bridge refuses, because only the voice
   speaking now may be named. Kattio still answers "I got your voice memorized now". The misses are never repaired.
5. Every wake word by an unrecognised voice makes Kattio ask "Who is speaking?" before anything else.

### Chain 3: answers that were cut off still count as heard (#7)
1. The user interrupts (Stop, a tap, the wake word), or Home Assistant drops the request.
2. The bridge aborts the answer. The text written so far stays in the session as if it had been spoken, and nothing
   tells Kattio it was cut off.
3. Evidence: at 10:11 the news reading was aborted after 13 s. The user: "You didn't read the news". Kattio: "Sorry
   mate, I got lazy reading it".

### Chain 4: the end of the user's turn comes too early (user's observation)
1. The turn service ends the turn when the decision model says the words so far look complete (P ≥ 0.7, and Smart Turn
   ≥ 0.5) after only 0.4 s of quiet.
2. At that moment the box silences Home Assistant's copy of the mic. Words said after that are lost: often the last
   sentence.
3. Kattio answers half a request, and the user has to repeat it.

Evidence: at 02:21 the turn ended at "You asked me if I wanted to hear more and", with the sentence unfinished.

### Chain 5: talking while Kattio works in the background (#10, #11, #12)
- A turn longer than 15 s goes on in the background ("I'm on it").
- If the user says something meanwhile, it is queued into the same session. The user hears "I'm still working on the
  last thing". When the task finishes, only the **last** message is announced: the answer to the follow-up. The
  task's own result is lost.
  - Evidence: at 22:25 the lights test went into the background. The user said "You already turned them off", and
    that answer replaced the result.
- If the user speaks while Kattio is answering a hamster's report, the session is busy and pi throws an error. The
  report's text leaks into the user's answer, and it is announced again afterwards.
- A wake-up firing at the same time can collide the same way, and then the raw note-to-self is spoken.

### Chain 6: noise and repetition from background work (#13–#16)
- One job gives two or three announcements:
  - a prompt run announces "The news hamster is on its way" (08:30, 05:20), then the result;
  - with both the Pi Agent's announce and Kattio's delivery on, everything is spoken twice.
- A second news hamster was sent while the first one was still running (02:19); the user then got two news readings,
  the second "mostly the same".
- `[Waiting for: …]` goes in front of every message in every conversation while any job runs, so Kattio keeps
  mentioning pending work.
- The model sometimes returns an empty answer. Nothing is said, the conversation goes on, and the user asks "Didn't PI
  answer?" (02:18).

### Chain 7: simple tasks take several turns (#21)
- Asked to switch the living-room lights, the model searched entities, switched them off and on four times "to be
  sure", then hunted for hamster files with `ls` and `find`.
- The turn passed 15 s and went into the background, which set off chain 5.
- Nothing in the system prompt or skills gives a short path for home control.

### Not a cause
"One conversation per person" (bridge 0.10.0) is in the code but never runs: Home Assistant is set to one session
per conversation, and the person routing only applies per device (#6).

## 1. Parts of the platform

| Part | Runs on | Code | Its job in a conversation |
|---|---|---|---|
| Box firmware | ESP32-S3-BOX-3 (box 1, box 2) | kattio-va `kattio-common.yaml`, `components/` | wake words, arbitration between boxes, mic paths, chat mode, face, interruptions, after-answer decision |
| Turn server | Orin, wygate UDP 10330 | wygate `turns.py` | follows the live mic for the whole conversation: end of turn, interruptions, "elsewhere", early-answer hint |
| STT/TTS endpoint `kattio` | Orin, wygate 10320 / 10220 | wygate `wyoming_stt.py`, `speakers.py` | transcript with voice labels (`[Anders] …`, `[unknown voice 3f2a] …`); Kattio's voice |
| Assist pipeline | Home Assistant core | — | wake → STT → conversation agent → TTS; owns `conversation_id` and the chat log (expires after 5 min idle) |
| Pi Agent integration | Home Assistant | ha-pi-agent `custom_components/pi_agent` | conversation agent; noise screening; end/listen/dismiss box actions; delivers tasks, wake-ups and notices |
| Kattio integration | Home Assistant | kattio-va `custom_components/kattio` | panel config, history, presence, turn-stream relay for pages, notice delivery (§7) |
| Panel, Android app, Android Auto | browser, phone, car | kattio-va `panel/`, `android/` | other ways into the same agent (§7) |
| va-bridge | minifoo container `pi-va-bridge` | ha-pi-agent `bridge/src` | request → pi session, prompt decoration, speech filtering, background tasks, memory, wake-ups, notices, Jev checks |
| pi + hamsters | inside the bridge | pi-coding-agent; ha-pi-agent `hamsters/` | the agent (Qwen3.6 on llama-server) with tools and Home Assistant MCP; background helper jobs |
| Jev | TypeSafe (cloud) | — | yes/no probabilities for: meant for me, complete, interrupt, end |

Live configuration, as seen in the log:
- Pi Agent session mode is **per conversation** (keys `conversation:<ULID>`).
- Early answers are **off**.
- Person sessions are in the code but **not in effect** (§4.3).

## 2. A voice conversation on a box, step by step

### 2.1 Waking (firmware)
- **Mic paths.**
  - `box_mic` feeds the wake word engine, the arbiter and `turn_stream`.
  - `va_mic` (mic_tap) feeds Home Assistant. It is a pass-through with its own mute, 8 s of history, and a 3× replay.
- **Wake word models:** `hey_kattio`, `okay_kattio`, and an internal `stop`.
  - "Stop" turns off a ringing timer, or interrupts the cat while it talks.
  - A wake word heard during a follow-up is ignored.
  - A wake word while the cat talks (full duplex) is an interruption (§2.7), or stops an announcement and starts a
    new conversation.
- **Arbitration** (`va_arbiter`, UDP 18512, HMAC): every box that heard the wake word scores its loudness, and the
  loudest box answers.
- **`on_won`:**
  - `chat_mode` = the Multi-turn switch
  - `multi_turn` = false
  - `conv_wake_word` = the phrase (it picks HA assistant 1 or 2 for follow-ups)
  - **`reset_conversation_id()`: every wake word starts a new HA conversation**
  - `turn_stream.wake_word_heard` opens a new UDP session (START, plus the wake word as pre-roll)
  - `voice_assistant.start`
- **Push to talk** works like a won wake word but always uses assistant 1.
- **Screen tap** while the cat talks stops everything and turns chat mode off; otherwise it pets the cat.

### 2.2 Listening and end of turn (firmware + turn server)
- **`on_listening`:**
  - `turn_stream.listen` (turn n+1, LISTENING flag)
  - after an interruption, `va_mic.replay()` passes on the words said since it began
  - face LISTEN
  - in follow-ups, the `stop` model is enabled
- **Turn server, per UDP session** (`turns.py`):
  - VAD on the live mic.
  - The first ≥ 1.2 s of speech gives the turn's speaker fingerprint: named if the voice index matches, else
    "unknown voice".
  - Later windows are compared with that fingerprint (similarity ≥ 0.4 = same speaker).
  - Partial text every 0.5 s (streaming Nemotron).
  - Jev "complete?" through bridge `POST /v1/turn-check`, every 0.8 s on new words and on pauses.
  - Smart Turn v3.2 on pauses.
- **End-of-turn rules:**
  - Every judge present agrees (Jev ≥ 0.7, Smart Turn ≥ 0.5) and the gap is ≥ 0.4 s → COMPLETE.
  - Any judge says "not done" → wait up to 3 s → QUIET.
  - Otherwise 1 s of silence → QUIET.
  - 30 s → TOO_LONG.
  - The result goes to the box as KTE2 1, 2 or 3.
  - `prepare_url` fires at Jev ≥ 0.7 (the bridge ignores it while early answers are off).
- **Firmware `on_end_of_turn`:**
  - `va_mic.silence_now()`: only HA's copy goes silent; the wake word and turn detection keep listening
  - face THINK
  - `turn_end_guard`: if HA has not ended the turn 5 s later, the box stops the pipeline itself
- HA's own VAD (`on_stt_vad_end`) can also end the turn. `turn_over` stops listening on the turn stream and
  un-silences `va_mic`.

### 2.3 Speech-to-text with voice labels (wygate `kattio` endpoint)
- Streaming Nemotron 3.5 on the GPU follows the audio. The text is done at AudioStop. Word corrections are applied
  ("Cario" → "Kattio" …).
- **Labels** (`speakers.py`):
  - Silero VAD splits the audio into stretches. Each stretch ≥ 1.2 s gets a CAM++ fingerprint; shorter stretches
    take a neighbour's voice.
  - **Known person** when all of these hold:
    - best score ≥ 0.48
    - ≥ 0.60 if the stretch is shorter than 2 s
    - ≥ 0.06 ahead of the next person
  - **Otherwise an unknown voice:** it matches a recent unknown voice at ≥ 0.55, or else gets **a new 4-hex id**.
    That id is kept 24 h, or a year if Kattio asked who it was.
  - Known fingerprints adapt on matches ≥ 0.55 lasting ≥ 2 s. A person has up to 8 fingerprints.
  - **Each utterance is labelled alone, without knowing who the conversation is with.**
- **Firmware `on_stt_end`:**
  - "let's talk" / "lad os snakke" → chat mode on
  - "speak louder" / "tal lavere" → volume ±0.15
  - *Iteration 1 (WP1): both lists are gone; see §3a.*

### 2.4 Home Assistant → Pi Agent (`pi_agent/conversation.py`)
The request carries:
- `text`, `language`, `conversation_id`, `device_id`, `satellite_id`, `time_zone`
- `instructions`: the option prompt plus HA's `extra_system_prompt`
- `budget_s` 15, and the detach/busy messages
- `session_key`:
  - per conversation: `conversation:<id>`
  - per device: `device:<id>`, plus `reset_after_s`
- `user`: the HA user's name (none for voice devices)
- `media`: what is playing now (voice devices)
- `screen` (noise screening):
  - `first` when the chat log has no reply yet
  - `retry` (with what was heard and said) when the previous turn, within 120 s, was judged noise

### 2.5 The bridge answers a turn (`bridge/src/server.ts` `turn()`)
1. **Routing:** only for `device:` keys with person sessions on (§4.3).
2. Remember HA's time zone and language (warm-up file) and the media list.
3. **Adopt an early answer**, if one is waiting (off).
4. **Find the session:** open, stale (`reset_after_s`) → new, or create. Only `conversation:` keys reopen their
   saved file. One session = one pi `.jsonl` file.
5. Set `speaking` = the first voice label. Set `person` = the HA user, else a named voice, else the previous person.
6. **Noise screening** (when `screen` is set):
   - A known voice passes.
   - Otherwise Jev "meant for the assistant?" ≥ 0.3 → talk. On retry with an unknown voice and something
     playing, it needs ≥ 0.8.
   - Noise on first → a remark ("Was that meant for me?") or silence, then `done screened=noise|listen`.
   - Noise on retry → `dismiss`.
7. **End check** (voice devices, runs in parallel): Jev "does the person want to end?" ≥ 0.8 → `done end:true`.
8. **Build the prompt.** The parts, from outermost to innermost:
   - **`[Context …]` block** (only on a session's first message) or **`[Time: HH:MM]`** (later messages).
     The block holds the time, language, HA instructions, the short-term memory note and wake-ups.
   - A passed-on message note.
   - `[Home Assistant user: …]`.
   - The interruption note: one global slot, at most 60 s old.
   - `[Waiting for: …]`: hamsters that are running or queued (any conversation), and this conversation's own
     background task.
   - The unknown-voice note:
     - **Opening a conversation** (screen first, or the session's first request): "ask who is speaking before
       anything else, then voice_learn".
     - **Later in the conversation:** "may well be the TV … decide; if not for you call not_for_me …; if it was,
       ask who is speaking". This becomes "don't ask again" if Kattio asked within 30 days. What the model says
       is **held** until it decides.
   - The text, voice-filtered: later unknown voices are dropped, known voices are kept.
9. If HA dropped the previous answer (abandoned), abort it first (up to 5 s, plus 150 ms to settle).
10. **Busy** (a detached run is still going): queue the text into the same session as a follow-up. Say "I'm still
    working on the last thing…" and send `done queued`.
11. **Run:**
    - Text deltas pass through the SpeechFilter and stream as `text`. The filter removes markdown, code, emojis,
      stage directions, echoed `[System:/Time:/unknown voice…]` lines and tool names written out.
    - Each tool start streams as `activity`.
12. **Detach:** after the 15 s budget while a tool is running (never mid-sentence: 1.5 s since the last text), or
    at 3× the budget.
    - Send "I'm on it…" with a task id.
    - pi works on in the background, with a 10 min limit.
13. `not_for_me` was called → its remark (or nothing), then `done screened=noise|listen`.
14. Send `done` (with `end:true` if the end check said so). Update `lastUsed` and `turns`.

### 2.6 Home Assistant and the box after the answer
- **Pi Agent:**
  - It streams the text to TTS. An `activity` after spoken text injects an external tool call, so HA speaks
    "Let me check" right away.
  - `noise` → speak the remark, then `continue_conversation`.
  - `listen` → `esphome.<box>_pi_agent_listen`.
  - `dismiss` → `pi_agent_dismiss`.
  - `end` → `pi_agent_end`.
  - `detached` → remember the task and call `pi_agent_working(true)`.
  - `continue_conversation` is used only when the "conversation" option is on (off by default).
- **Firmware `after_run`** (once playback has finished), first match wins:
  1. The pipeline is still running (HA continued it) → follow-up.
  2. `listen_quietly` → listen once more.
  3. `chat_mode` and not `pi_working` → `voice_assistant.start` with the **same conversation id**.
  4. Otherwise `end_conversation`: turn stream STOP, chat mode off (unless working), wake word on.
- If nothing is said in a follow-up (`stt-no-text-recognized`), the error turns chat mode off.

### 2.7 Interruptions and "elsewhere" (full duplex)
- **Firmware:** the wake word or "Stop" while the cat talks runs `interrupted`. It stops TTS and the pipeline and
  starts again in the same conversation.
- **Turn server**, while the box is SPEAKING, counts speech as an interruption when all of these hold:
  - it lasts ≥ 0.8 s
  - it is a known voice, or the conversation's speaker (≥ 0.4)
  - it is not Kattio's TTS voice (≥ 0.5)
  - fewer than 60 % of its words are words Kattio just said
  - Jev interrupt ≥ 0.7

  Then it sends KTE2 16 to the box and `POST /v1/interruptions` to the bridge. The bridge adds a note to the next
  request: who, what they said, and how much of the reply they heard. The firmware replays the interrupting words
  into HA's copy of the mic.
- HA drops the old request; the bridge sees the client go away and aborts it.
- **Elsewhere:** the turn server knows each conversation's person (the wake-word voice or the first speaker). If the
  same person is engaged on another device within 30 s, it sends KTE2 17 → `conversation_elsewhere` (end quietly
  here).

### 2.8 How a conversation ends
- Jev end ≥ 0.8 → `pi_agent_end`
- silence in a follow-up
- noise dismiss
- a tap
- chat mode off and no continue
- turn stream idle for 3 min
- HA's chat log expires after 5 min idle (the next request gets a new id, so a new pi session)

## 3. Chat mode (box state)
- `chat_mode` turns **on** with the Multi-turn switch at wake, or by saying "let's talk".
- It turns **off** with:
  - `pi_agent_end`
  - `pi_agent_dismiss`
  - a tap
  - elsewhere
  - a pipeline error
  - `end_conversation` (except while `pi_working`)
- `pi_working` is set by `pi_agent_working`. When it clears in chat mode, `resume_after_announce` is set (valid
  10 min): after the next announcement the box listens again in the old conversation id.

## 3a. The firmware after iteration 1 (WP1)
What changed on the box (kattio-va `kattio-common.yaml`, `components/turn_stream`, `components/mic_tap`); the
sections above describe the firmware as reviewed.
- **Multi-turn is always on.** The Multi-turn switch and the "let's talk" trigger are gone; `chat_mode` became
  `conversation_open`: set at a wake word, push to talk, and whenever a run listens (so also after
  `start_conversation`); cleared by `end`, `dismiss`, silence (`stt-no-text-recognized`) or another pipeline error,
  a tap while it talks, and "elsewhere". `after_run` listens again whenever it is set, unless the assistant works in
  the background (then the result's announcement resumes it, within `conversation.resume_after_notice_s`).
- **No word lists:** `on_stt_end` no longer looks at the words (no "let's talk", no volume words, no goodbyes).
- **Notices that expect an answer** (`start_conversation`): ESPHome's voice assistant listens after them by itself,
  in Home Assistant's conversation; the box does not reset the conversation id for them, and the listening run
  opens the conversation, so it goes on after the answer.
- **"Stop", speech while it talks, the wake word while it talks** duck the voice at once to
  `interrupt.duck_level` (the speaker's volume, the volume setting stays) and a new run listens in the same
  conversation. A "Stop" request starts with the word itself (replayed from `va_mic`), so the decision model can
  tell "stop" from "stop the music". Home Assistant runs one request per device: a request still being answered
  is dropped, with its voice, when the new run starts; a sound that is not part of a request (a media-player
  announcement) plays on ducked. The voice un-ducks when that sound ends, on `resume_speaking`, after
  `stop_speaking`, and when the conversation ends.
- **`conversation_control(command)`**: `stop_speaking`, `resume_speaking`, `listen`, `end`, `dismiss`, `working`,
  `ready` (`ready` clears both working and loading). `pi_agent_working`, `pi_agent_loading`, `pi_agent_end`,
  `pi_agent_dismiss` and `pi_agent_listen` stay as aliases.
- **Continuation (KTE2 event 18, u16 ms since the end of turn):** while Home Assistant still has the turn open
  (`va_mic` silenced by the end of turn), the box cancels `turn_end_guard`, gives HA its sound back together with
  the audio silenced meanwhile (`mic_tap.unsilence_and_replay()`), and the turn stream listens again in the same
  turn. If HA already took the text, the voice ducks, the run is dropped and a new run listens, with the words
  from the end of turn on replayed (turn n+1).
- **`set_tuning(key, value)`** for the box's keys (`turn.ha_end_guard_s`, `interrupt.replay_lead_ms`,
  `interrupt.replay_window_ms`, `interrupt.duck_level`, `conversation.resume_after_notice_s`,
  `conversation.stream_idle_s`, `conversation.after_answer_wait_s`, `conversation.after_answer_pause_ms`, and
  `hash`), kept in flash; an empty value restores a key's default.
- **Trace:** the HA event `esphome.conversation_trace` with `type`, `box_session` (8 hex), `turn`, `tuning` and:
  `box.wake` (`phrase`, `won`, `score`), `box.listen` (`replay_ms`), `box.end_of_turn` (`source`: turn_service /
  ha_vad / guard, `reason`), `box.continuation` (`after_ms`), `box.speak` (`state`: start / end / ducked /
  unducked / stopped, `why`), `box.after_answer` (`decision`: listen / listen_quietly / wait_working / end, `by`:
  assistant / box for listen). Text fields go as event data, numbers and booleans as `data_template` (Home
  Assistant renders them into numbers). Without a turn detection server the box still counts sessions and turns.

## 4. Sessions and memory (bridge)

### 4.1 Session keys and how long they last
- Session keys:
  - `conversation:<HA id>` (the live mode)
  - `device:<id>`
  - `person:<first name>`
  - `conversation:pi-run-…` (run_prompt)
  - `hamster:<job>`
  - `wakeup:<id>`
  - `early:<uuid>`
  - `__warmup__`
- Idle sessions are disposed after 120 min. Only `conversation:` keys reopen their file after that.
- Saved files are deleted after 30 days. Kattio's tools for them: `conversation_search`, `conversation_read`,
  `conversation_delete`.

### 4.2 Short-term memory
- After 1 min without a request, once the model is idle, the whole session is summarised into
  `short-term-memory.md`. The note is rewritten each time, one summary at a time.
- Only a **new** session reads it, in the context block, under "probably unrelated … do not bring them up".

### 4.3 One conversation per person (in the code, not in effect)
For `device:` keys only:
- A named voice goes to `person:<name>`, which follows the person across devices.
- If that person was active on another device within 30 s (or it is still answering there), the request is ignored
  here.
- The same words on two devices within 8 s are ignored on the second one.
- No name: this device's current conversation if it is active, else the device's own key.

## 5. Kattio working in the background

### 5.1 Detached turns
1. On `detached`, HA keeps the `task_id` and polls `GET /v1/tasks/<id>` every 180 s.
2. The bridge publishes `task_done`/`task_failed`. Its text is **only the last assistant message**.
3. HA fires `pi_agent_task_finished` and `pi_agent_notice`, and calls `pi_agent_working(false)`.
4. It **announces** the text on the satellite that asked (plain `announce`: no listening), or makes a persistent
   notification.

### 5.2 Hamsters
1. `hamster_send(type, task)` creates a job with its own pi session, the type's models and tools, and limits on
   turns and time.
2. The main turn is told: "say it's on its way and end your turn".
3. When the job finishes, the bridge runs an **own turn** in the session that sent it (reopened from disk, else
   `hamster:<id>`). The prompt is the report plus "do what it asks, else tell whoever sent it briefly, or answer
   `[quiet]`".
4. That reply becomes a notice of kind `hamster`, which is **announced** (no listening).

While any job runs, every prompt in every session starts with `[Waiting for: …]`.

### 5.3 Wake-ups, prompts, messages
- **Wake-ups:**
  - `wakeup_set` records the conversation only for `conversation:` keys.
  - At the time, the bridge runs a turn in that conversation (or in `wakeup:<id>`).
  - HA: if the text is a question → `assist_satellite.start_conversation`. That is a **new HA conversation**, with
    the text as `extra_system_prompt`. Otherwise it is announced.
- **Prompts:** `kattio.run_prompt` / `pi_agent.run_prompt` → `POST /v1/prompt` → a new `conversation:pi-run-…`
  session → a notice of kind `prompt`.
- **Messages:** `send_message` → a notice of kind `message` → the person's phone. It opens a new conversation that
  holds the message until they answer.

## 6. Where notices go (two paths)
- **Pi Agent** (`__init__.py`) announces every task, hamster and wake-up on the session's satellite when its
  "announce" option is on.
- **Kattio** (`delivery.py`) handles the same `pi_agent_notice` event, in this order:
  1. a page that is showing the conversation
  2. the box, if `quiet_s` < 60 (announce, or `start_conversation` for a question)
  3. otherwise history + phone notification (`kattio://conversation/<id>`) + Web Push + page banners
- If both paths are active, everything is spoken twice. Pi Agent's option text says to turn it off when Kattio
  delivers.

## 7. Other surfaces
- **Panel:**
  - Text uses `assist_pipeline/run` intent→intent; voice uses stt→tts (with `no_vad` when the turn stream is on).
  - It picks its own id (`kattio-<time>-<hex>`, not a ULID, so HA keeps it) and sends it on every turn.
  - It adopts the id HA returns, and keeps it in session/local storage and in `kattio/history`.
  - Voice loop: it listens again after every answer. It ends on 8 s of silence, no text, a **goodbye word list**, the
    page being hidden, "elsewhere", an error, or a tap. It never reads `continue_conversation`.
- **Android app:** a WebView of the panel. The assistant intent starts a talk in the current conversation. Deep link
  `kattio://conversation/<id>`.
- **Android Auto:** its own socket. It uses one fixed id per car screen and ignores the id HA returns. `Talk.kt` is a
  port of `talk.ts`. It never subscribes to notices.
- Presence (for delivery): a page counts as present while it is visible and was touched within the last 60 s.

## 8. Issues found
Ranked by how much they explain the symptoms. Evidence is a log time or a session file (2026-12-01/02).

### A. "It loses the thread"
1. **Replies to Kattio's own announcements start a new, empty conversation.**
   - Hamster results, finished tasks and prompt answers are spoken with `assist_satellite.announce`
     (`pi_agent/__init__.py:331`), and the box does not listen afterwards. It resumes only after a detached task in
     chat mode (`kattio-common.yaml:97,308-318`).
   - So the reply needs a wake word, and the wake word resets the id (`kattio-common.yaml:402`). The reply lands in
     a new pi session with no history and a cold cache.
   - Evidence: 02:19:35 the hamster asks "…want more?"; 02:20:19 a new session gets "Uh, not really" and answers
     "Not really what?", with the first token after 18.7 s. The same happened at 22:27:55 → 22:28:37.
   - The notice's `open_conversation_id` is unused on the voice path.
2. **Every wake word is a new pi session, and the memory note bridging them is weak.**
   - The note is written ≥ 1 min after the conversation goes quiet, in a queue (`server.ts:786`). A conversation
     right after another misses it (the note was written 02:20:46, 27 s after the new session).
   - It is framed as "probably unrelated".
   - It is overwritten by automation and hamster sessions, which also count as "the last conversation".
   - It re-summarises whole sessions, so the same topic appears twice (`server.ts:815,983`).
3. **The user's own voice, unrecognised mid-conversation, is treated as a stranger or the TV**
   (`voices.ts:177-193`, output held).
   - Evidence: session 10:11, Kattio asks "Who is that?" twice to Anders mid-conversation.
   - The index gained 46 unknown ids in a day.
4. **Voice matching is too strict for short far-field phrases and has no conversation context.**
   - < 2 s needs 0.60, but the config notes say Anders scores 0.45–0.65 through the box.
   - There is a 0.06 margin against Jonas and Magnus, and every miss creates a new id (`speakers.py`).
   - The turn server already tracks the conversation's speaker at 0.4 (`turns.py:415,438`), but the STT labeller
     never gets that.
   - HA's copy of the audio also passes ESPHome noise suppression (level 2) and the replay.
5. **voice_learn can't repair misses, and Kattio then claims it did.**
   - Only the id speaking now can be named (`server.ts:1237`). Both earlier ids were refused, and the model said
     "I got your voice memorized now" (session 10:19).
   - Every unrecognised wake word makes Kattio ask "Who is speaking?" (`voices.ts:157`).
6. **Person sessions (bridge 0.10.0) never run.**
   - They apply only to `device:` keys (`server.ts:1727`), and HA is per conversation.
   - Switched on, routing would still depend on labels:
     - An unlabelled turn after 30 s falls to the device session.
     - A labelled turn after an unlabelled opener jumps to the person session, with another history.
     - `person:`/`device:` sessions are not resumable after the reap or a restart (`resume.ts:33`).
7. **Cut-off answers stay in the history as if they were heard.**
   - When HA drops a request (Stop, tap, wake word, error), nothing is noted. Only wygate's interruption event adds a
     note, through one global slot (`server.ts:379,1806`).
   - Evidence: at 10:11:36 the news reading was aborted; the user said "You didn't read the news" and Kattio answered
     "I got lazy reading it".
8. **A background job and its context are invisible from a new conversation.**
   - `[Waiting for]` includes own tasks only for the same key (`guards.ts:89`).
   - When the sending session is gone or was an adopted early session, the report goes to a fresh `hamster:<id>`
     session with no device (`server.ts:1030-1031`).
9. **Background work longer than HA's 5-minute chat log:** resuming reuses an expired id, so HA issues a new one and
   a new session starts.

### B. "Weird or repetitive when it works"
10. **A user turn while a hamster report or a prompt run is being answered fails, and the report leaks into it.**
    - `ownTurn` never sets `entry.run` (`server.ts:972-978`), so `turn()` doesn't treat the session as busy.
    - It then calls `prompt()` on the busy session, and pi throws "Agent is already processing"
      (pi `agent-session.js:1751`, verified).
    - Meanwhile the report's text streams into this user's reply, and the notice is announced again.
    - `prepare()` has the same gap.
11. **A follow-up during a background task replaces the task's answer.**
    - It is queued as a follow-up (`server.ts:1841-1851`). At the end only `run.lastAssistant` is published
      (`server.ts:1971`), and `run.meta` is overwritten.
    - Evidence: 22:25:39 "You already turned them off".
12. **Wake-ups collide with own turns.** `fireWakeup` checks only `!e.run` and skips the own-turn queue
    (`server.ts:1437,1461`). If the prompt throws, the raw note-to-self is announced (`server.ts:1489-1497`).
13. **Two or three announcements for one job:**
    - A prompt run that sends a hamster announces a placeholder ("The news hamster is on its way…", 08:30:09;
      05:20:42), then the result.
    - A detached turn's last sentence is announced as its result.
    - With Pi Agent "announce" and Kattio delivery both on, everything is spoken twice (§6).
    - An empty text becomes "I'm done." (`__init__.py:262`).
14. **Work is done twice.**
    - `[Waiting for]` is only advice: a second news hamster went out at 02:19:11.
    - Once a job is done but its report is still waiting for the conversation (up to 10 min), it is in no note, so
      the model starts the work again (`guards.ts:83`, `server.ts:972`).
15. **`[Waiting for: …]` is in front of every turn of every conversation** while any job runs, including other
    conversations' jobs (`guards.ts:85`), so Kattio keeps mentioning pending jobs.
16. **Empty answers pass silently.** The model returned "" at 02:18:06; nothing was said ("Didn't PI answer?"). There
    is no retry or fallback (`server.ts:1957-1969`).
17. **Reports are lost when the own turn fails.** `reported=true` is set before the listener runs
    (`hamsters/src/runner.ts:301-303`). Jobs lost at a restart are reported with no age limit (`runner.ts:90`).
18. **Announcements go to the session's first device:** `satellite_id` is updated per request only for `person:`
    keys (`server.ts:1824-1828`). Wake-ups keep their conversation only for `conversation:` keys
    (`server.ts:890`). A wake-up question opens a new HA conversation.
19. **The summary loses who spoke:** `noteUser` misses `[Home Assistant user]` when `[Waiting for]` comes first
    (`memory.ts:126`). `reap` can summarise in the middle of an own turn (`server.ts:784` checks only `run`).
20. Hamster report title with an unfilled placeholder: "[Lights - {room} (job d80794ea)]" (23:27).
21. Tool-call flailing (lights off and on four times "to be sure"; `ls`/`find` hunting for hamster files,
    22:25–22:27). This is a prompt or skill issue, but it starts the detach + follow-up chain in #11.
    `SYSTEM.md.example` says nothing about hamsters, `[Waiting for]`, `[Time:]` or `[quiet]`.

### C. Other surfaces (Kattio integration, panel, app)
22. The panel and app end voice talks with a **goodbye word list** (`talk.ts:398`, `Talk.kt`) and never read
    `continue_conversation`. So Jev's end decision is ignored there, which goes against the "Jev, never word lists"
    rule.
23. Android Auto ignores the conversation id HA returns (`CarVoice.kt:230`) and never receives notices.
24. Deleting the open conversation during a talk splits it (`kattio-panel.ts:706-717,942`).
25. **Privacy:** a link to another user's conversation can be continued. `history/get` returns `None` for
    "someone else's" (`history.py:180-182`), the page treats it as new (`kattio-panel.ts:1056-1058`), and
    `delivery.py:121-123` links it anyway.
26. **Presence goes stale after a websocket reconnect** (the subscription is resent with the old id;
    `live.ts:38-43`, `live.py:110-116`). A page counts as away during a hands-free talk (only taps or keys refresh
    it), so notices go to the phone instead.
27. **Notices to the box are not written to history,** and `start_conversation` has no conversation id
    (`delivery.py:109-111,201-206`).
    - A notice with no id is appended to a blank page (`kattio-panel.ts:552`).
    - Messages can be lost in read-only view (`kattio-panel.ts:235`).
28. **History is whole-list, last writer wins,** with different caps: the panel keeps 100 messages, the car and
    server 200 (`kattio-panel.ts:1030,61`).
29. **Smaller issues:**
    - Deep-link choice is per user, not per phone (`live.py:65-72`).
    - An IPv6 turn server can't work (`voice.py:127`).
    - `kattio/subscribe` has no allowed-users check.
    - Services stay registered after unload.
    - The turn server identifies the user by name.
    - The car saves on a dead socket.

### D. Latent
30. **Early answers (off):**
    - wygate sends `[unknown voice] text` with no id (`turns.py:574`), which the bridge reads as a person called
      "unknown voice".
    - An adopted new session keeps `early.key` (`server.ts:1709-1713`). A later discard (noise screening,
      `server.ts:1776-1779`) then disposes the live session and deletes its file.
    - The file map stays under `early:` (`server.ts:722`).
31. **The interruption note is one global slot**, not per conversation or device (`server.ts:379`).
32. **SpeechFilter drops a whole line** that starts with `[Time:]` or `[System:]` (an echoed prefix would silence an
    answer). An echoed `[Waiting for: …]` is read aloud (`speech.ts:123,129`).
33. **The timing log says "no text"** when all text came at the final flush (`server.ts:1543-1547`). This misled the
    first diagnosis.

## 9. Suggested order of fixes
The fixes are planned in [platform-roadmap.md](platform-roadmap.md) (iteration 1). The order in which they matter most:
1. **Keep one conversation going across Kattio's own announcements and quick re-wakes** (#1, #2, #8, #9). Options:
   - speak notices as `start_conversation` in the originating conversation (reusing `open_conversation_id`), or
   - have the bridge continue a device's last conversation for a wake word within N minutes.
2. **Voice identity** (#3–#5):
   - pass the conversation's speaker from the turn server to the STT labels, or relax the < 2 s rule within a
     conversation;
   - don't create a new id for every miss;
   - mid-conversation, treat an unknown voice that the turn server calls "the speaker" as the person.
3. **Bridge concurrency** (#10–#12, #17): one busy check covering `run`, `isStreaming` and own turns; keep a task's
   own answer separate from follow-ups.
4. **Noise from background work** (#13–#16): quiet placeholders, one delivery path, `[Waiting for]` only for this
   conversation's work, a fallback for empty answers.
5. **Notes for cut-off answers** (#7), then the panel/app items (#22, #24, #26–#29). The car (#23) waits until
   conversations work as intended; the privacy issue (#25) is accepted for now.
