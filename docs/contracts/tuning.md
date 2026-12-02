# Contract: conversation tuning (`conversation-tuning.yaml`)

Every timing, sensitivity and probability cutoff that shapes a conversation lives in one file, so the platform
can be tuned from traces of real conversations ([trace.md](trace.md)). Today these values are spread over the
firmware, wygate, the bridge, the Pi Agent integration and the panel/app, and many are hard-coded. **None of them has
been tuned or approved yet.** The defaults below are today's values, so introducing the file changes nothing until
someone tunes it.

## Rules
- **One source.** The file is in Home Assistant's config folder (`<config>/conversation-tuning.yaml`), edited by hand
  or in the Kattio integration's options. The Kattio integration validates it against this schema and distributes it.
- **Grouped by what it decides, not by component.** A key says what it does in a conversation (`turn.end.silence_s`).
  Each key has one owner: the component that applies it.
- **Every component works without the file**, on built-in defaults equal to the table below. A key a component
  doesn't know is ignored. A missing key means "default". So any part can be replaced by one that knows fewer keys.
- **Distribution.** On change, and when the component reconnects:
  - box: the ESPHome API action `set_tuning(key, value)`, once per key the box owns; the box stores them in flash;
  - turn and speech service (wygate): `POST /turns/config` and `POST /speakers/config` with the JSON of their
    sections; the service persists them;
  - bridge: `POST /v1/tuning` with its sections (persisted). In Home Assistant, the Pi Agent integration reads its
    own keys from the Kattio integration's shared copy (`hass.data["conversation_tuning"]`), else its defaults;
  - panel/app/car: they get it with the panel config (`get_panels`).
- **Versioned.** The file has `version:` (schema) and every distribution carries a short hash of the content. Every
  trace record names the hash it ran under, so decisions can be compared across settings.
- Units are in the key: `_s` seconds, `_ms` milliseconds, `_min` minutes, `_h` hours, `_d` days. Probabilities and
  similarities are 0–1 and named `_p` or `_sim`.

## Keys (defaults = today's values)
"Today in" says where the value lives before iteration 1. ⚠ marks a value the review suspects is wrong
([conversation-flow.md](../conversation-flow.md) §8 and [platform-roadmap.md](../platform-roadmap.md) §3).

### `turn`: when the speaker's turn is over (owner: turn service; box for the guard)
| Key | Default | Meaning | Today in |
|---|---|---|---|
| `turn.end.complete_p` | 0.7 | decision model's P(complete) at or above: the words say they are done ⚠ too eager (last sentences lost) | wygate `turns.complete_threshold` |
| `turn.end.smart_turn_p` | 0.5 | Smart Turn P(done) at or above: the voice sounds done ⚠ | wygate `turns.smart_turn_threshold` |
| `turn.end.check_after_s` | 0.4 | quiet this long before a COMPLETE end may fire ⚠ | wygate `check_after_seconds` |
| `turn.end.silence_s` | 1.0 | quiet this long ends the turn when no judge objects | wygate `silence_seconds` |
| `turn.end.max_pause_s` | 3.0 | quiet this long ends the turn even when a judge says "not done" | wygate `max_pause_seconds` |
| `turn.end.max_turn_s` | 30 | one listening turn at most | wygate `max_seconds`; panel/app `MAX_REQUEST_MS` |
| `turn.continue_window_s` | — (new; proposed 2.0) | the speaker goes on this soon after an end of turn: a continuation, the same turn | new |
| `turn.partial_every_s` | 0.5 | partial transcript this often | wygate `partial_every_seconds` |
| `turn.judge_every_s` | 0.8 | ask the decision model about new words this often while they talk | wygate `judge_every_seconds` |
| `turn.smart_turn_after_s` | 0.2 | ask Smart Turn after this much quiet | wygate `smart_turn_after_seconds` |
| `turn.same_voice_sim` | 0.4 | similarity to the turn's speaker that counts as the speaker | wygate `same_voice_threshold` (code default 0.5) |
| `turn.recent_speech_s` | 0.4 | no speech in this last stretch = quiet | wygate `RECENT_SPEECH` |
| `turn.voice_window_s` | 1.5 | audio per "who is talking now" check | wygate `WINDOW` |
| `turn.voice_check_every_s` | 0.25 | how often to check | wygate `CHECK_EVERY` |
| `turn.tail_s` | 0.15 | audio after the last speech that goes into the partial transcript | wygate `TAIL` |
| `turn.smart_turn_tail_s` | 0.2 | ... and into Smart Turn | wygate `SMART_TURN_TAIL` |
| `turn.ha_end_guard_s` | 5 | the box stops the pipeline if HA has not ended the turn this long after the end of turn | firmware `turn_end_guard` |
| `turn.early_transcript_silence_s` | 0.25 | STT starts transcribing after this much quiet (non-streaming engines) | wygate STT `early_silence_seconds` |
| `turn.prepare_p` | 0.7 | P(complete) at which the agent may start an early answer | wygate `prepare_threshold` |
| `turn.listen.quiet_end_s` | 8 | panel/app: no speech this long after listening starts ends the talk | panel `QUIET_MS`, `Talk.kt` |
| `turn.listen.speech_rms` | 0.02 | panel/app: level that counts as speech | panel `SPEECH_RMS` |
| `turn.listen.speech_ms` | 250 | panel/app: that long above the level = speech | panel `SPEECH_MS` |

