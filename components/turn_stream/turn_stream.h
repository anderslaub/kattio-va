#pragma once

#include "esphome/components/microphone/microphone_source.h"
#include "esphome/components/socket/ipv4_resolve.h"
#include "esphome/components/text/text.h"
#include "esphome/core/automation.h"
#include "esphome/core/component.h"

#include <atomic>
#include <initializer_list>
#include <string>
#include <vector>

namespace esphome::turn_stream {

/// Streams the microphone to a turn detection service (UDP) for the whole conversation, with what the satellite is
/// doing (listening for a request, speaking), and fires on_end_of_turn when the service says the speaker is done,
/// on_interrupt when it says the speaker interrupts the assistant.
///
/// The protocol (UDP, little endian, version 2), for anyone writing a service:
///   to the service    "KTS2" u32 session, u32 seq, u8 flags, u8 turn, then s16le mono 16 kHz audio
///                     (at most 1280 bytes of audio per packet; state packets have none, and are sent on every
///                     change of state and once a second while no audio flows).
///                     flags: 1 START (a new session: a conversation), 2 STOP (the conversation is over),
///                            4 LISTENING (the assistant waits for a request), 8 SPEAKING (the assistant talks).
///                     16 WAKE (a wake word started the conversation: the service may decline it), 32 PREROLL
///                     (the audio is from just before the conversation began: the wake word, so the service can
///                     tell who said it; sent right after START, not part of any turn).
///                     turn: counts the listening turns of the session (1, 2, ...).
///   from the service  "KTE2" u32 session, u8 turn, u8 event: 1 end of turn: complete, 2 end of turn: the speaker
///                     is quiet, 3 end of turn: too long, 16 interrupt (someone talks to the assistant while it
///                     speaks), 17 elsewhere (the person is talking to the assistant on another device: end
///                     this conversation quietly), 18 continuation (the turn's speaker went on talking soon after
///                     an end of turn: the same turn goes on). An interrupt may carry a u16 after the event: how
///                     many ms before sending it the interrupting speech began (so the satellite can pass those
///                     words on); a continuation carries a u16: ms since the end of turn. Sent back to the
///                     address the audio came from; duplicates are ignored. An end of turn only counts for the
///                     current turn while listening, an interrupt only while speaking, a continuation only for the
///                     current turn after its end (not while listening again).
///                     After a continuation the satellite either listens on in the same turn (LISTENING again,
///                     same turn number: its assistant still had the request open) or starts the next turn (the
///                     request had gone; the new turn begins with the words since the end of turn).
class TurnStream : public Component {
 public:
  void setup() override;
  void loop() override;
  void dump_config() override;
  float get_setup_priority() const override { return setup_priority::AFTER_WIFI; }

  void set_microphone_source(microphone::MicrophoneSource *src) { this->mic_source_ = src; }
  void set_microphone(microphone::Microphone *mic) { this->mic_ = mic; }
  /// Keep the microphone running for the whole conversation, while the assistant thinks and speaks too (full
  /// duplex: that is when interruptions are heard). Off: only copy what others capture (half duplex, where the
  /// microphone must give the shared audio bus to the speaker).
  void set_hold_microphone(bool hold) { this->hold_mic_ = hold; }
  /// The service: "host" or "host:port" (IPv4 address or hostname); the text entity, when not empty, wins
  void set_server(const std::string &server) { this->server_ = server; }
  void set_server_text(text::Text *server_text) { this->server_text_ = server_text; }
  void set_port(uint16_t port) { this->port_ = port; }
  void set_idle_timeout(uint32_t ms) { this->idle_timeout_ms_ = ms; }
  /// Keep this much of the latest audio while no conversation runs: after wake_word_heard(), the next conversation
  /// starts with it (PREROLL), so the service hears the wake word too. 0: none.
  void set_preroll(uint32_t ms) { this->preroll_ms_ = ms; }

  /// A wake word was heard (and this satellite answers it): the conversation that starts next is marked WAKE and
  /// begins with the audio from before it (the wake word)
  void wake_word_heard();

  /// A listening turn starts (the assistant waits for a request); starts the session if there is none
  void listen();
  /// The listening turn is over (Home Assistant has the request)
  void listen_done();
  /// After a continuation: the same turn goes on (LISTENING again, same turn number)
  void resume_listening();
  /// The assistant speaks / stopped speaking
  void set_speaking(bool speaking);
  /// The conversation is over: stop streaming (also happens by itself after idle_timeout without listening or
  /// speaking)
  void stop();

