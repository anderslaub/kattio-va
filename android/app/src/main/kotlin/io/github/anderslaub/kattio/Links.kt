package io.github.anderslaub.kattio

import java.net.URI
import java.net.URLDecoder
import java.net.URLEncoder

/** Links into the app: `kattio://conversation/<id>` (a Kattio notification) opens that conversation in the page */
object Links {
  /** The conversation id of a `kattio://conversation/<id>` link; null for anything else */
  fun conversationId(link: String?): String? {
    if (link.isNullOrBlank()) return null
    val uri = try { URI(link) } catch (_: Exception) { return null }
    if (!uri.scheme.equals("kattio", ignoreCase = true) || !uri.host.equals("conversation", ignoreCase = true)) return null
    val raw = uri.rawPath?.trim('/') ?: return null
    if (raw.isEmpty() || raw.contains('/')) return null
    val id = URLDecoder.decode(raw.replace("+", "%2B"), "UTF-8")
    // the page's and the bridge's ids: letters, digits and a few separators
    return if (id.length in 1..100 && id.all { it.isLetterOrDigit() || it in "-_.:" }) id else null
  }

  /** The page's address for that conversation (relative to Home Assistant's base URL) */
  fun pagePath(panelPath: String, conversationId: String): String =
    "$panelPath?conversation=" + URLEncoder.encode(conversationId, "UTF-8").replace("+", "%20")
}
