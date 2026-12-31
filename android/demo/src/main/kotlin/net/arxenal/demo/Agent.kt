package net.arxenal.demo

import android.content.ClipboardManager
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.runtime.Composable
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import net.arxenal.ArxButton
import net.arxenal.ArxCodeBlock
import net.arxenal.ArxInARow
import net.arxenal.ArxPage
import net.arxenal.ArxSection
import net.arxenal.LocalStage
import net.arxenal.Tone
import net.arxenal.Variant
import net.arxenal.a2ui.A2uiRenderer
import net.arxenal.a2ui.ArxA2uiSurface

private const val ARXENAL = "https://arxenal.net/a2ui/arxenal.catalog.json"
private const val BASIC = "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json"

// What an agent could say: one that knows the kit, one that knows only A2UI's own catalog, and something that opens. The first one is made again each time
private val said = listOf(
    """
    [{"version": "1.0", "deleteSurface": {"surfaceId": "lamp"}},
     {"version": "1.0", "createSurface": {"surfaceId": "lamp", "catalogId": "$ARXENAL",
      "components": [
       {"id": "root", "component": "Page", "title": "Lamp", "children": ["on", "light", "says", "save"]},
       {"id": "on", "component": "Toggle", "label": "Lamp", "on": {"@path": "/on"}},
       {"id": "light", "component": "Slider", "label": "Brightness", "unit": "%", "value": {"@path": "/light"}},
       {"id": "says", "component": "Text", "muted": true, "text": {"@call": "formatString", "catalogId": "$BASIC", "args": {"value": "${'$'}{/light} % is what the agent gets"}}},
       {"id": "save", "component": "Button", "label": "Save", "primary": true,
        "onPress": {"event": {"name": "save", "context": {"on": {"@path": "/on"}, "light": {"@path": "/light"}}}}}],
      "dataModel": {"on": true, "light": 60}}}]
    """,
    """
    [{"version": "1.0", "deleteSurface": {"surfaceId": "form"}},
     {"version": "1.0", "createSurface": {"surfaceId": "form", "catalogId": "$BASIC",
      "components": [
       {"id": "root", "component": "Column", "children": ["head", "mail", "by", "send"]},
       {"id": "head", "component": "Text", "text": "# Write to **us**"},
       {"id": "mail", "component": "TextField", "label": "Mail", "value": {"@path": "/mail"},
        "@checks": [{"condition": {"@call": "email", "args": {"value": {"@path": "/mail"}}}}]},
       {"id": "by", "component": "ChoicePicker", "label": "Answer", "value": {"@path": "/by"},
        "options": [{"label": "Soon", "value": "soon"}, {"label": "Later", "value": "later"}]},
       {"id": "words", "component": "Text", "text": "Send"},
       {"id": "send", "component": "Button", "child": "words", "variant": "primary",
        "action": {"event": {"name": "send", "context": {"mail": {"@path": "/mail"}, "by": {"@path": "/by"}}}},
        "@checks": [{"condition": {"@call": "email", "args": {"value": {"@path": "/mail"}}}, "message": "A mail address first"}]}],
      "dataModel": {"by": ["soon"]}}}]
    """,
    """
    {"version": "1.0", "updateComponents": {"surfaceId": "lamp", "components": [
     {"id": "root", "component": "Page", "title": "Lamp", "children": ["on", "light", "says", "save", "ask"]},
     {"id": "ask", "component": "Dialog", "title": "All night?", "text": "Nobody is at home.",
      "buttons": [{"label": "Keep"}, {"label": "Off", "onPress": {"event": {"name": "off"}}}]}]}}
    """,
).map { it.trimIndent().trim() }

/** Messages of A2UI, pasted here in place of an agent that sends them, what becomes of them, and what goes back. */
@Composable
internal fun AgentExample() {
    val sent = remember { mutableStateListOf<String>() }
    val renderer = remember { A2uiRenderer(send = { message, _ -> sent += message.toString() }) }
    val text = rememberTextFieldState(said[0])
    val context = LocalContext.current
    val skin = LocalStage.current.skin
    val ink = if (skin.colors.background.color.luminance() > 0.5f) Color.Black else Color.White
    ArxPage(title = "Agent") {
        BasicTextField(
            text,
            Modifier.fillMaxWidth().heightIn(80.dp, 200.dp).border(1.dp, skin.colors.outline, RoundedCornerShape(8.dp)).padding(8.dp).testTag("messages").semantics { contentDescription = "Messages of an agent" },
            textStyle = TextStyle(color = ink, fontFamily = FontFamily.Monospace, fontSize = 12.sp),
            cursorBrush = SolidColor(ink),
        )
        ArxInARow {
            ArxButton("Paste", variant = Variant.Soft, tone = Tone.Neutral) {
                context.getSystemService(ClipboardManager::class.java)?.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(context)?.let { text.setTextAndPlaceCursorAtEnd("$it") }
            }
            ArxButton("Next example", variant = Variant.Soft, tone = Tone.Neutral) { text.setTextAndPlaceCursorAtEnd(said[(said.indexOf("${text.text}") + 1) % said.size]) }
            ArxButton("Hand in", primary = true) { renderer.receive("${text.text}") }
        }
        for (surface in renderer.surfaces) key(surface) {
            // Whose it is stands outside of it, as an agent can write anything on it
            ArxSection("The agent's surface \"${surface.id}\"")
            val edge = RoundedCornerShape(16.dp)
            Box(Modifier.size(280.dp, 340.dp).border(1.dp, skin.colors.outline, edge).clip(edge).testTag("surface-${surface.id}")) { ArxA2uiSurface(surface, skin = skin, round = false) }
        }
        if (sent.isNotEmpty()) {
            ArxSection("What the agent is told")
            ArxCodeBlock(sent.takeLast(20).joinToString("\n"))
        }
    }
}