### `interrupt`: someone talks while Kattio speaks (owner: turn service; box; bridge)
| Key | Default | Meaning | Today in |
|---|---|---|---|
| `interrupt.p` | 0.7 | decision model's P(interruption) at or above: stop and listen | wygate `interrupt_threshold` |
| `interrupt.min_speech_s` | 0.8 | speech needed before it is judged | wygate `interrupt_min_seconds` |
| `interrupt.assistant_voice_sim` | 0.5 | similarity to Kattio's own voice that counts as echo | wygate `assistant_voice_threshold` |
| `interrupt.echo_word_share` | 0.6 | this share of words just spoken by Kattio = echo | wygate `echo_word_share` |
| `interrupt.utterance_gap_s` | 1.0 | silence that ends one utterance while speaking | wygate `UTTERANCE_GAP` |
| `interrupt.recheck_s` | 0.6 | more speech before the same utterance is judged again | wygate `RECHECK_SECONDS` |
| `interrupt.max_utterance_s` | 8 | judged on at most this much of the latest speech | wygate `MAX_UTTERANCE` |
| `interrupt.carry_s` | 12 | an interruption this recent opens the next listening turn | wygate `INTERRUPT_CARRY` |
| `interrupt.replay_lead_ms` | 400 | replay starts this much before the interruption | firmware, panel `REPLAY_EXTRA_MS` |
| `interrupt.replay_window_ms` | 4000 | a replay request older than this is dropped | firmware |
| `interrupt.duck_level` | — (new; proposed 0.2) | "Stop" or any speech ducks Kattio's voice to this volume at once, while the decision model decides | new |
| `interrupt.stop_meaning_p` | — (new; 0.5) | what speech over Kattio's voice meant (stop the media, be quiet and listen, end, nothing): the leading reading needs at least this, clearly ahead of the next | new |
| `interrupt.note_max_age_s` | 60 | the bridge's interruption note applies to a request within this time | bridge (hard-coded) |

