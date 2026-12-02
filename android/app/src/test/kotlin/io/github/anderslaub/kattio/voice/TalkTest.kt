package io.github.anderslaub.kattio.voice

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class TalkTest {
  @Test
  fun tuningFromThePanelConfig() {
    val t = TalkTuning.from(
      mapOf(
        "turn.listen.quiet_end_s" to 12,
        "turn.listen.speech_rms" to 0.03,
        "turn.listen.speech_ms" to 300,
        "turn.end.max_turn_s" to 20.5,
        "interrupt.replay_lead_ms" to 600,
      ),
    )
    assertEquals(TalkTuning(12000L, 0.03, 300, 20500L, 600), t)
    // missing or odd values: today's defaults
    assertEquals(TalkTuning(), TalkTuning.from(null as Map<String, Any?>?))
    val odd = TalkTuning.from(mapOf("turn.listen.quiet_end_s" to "8", "turn.listen.speech_ms" to -1))
    assertEquals(8000L, odd.quietEndMs)
    assertEquals(250, odd.speechMs)
    assertEquals(0.02, odd.speechRms, 1e-9)
  }

  @Test
  fun loudness() {
    assertEquals(0.0, Talk.rms(ByteArray(640)), 1e-9)
    // full scale square wave
    val loud = ByteArray(640) { i -> if (i % 2 == 0) 0xff.toByte() else 0x7f }
    assertEquals(1.0, Talk.rms(loud), 0.001)
  }

  @Test
  fun historyKeepsTheLastAudio() {
    val h = AudioHistory(100) // 100 ms = 3200 bytes
    for (k in 0 until 10) h.add(ByteArray(640) { k.toByte() }) // 10 x 20 ms
    val last = h.last(40) // 1280 bytes: the last two chunks
    assertEquals(1280, last.size)
    assertArrayEquals(ByteArray(640) { 8 } + ByteArray(640) { 9 }, last)
    // never more than it keeps (100 ms, whole chunks)
    assertTrue(h.last(10_000).size in 3200..3840)
  }
}
