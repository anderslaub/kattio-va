# Kattio notifications: plan and definition of done

Kattio speaks up by itself: a wake-up it set, a hamster that finished, a prompt an automation ran (a heartbeat, a
summary of the day), a message someone asked it to
pass on. Today that only works on a voice box (or ends as a Home Assistant persistent notification). This plan makes
Kattio reach **the right person, where they are**: in the open Kattio page, on the box they talked to, or as a
notification on their phone and in their browsers, which opens **the right conversation** when tapped.

## Who gets it

- **People are Home Assistant persons** (`person.*`). A person has a Home Assistant user (the page, the apps) and
  device trackers (the Companion app's phone). Voice names (speaker recognition: "Anders") match a person by first
  name or full name.
- **The owner** (a person, set in the Kattio integration's options) gets what has no clear receiver: prompts Kattio
  started itself (heartbeats),
  wake-ups and results from conversations nobody can be tied to, messages to someone unknown.
- **The receiver of a conversation**: the user whose page conversation it is (the history knows), else the voice
  that spoke in it (the bridge sends the speaker's name along), else the owner.

## Where it goes

The bridge sends a *notice* (a wake-up, a finished background task or hamster, a prompt's answer, a message for
someone),
with the conversation it belongs to and how long that conversation has been quiet. The Kattio integration routes it:

1. **The conversation is open in a Kattio page** of the receiver, the page is visible and was used in the last
   minute: the message appears there (and is spoken if the page is in a spoken conversation).
2. **The conversation is on a voice box and was active in the last minute**: spoken on the box (asking for an
   answer when it ends with a question).
3. **Otherwise: a notification to the receiver**, on all of their targets:
   - **Phones with the Companion app** (`notify.mobile_app_*` of the person's device trackers). Android: tapping
     opens the conversation in the **Kattio app** (`deep-link://kattio://conversation/<id>`) when the person uses
     the app, else the page in the Companion app. iOS: the page in the Companion app (`url`).
   - **Browsers** that turned on Kattio notifications on the Kattio page (Web Push, run by the Kattio
     integration itself: no YAML, no `html5` integration). Clicking opens the page in that conversation.
   - Wake-ups set on a box are also said on that box.
4. The message is **added to the conversation's history** (the receiver's), so it is there when the
   notification is opened; a box conversation becomes a page conversation of that person this way, and the
   assistant continues it with its memory (same conversation id, same pi session).

**"Tell Jonas ..."**: Kattio's `send_message` tool starts a **new conversation for Jonas**, already holding what
Kattio passes on, from whom and why. Jonas gets a notification; when he opens it and answers, Kattio knows the
context and can pass his answer back the same way.

**Opening a conversation**: the page takes `/kattio?conversation=<id>` (the user's own conversations only); the
Kattio app takes `kattio://conversation/<id>` and opens the page that way.

## Parts

| # | Where | What |
|---|---|---|
| N1 | bridge (ha-pi-agent) | Wake-up and task events get who (`person`), how long quiet (`quiet_s`) and an id that reopens the conversation (`open_conversation_id`: Home Assistant replaces an expired ULID, so box conversations get a `pi-<ULID>` alias for the same session); new `notice` events for hamsters, prompts and messages. Tool `send_message(to, message)`: a new conversation `pi-msg-...`, the message kept until the receiver answers there (then put in front of the answer), and a `notice` of kind `message`. Wake-ups continue the conversation they were set in. |
| N2 | pi_agent integration (ha-pi-agent) | Fires `pi_agent_notice` on Home Assistant's event bus for every notice (generic, documented). The existing *Announce* option now covers everything said by itself: off = events only, nothing spoken, no persistent notification. |
| N3 | Kattio integration | Options: owner. Routing as above; person and target lookup; history append; speaking on boxes; Companion notifications (Android/iOS formats); Web Push (VAPID key made and kept by the integration, subscriptions per user); websocket commands: `kattio/subscribe` (live messages for the page), `kattio/presence` (page open on a conversation, visible, last used), `kattio/push/register` / `unregister`, `kattio/app/seen` (this user uses the Kattio app on this phone). |
| N4 | Kattio page | `?conversation=<id>`; reports presence; shows live messages (in the open conversation, or a banner to open another one); a *Notifications in this browser* switch in the settings (service worker for Web Push); notifications turn on by themselves: the page asks for permission at the first tap or key press (unless the switch was turned off in this browser, permission is blocked, or the question was dismissed in the last week). |
| N6 | bridge, both integrations | **Run prompt** from automations (replaces a heartbeat in the bridge): `kattio.run_prompt` (prompt text or file, *only if idle*, *started by* a person or Kattio itself, title, data for `{name}` placeholders) through `pi_agent.run_prompt` and the bridge's `POST /v1/prompt`; a new conversation each time; the answer is a notice of kind `prompt` for that person, or the owner; `[quiet]` says nothing. Pages and notifications get the written answer (links kept), boxes the spoken one. |
| N7 | skills | The bridge's skill `speaking-up` (how notices reach people, `send_message`, prompts and `[quiet]`, wake-ups) and the hamsters' skill `hamsters`. |
| N5 | Kattio app | Handles `kattio://conversation/<id>` (intent filter): opens the page in that conversation; tells the integration it is the Kattio app. |

## Definition of done

- [x] **N1** (code and tests; deploy pending) Bridge tests: a notice carries kind, text, conversation id, seconds quiet and speaker; `send_message`
      makes a new conversation that holds the message (no model call) and publishes one notice. Deployed on
      minifoo.
- [x] **N2** (code and tests; release pending) pi_agent tests: `pi_agent_notice` fired for wake-ups, finished tasks and notices; with *leave it to another
      integration* nothing is announced and no persistent notification is made. Released.
- [x] **N3** (code and tests; release pending) Kattio tests: routing picks page / box / notification correctly (active page, quiet page, active box, quiet box,
      no receiver -> owner); a voice name finds the person; phone targets are found from the person's trackers;
      Android gets `clickAction: deep-link://kattio://conversation/<id>` (app user) or `/kattio?conversation=<id>`,
      iOS gets `url`; the history gets the message; Web Push payloads are signed with the integration's key.
- [x] **N4** (code, type check, build; untried in a browser) The page opens `?conversation=<id>` (own conversations only, others ignored); a live message shows in the open
      conversation; the browser switch subscribes and unsubscribes. `npm run check` passes.
- [x] **N5** (code, tests, build 0.5; untried on the phone) The app opens `kattio://conversation/<id>` in that conversation, cold and while running. Unit test for the link
      parsing; release build.
- [x] **N6** (code and tests; release pending) Kattio tests: a prompt Kattio started goes to the owner, one run for
      Jonas reaches Jonas with the written answer, and the history holds the prompt with a note; an unknown person is
      refused. pi_agent tests: the action passes text/file, *only if idle*, person and title, and shows the bridge's
      errors. Bridge tests (a real bridge against a fake model): a prompt file or text, for a person or itself, one
      notice; `[quiet]` none; *only if idle* refused while a conversation goes on.
- [x] **N7** Skills written and shipped in the packages (loading checked live).
- [ ] **Live**: with Kattio set as owner, a wake-up set from the phone page with the page closed arrives as a phone
      notification, and tapping it opens the Kattio app in that conversation; the same in a desktop browser with the
      switch on (asked for permission at the first tap); "tell Jonas ..." reaches Jonas's iPhone and the conversation
      is there when he opens the page; a heartbeat automation (`kattio.run_prompt`, `HEARTBEAT.md`, started by Kattio)
      reaches the owner or stays quiet.
- [x] Documented in the Kattio README (setup: owner, *Deliver results* in Pi Agent, the browser switch) and the bridge
      README (notice events, `send_message`).