### `conversation`: who it is for, whether it goes on, how it ends (owner: voice layer = Pi Agent today; box)
| Key | Default | Meaning | Today in |
|---|---|---|---|
| `conversation.end_p` | 0.8 | P(the person wants to end) at or above: stop listening after this reply ⚠ ("Thanks that uh yeah" scored 0.76) | bridge `END_THRESHOLD` |
| `conversation.meant_p` | 0.3 | P(meant for the assistant) at or above: answer it | bridge `screenThreshold` |
| `conversation.meant_unknown_retry_p` | 0.8 | ... for an unknown voice answering a noise remark while media plays | bridge `screenUnknownThreshold` |
| `conversation.noise_retry_s` | 120 | after a noise remark, the next text this soon is the answer to it | pi_agent `NOISE_RETRY_SECONDS` |
| `conversation.rewake_continue_s` | — (new; proposed 120) | a new conversation this soon continues the person's last one (recognised voice or Home Assistant user, any device), or the device's last one (an unknown voice: on trial, the agent checks who it is) | new |
| `conversation.notice_reply_s` | — (new; proposed 300) | a reply this soon after a notice continues the notice's conversation | new |
| `conversation.notice_expects_answer_p` | — (new; proposed 0.5) | decision model's P(the notice expects a reply) at or above: speak it with `start_conversation` and listen | new |
| `conversation.resume_after_notice_s` | 600 | the box listens again after a background result in chat mode, if it comes this soon ⚠ (HA's chat log lasts 300 s) | firmware `resume_since` |
| `conversation.stream_idle_s` | 180 | the box ends its turn stream after this long neither listening nor speaking | firmware `turn_stream.idle_timeout` |
| `conversation.after_answer_wait_s` | 0.6 | the box waits this long for the answer's audio to start | firmware `after_run` |
| `conversation.after_answer_pause_ms` | 400 | ... and this long after it before listening again | firmware `after_run` |
| `conversation.elsewhere_active_s` | 30 | a person counts as talking on another device this long after its last activity | wygate `elsewhere_active_s`; bridge `activeSeconds` ⚠ |
| `conversation.elsewhere_voice_sim` | 0.6 | similarity of two conversations' voices that makes them the same person | wygate `elsewhere_voice_threshold` |
| `conversation.same_words_s` | 8 | the same words on two devices this close: overheard | bridge people.ts `echoMs` |
| `conversation.active_s` | 60 | a conversation with a request this recent counts as going on (`only_if_idle`) | bridge `ACTIVE_MS` |

### `voice`: who is speaking (owner: speech service; bridge for asking)
| Key | Default | Meaning | Today in |
|---|---|---|---|
| `voice.known_sim` | 0.48 | best score at or above: a known person | wygate `speakers.known_threshold` |
| `voice.short_s` | 2.0 | stretches shorter than this need `voice.short_known_sim` | wygate `SHORT_SECONDS` |
| `voice.short_known_sim` | 0.6 | ⚠ above what Anders scores far-field (0.45–0.65) | wygate `SHORT_MIN_SCORE` |
| `voice.known_margin` | 0.06 | ahead of the next person by at least this | wygate `KNOWN_MARGIN` |
| `voice.in_conversation_sim` | — (new; proposed 0.4) | within a conversation, similarity to its speaker that keeps the speaker's name | new |
| `voice.unknown_sim` | 0.55 | matches a recent unknown voice at or above, else a new id | wygate `unknown_threshold` |
| `voice.new_id_min_s` | — (new; proposed 2.0) | shorter or ambiguous stretches never mint a new unknown id | new |
| `voice.adapt_sim` | 0.55 | a known fingerprint adapts on matches at or above ... | wygate `adapt_min_score` |
| `voice.adapt_min_s` | 2.0 | ... lasting at least | wygate `ADAPT_MIN_SECONDS` |
| `voice.learn_sim` | 0.4 | naming a voice with a known name needs this similarity | wygate `learn_min_score` |
| `voice.same_print_sim` | 0.7 | a new fingerprint this close is merged into an existing one | wygate `SAME_PRINT_SCORE` |
| `voice.max_prints` | 8 | fingerprints per person | wygate `MAX_PRINTS` |
| `voice.min_stretch_s` | 1.2 | stretches shorter than this get no fingerprint of their own | wygate `min_seconds` |
| `voice.vad_p` | 0.5 | Silero speech threshold | wygate `vad_threshold` |
| `voice.vad_min_silence_s` | 0.3 | silence that splits stretches | wygate `min_silence_seconds` |
| `voice.wake_min_speech_s` | 0.4 | speech in the wake word needed to tell whose voice it is | wygate `WAKE_MIN_SPEECH` |
| `voice.unknown_keep_h` | 24 | unknown voices are remembered this long ... | wygate `background_keep_hours` |
| `voice.asked_keep_d` | 365 | ... or this long when Kattio asked who they are | wygate `asked_keep_days` |
| `voice.ask_again_d` | 30 | ask an unknown voice again after this many days | bridge `voiceAskAgainDays` |

### `answer`: how Kattio answers and works (owner: bridge; Pi Agent)
| Key | Default | Meaning | Today in |
|---|---|---|---|
| `answer.budget_s` | 15 | after this long, a turn whose tool still runs goes on in the background ⚠ | pi_agent `reply_budget`, bridge `budgetSeconds` |
| `answer.slow_factor` | 3 | ... or after this many budgets in any case | bridge `shouldDetach` |
| `answer.mid_sentence_s` | 1.5 | never detach within this long of the last streamed text | bridge `shouldDetach` |
| `answer.task_timeout_min` | 10 | a background task is stopped after this long | bridge `taskTimeoutMinutes` |
| `answer.task_check_s` | 180 | HA asks about a running task this often | pi_agent `TASK_CHECK_SECONDS` |
| `answer.abort_settle_ms` | 150 | pause after an abort before the next request (model server slot) | bridge `ABORT_SETTLE_MS` |
| `answer.abandoned_wait_s` | 5 | wait at most this long for a dropped answer to stop | bridge (hard-coded) |
| `answer.empty_retries` | — (new; proposed 1) | an empty answer is asked again this often, then a short fallback | new |
| `answer.speech_cps` | 14 | characters per second when estimating how long an answer is spoken ⚠ | bridge people.ts `speechMs` |
| `answer.early` | false | start answering on the turn service's hint | bridge `earlyAnswers` |
| `answer.early_keep_s` | 20 | an early answer no request adopts is dropped after this long | bridge (hard-coded) |

### `memory` and `jobs` (owner: bridge; hamsters)
| Key | Default | Meaning | Today in |
|---|---|---|---|
| `memory.summary_after_min` | 1 | a conversation this quiet is summarised ⚠ (lags behind the next conversation; repeats) | bridge `summaryAfterMinutes` |
| `memory.recent_talk_min` | — (new; 120) | a last conversation this recent is recent talk, not framed as probably unrelated | new |
| `memory.session_idle_min` | 120 | an idle session is let go | bridge `idleMinutes` |
| `memory.note_keep_d` | 3 | past dates stay in the note's calendar this long | bridge `memoryKeepDays` |
| `memory.conversations_keep_d` | 30 | saved conversations are deleted after | bridge `conversationKeepDays` |
| `jobs.report_wait_s` | 600 | a finished job waits at most this long for its conversation to be free | bridge `ownTurn` |
| `jobs.lost_report_max_age_h` | — (new; proposed 2) | jobs lost at a restart older than this are not reported | new |
| `jobs.wakeup_max_late_min` | 30 | a wake-up this late (bridge was down) is dropped | bridge `MAX_LATE_MS` |
| `jobs.max_running` | 4 | jobs running at once | hamsters runner |

### `trace` (owner: every component that writes trace files)
| Key | Default | Meaning | Today in |
|---|---|---|---|
| `trace.text` | true | transcripts and answers go into trace events | new |
| `trace.keep_d` | 14 | trace files are deleted after this many days | new |

Speech-service internals that don't decide the conversation (TTS slicing, warm-up, model choice) stay in the speech
service's own config.

## Example
```yaml
version: 1
turn:
  end:
    complete_p: 0.8
    check_after_s: 0.6
  continue_window_s: 2.0
conversation:
  rewake_continue_s: 120
voice:
  short_known_sim: 0.5
```
