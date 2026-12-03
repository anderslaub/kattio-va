# Plan (draft for review): a continuous conversation engine beside Home Assistant's Assist

Written 2026-12-03 after the first real-voice tests of iteration 1. **For review**: a fresh session should check
this plan, take advice from the stronger model, and recommend the path before any code. Current state of the
system: [iteration-1-status.md](iteration-1-status.md).

## 1. Decisions the user still has to make

1. **Roll box 1 back** to the pre-iteration-1 firmware (commit `6f5921d`) so Kattio works meanwhile? Not done.
2. **Run the recognition tests** (section 3)?
3. **Where the audio flows** (section 5).

## 2. What happened (evidence, 2026-12-03)

- A notice spoken on the box ended the user's turn mid-sentence (01:47:00; the turn detector heard it, Kattio never
  got it). Fixed in Kattio 0.3.1 (waits while the box is busy); a workaround, not a cure.
- The box stays "listening" after every answer: the HA API connection drops as the next run starts (01:10:59,
  01:11:30), the firmware keeps its listening face. No reboot (uptime unbroken); 21 KB heap free. That RAM is the
  cause is a **hypothesis**. Still open.
- The final transcript (HA pipeline) was sometimes much worse than the turn detector's live one, and sometimes
  better; one final was empty with a clear sentence in the live one (wygate v49 falls back to it).
- Notes stacked in front of each sentence and wrong conclusions repeated through the short-term memory note made
  Kattio "dumber and dumber". SYSTEM.md grew 44% in the iteration-1 merge (now reverted).

## 3. The user's complaints, and what a new engine would fix

| Complaint | Fixed by a new engine? |
|---|---|
| Turns cut at wrong times, interruptions not heard, notices killing turns | Yes: caused by the one-run-per-turn pipeline |
| Box stuck in "listening" | Maybe: if dropping `voice_assistant` frees the RAM (unproven) |
| Speech recognition worse than 2-3 days ago | **No.** If wygate's labeller is the cause, reverting or fixing it solves it; a new engine would carry the same bug |
| Context bloated with mishearings; Kattio "dumber" | **No.** Prompt, notes and memory-summary work |

Recognition, checked in the source:
- `turn_stream` and `voice_assistant` both read `box_mic` (`voice_assistant` through `va_mic`, a `mic_tap` of it),
  so both get audio after the same echo cancellation. (Yesterday's explanation that echo cancellation hit only the
  pipeline's audio was wrong. That `box_mic` is post-AEC is how `esp_audio_stack` with `processor_id` is
  understood to work; not read in its source.)
- Differences on the pipeline path: `noise_suppression_level: 2` (HA-side processing the turn stream does not get;
  `kattio-common.yaml`), and `va_mic`'s muting/replay at turn ends.
- `noise_suppression_level: 2` and `auto_gain: 0dBFS` date from November (`40596c9`, `141b898`): unchanged in the
  window, so they don't explain a **regression** (they may still cost accuracy).
- Candidate causes of the regression, **untested**, in date order:
  1. 12-01: box 1 full duplex with the external speaker and untuned software echo cancellation (`6f5921d`). Kattio
     was reported working well around then, so weaker than it looks.
  2. 12-02: wygate iteration 1 (`6419322`): `speakers.py` (+154 lines: conversation hint, `new_id_min_s`, run
     splitting) and `wyoming_stt.py`. The labeller visibly damages finals: 01:46:37 a one-speaker sentence came out
     as "...Yes [unknown voice 7484] , that working will be a choice" while the live partial was clean.
  3. 12-03: wygate v48/v49 (empty-final handling) and the iteration-1 firmware flash.
  4. Any day: a TV/video in the room (unknown-voice turns).
- Tests, each cheap and reversible: (1) deploy wygate `00aaa9e` (12-01) for an evening (it lacks the tuning push,
  trace and `decide_url`, so expect those to stop); (2) separately, flash box 1 with `6f5921d`. Echo cancellation
  can be switched off on the box for a third comparison.

**The user's position (2026-12-03), to weigh in the review:** the issues iteration 1 tried to fix, and today's, all
come from the strict turn-based pipeline. A mishearing would be easier to tune and recover from if a turn were not
cut at the wrong point with Kattio already answering the misheard words, and interruptions would work much better.
What follows from it for the design: the end of a turn must be **revisable**, not just better guessed:
- the microphone and recognizer keep running after a guessed end;
- an answer started early is dropped or held while the person goes on, and the words are joined and
  re-recognised as one;
- nothing enters the agent's history until the turn is settled (no cut-off fragments or misheard first halves);
- talking over an answer is just more of the same stream, not a new run.
The end-of-turn judgement itself is still needed; what changes is that a wrong one becomes cheap.