  /// One field of a trace event: number = true sends the value so that Home Assistant reads it as a number/bool
  struct TraceField {
    const char *key;
    std::string value;
    bool number;
  };
  /// Fire the Home Assistant event esphome.conversation_trace: `type`, `box_session` (8 hex), `turn`, `tuning`
  /// (the hash of the tuning in effect) and the given fields. Needs `api: homeassistant_services: true`.
  /// ids = false: without box_session and turn (an event outside any conversation of this box).
  void trace(const char *type, std::initializer_list<TraceField> fields = {}, bool ids = true);
  void set_trace_tuning(const std::string &hash) { this->trace_tuning_ = hash; }
  /// The conversation's id as 8 hex digits (the session that runs, or the last one; "" before the first)
  std::string session_hex() const;

  bool is_streaming() const { return this->streaming_; }
  bool is_listening() const { return this->flags_ & FLAG_LISTENING; }
  uint8_t get_turn() const { return this->turn_; }

  Trigger<uint8_t> *get_end_trigger() { return &this->end_trigger_; }
  Trigger<uint32_t> *get_interrupt_trigger() { return &this->interrupt_trigger_; }
  Trigger<> *get_elsewhere_trigger() { return &this->elsewhere_trigger_; }
  Trigger<uint32_t> *get_continuation_trigger() { return &this->continuation_trigger_; }

  static constexpr uint8_t FLAG_START = 1;
  static constexpr uint8_t FLAG_STOP = 2;
  static constexpr uint8_t FLAG_LISTENING = 4;
  static constexpr uint8_t FLAG_SPEAKING = 8;
  static constexpr uint8_t FLAG_WAKE = 16;
  static constexpr uint8_t FLAG_PREROLL = 32;

 protected:
  void on_audio_(const std::vector<uint8_t> &data);
  void send_(uint8_t extra_flags, const uint8_t *audio, size_t len);
  void start_session_();
  /// The kept audio to the service (PREROLL), oldest first
  void send_preroll_();
  /// The server in use ("host" or "host:port"): the text entity's value, else server
  std::string wanted_server_() const;
  /// Look up the host again (new host, a failed lookup, or now and then: the address may move)
  void resolve_(uint32_t now);

  microphone::MicrophoneSource *mic_source_{nullptr};
  microphone::Microphone *mic_{nullptr};
  bool hold_mic_{false};
  bool holding_mic_{false};
  std::string server_;
  text::Text *server_text_{nullptr};
  uint16_t port_{10330};       // the default port
  std::atomic<uint16_t> dest_port_{10330};
  int sock_{-1};
  /// The server being looked up / last looked up, and its address (network order, 0 = none yet). The address
  /// stays while a new lookup of the same host runs, so a slow DNS answer never stops a turn.
  std::string resolving_server_;
  socket::Ipv4Resolve resolver_;
  std::atomic<uint32_t> addr_{0};
  uint32_t last_lookup_{0};
  bool looking_up_{false};

  std::atomic<bool> streaming_{false};
  std::atomic<uint32_t> session_{0};
  std::atomic<uint32_t> seq_{0};
  std::atomic<uint8_t> flags_{0};  // LISTENING | SPEAKING
  std::atomic<uint8_t> turn_{0};
  std::atomic<uint32_t> last_send_{0};
  uint32_t idle_since_{0};  // when neither listening nor speaking began (0: busy)
  uint32_t idle_timeout_ms_{5000};
  uint32_t sent_bytes_{0};
  Trigger<uint8_t> end_trigger_;
  Trigger<uint32_t> interrupt_trigger_;
  Trigger<> elsewhere_trigger_;
  Trigger<uint32_t> continuation_trigger_;
  uint32_t last_interrupt_{0};
  /// No server: the session and turn numbers are still counted (for the trace), nothing is sent
  bool offline_session_{false};
  /// wake_word_heard() picked the id of the conversation that starts next (so the wake word's trace has it)
  bool session_reserved_{false};
  /// A new session id (the reserved one, if any): turn 0
  void new_session_id_();
  std::string trace_tuning_;

  // the latest audio while no conversation runs (written by the microphone task)
  uint32_t preroll_ms_{0};
  uint8_t *ring_{nullptr};
  size_t ring_size_{0};
  size_t ring_pos_{0};   // where the next byte goes
  size_t ring_fill_{0};  // bytes in it
  Mutex ring_lock_;
  uint32_t wake_at_{0};
  bool wake_pending_{false};
  std::atomic<uint8_t> session_flags_{0};  // WAKE for a conversation a wake word started
};

}  // namespace esphome::turn_stream
