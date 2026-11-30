package io.github.anderslaub.kattio

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class LinksTest {
  @Test
  fun conversationLinks() {
    assertEquals("pi-msg-1a2b", Links.conversationId("kattio://conversation/pi-msg-1a2b"))
    assertEquals("kattio-mx12uein-abc", Links.conversationId("kattio://conversation/kattio-mx12uein-abc/"))
    assertEquals("pi-01M8KK2WTAKC9J2H496AETZXVB", Links.conversationId("KATTIO://Conversation/pi-01M8KK2WTAKC9J2H496AETZXVB"))
  }

  @Test
  fun otherLinksAreIgnored() {
    assertNull(Links.conversationId(null))
    assertNull(Links.conversationId("https://example.com/conversation/x"))
    assertNull(Links.conversationId("kattio://settings/x"))
    assertNull(Links.conversationId("kattio://conversation/"))
    assertNull(Links.conversationId("kattio://conversation/a/b"))
    assertNull(Links.conversationId("kattio://conversation/%3Cscript%3E"))
    // not an id the page or the bridge makes
    assertNull(Links.conversationId("kattio://conversation/pi-h%202"))
  }

  @Test
  fun pagePath() {
    assertEquals("kattio?conversation=pi-msg-1", Links.pagePath("kattio", "pi-msg-1"))
  }
}