## 4. Constraints the user has decided

- A new conversation engine lives **beside** Home Assistant's Assist, chosen per device; it does not replace it.
- Home Assistant stays the hub; the engine should still look like a conversation interface/satellite to it.
- wygate stays a thin Wyoming wrapper usable by any HA install. New needs are met by extending Wyoming
  ("Live STT"), keeping what works.
- The agent model stays Qwen3.6-35B-A3B (gpt-oss:120b rejected: old and censored). Kattio worked well on it before.
- Nothing about hamsters in SYSTEM.md; that belongs in the hamster skill; skills are read only when needed.
- Kattio keeps bash, with the ask-first-every-task description.
- Future device: voice only (PCM5102A, 3 W, a mic in each cat ear); a music player is a separate device.
- User was also open to dropping ESPHome for native firmware if that is the right way.

## 5. The design under discussion

**Live STT** (user's proposal): plain Wyoming, `Transcribe.context = {"session": id}`, audio chunks as they come,
the server keeps one recognizer stream per session and answers with `transcript-start/chunk/stop` and a final
`transcript`. A server that ignores the context still works, without partials. Same idea for streaming TTS.

**Conversation integration**: its own `assist_satellite` entity per device, a continuous loop (listening, turn
ends, interruptions, continuations, notices slotted in), any HA conversation agent, Wyoming directly where it
streams, HA STT/TTS entities otherwise. Partials by (1) streaming Wyoming, (2) re-transcribing the growing buffer
through the entity (local engines only), (3) final text only.

**Open choice: where the audio flows**
- (a) device → integration → turn service and STT. HA is the hub, one audio path for any provider; audio passes
  through HA's event loop, and the device protocol needs a downlink.
- (b) device → wygate directly (today's KTS2), turn service and Live STT share that session; the integration drives
  the loop from events. Less new code, keeps the path that already works; ties the engine to a turn service that
  receives audio itself, and weakens "any Wyoming provider".

## 6. Checked against source (HA 2026.10.4 in `ha-pi-agent/.venv`; wyoming in `wygate/.venv`)

- `SpeechToTextEntity.async_process_audio_stream(metadata, stream)` returns one `SpeechResult` per stream; no
  partials through the entity.
- HA's `wyoming/stt.py` returns on the first `Transcript`; it does not use transcript chunks.
- The wyoming package has `context` on `Transcribe`/`Transcript` and `transcript-start/chunk/stop` events.
- `AssistSatelliteEntity`: abstract `async_get_configuration`, `async_set_configuration`, `on_pipeline_event`;
  `async_announce` and `async_start_conversation` are overridable. **Not proven**: that a satellite which never
  runs an Assist pipeline behaves well (state handling goes through `async_accept_pipeline_from_satellite` and
  `async_internal_*`). Spike it.
- The user's HA is 2026.11.3, newer than the checked sources: recheck these against 2026.11 in the spike.

Not checked: how to get answer audio down to an ESPHome device without `voice_assistant` (try `media_player`
playing a URL the integration serves before streaming); what dropping `voice_assistant` frees in RAM; wake word,
timers and arbitration without it.

## 7. Alternatives

- Keep patching the HA pipeline path: cheapest now; the turn-based limits stay.
- Native ESP-IDF firmware now: full control, loses ESPHome's OTA/provisioning/entities; likely right for the new
  device later, with ESP-SR for two mics.
- Device talks only to wygate, HA out of the voice path: simplest loop, but rejected direction (HA is the hub).

## 8. What survives iteration 1

- Survives: central tuning, trace, threads and person continuity, `/v1/decide`, bridge session queue and guards,
  hamsters (including `home`), wygate's turn service and speaker recognition.
- Absorbed or obsolete in the new loop: KTE2 continuation event 18, duck-then-decide, the notice wait,
  `start_conversation` workarounds, the STT fallback to the turn partial.

## 9. Stages

0. Stabilize: rollback decision; the audio tests; fix what they show.
1. Spike (throwaway): satellite entity without a pipeline (announce, start_conversation, states); Live STT session
   against wygate's streaming engine; answer audio down to a box; measure latency and free RAM.
2. Decide the audio path from the spike. Write the protocol (device ↔ engine, Live STT).
3. Live STT in wygate; the integration's loop; `turn_stream` without `voice_assistant` on box 1.
4. Move notices, interruptions and tuning into the loop; retire the workarounds.
5. The cat-ears device on the same protocol.

Separately from the engine (can go first): shorter notes ([Waiting for] without the task text), a memory summary
that keeps only confirmed facts, listening window after answers.
