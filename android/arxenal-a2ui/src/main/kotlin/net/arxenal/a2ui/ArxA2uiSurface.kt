package net.arxenal.a2ui

import android.graphics.BitmapFactory
import android.util.Base64
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.painter.BitmapPainter
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import java.time.DateTimeException
import java.time.LocalDate
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import net.arxenal.ArxFromData
import net.arxenal.ArxInAColumn
import net.arxenal.ArxInARow
import net.arxenal.ArxStage
import net.arxenal.Blueprint
import net.arxenal.DialKind
import net.arxenal.Event
import net.arxenal.Fonts
import net.arxenal.Input
import net.arxenal.Skin
import net.arxenal.Skins
import net.arxenal.Stage
import net.arxenal.Verdict

/**
 * Draws a surface of an agent, on a stage of its own. So it can cover nothing but itself, and nobody takes what is on it for something of the app's. Nothing is drawn once the agent has deleted it.
 *
 * ```
 * for (surface in renderer.surfaces) key(surface) { ArxA2uiSurface(surface, Modifier.height(400.dp)) }
 * ```
 *
 * It takes the keys and the crown from nobody by itself, and gets them once it is touched. What opens on it because the agent says so gets no press that was meant for what was there before.
 *
 * What isn't a parameter here, such as whether anything moves, an [ArxStage] of the app's own has, with [ArxA2uiContent] on it.
 *
 * @param stage its dial, and what is on it for others.
 * @param picture a picture that the app has loaded from an address that the renderer allows, or null for as long as it hasn't. Those that are in a message are drawn without it.
 * @param takesFocus it asks for the keys and the crown as soon as it is there: for an app that shows nothing else.
 * @param dial what is turned here, if the app knows it: [DialKind.None] for a phone that nothing is connected to.
 * @param partOfPage it is a part of a page that the app draws, and no small screen: see [ArxStage].
 */
@Composable
public fun ArxA2uiSurface(
    surface: A2uiSurface,
    modifier: Modifier = Modifier,
    stage: Stage = rememberA2uiStage(surface),
    skin: Skin = Skins.graphite,
    round: Boolean = LocalConfiguration.current.isScreenRound,
    input: Input = Input.TouchAndDial,
    fonts: Fonts = Fonts(),
    insetTop: Dp = 0.dp,
    insetBottom: Dp = 0.dp,
    insetLeft: Dp = 0.dp,
    insetRight: Dp = 0.dp,
    takesFocus: Boolean = false,
    dial: DialKind? = null,
    partOfPage: Boolean = false,
    picture: @Composable (address: String) -> Painter? = { null },
) {
    if (!surface.isThere) return
    // All of it is one page, whatever the agent makes of it: what is meant for something is known by its id
    ArxStage(modifier, stage, surface.id, skin, round, input, fonts = fonts, insetTop = insetTop, insetBottom = insetBottom, insetLeft = insetLeft, insetRight = insetRight, takesFocus = takesFocus, dial = dial, partOfPage = partOfPage) {
        ArxA2uiContent(surface, picture)
    }
}

/**
 * What is on a [surface], for a stage that the app makes itself. Each surface needs one of its own, with nothing else on it:
 *
 * ```
 * ArxStage(stage = rememberA2uiStage(surface), page = surface.id, takesFocus = false, animate = false) { ArxA2uiContent(surface) }
 * ```
 */
@Composable
public fun ArxA2uiContent(surface: A2uiSurface, picture: @Composable (address: String) -> Painter? = { null }): Unit = DrawnAll(surface.entries, picture)

/** A stage for one [surface]. What was meant for another one, also one with the same id, isn't done on it. */
@Composable
public fun rememberA2uiStage(surface: A2uiSurface): Stage = remember(surface) { Stage().apply { registry.boot = surface.nextBoot() } }

@Composable
private fun DrawnAll(all: List<Entry>, picture: @Composable (String) -> Painter?) = all.forEach { one -> key(one.key, one.round) { Drawn(one, picture) } }

@Composable
private fun Drawn(entry: Entry, picture: @Composable (String) -> Painter?) {
    val children = entry.children
    if (entry.isLayout) {
        val inside = @Composable { DrawnAll(children.orEmpty(), picture) }
        return if (entry.component == Entry.ROW) ArxInARow(content = inside) else ArxInAColumn(content = inside)
    }
    val now by rememberUpdatedState(entry)
    val painter = entry.options["picture"].asText?.let { address -> if (Tables.isPicture(address)) remember(address) { pictureIn(address) } else picture(address) }
    // The same for as long as it says the same, so that not all is built again with each letter that somebody types
    val blueprint = remember(entry.component, entry.options, entry.points, entry.validate?.invoke(entry.text), painter) {
        try {
            Blueprint.of(drawable(entry), { painter }) { _, text -> now.validate?.invoke(text) ?: Verdict() }
        } catch (_: IllegalArgumentException) {
            null // Something that the kit can't draw, and nobody foresaw. An agent doesn't end the app by that
        }
    } ?: return
    val told = remember { { event: Event -> now.told(event) } }
    ArxFromData(
        blueprint,
        onEvent = told,
        askedFor = entry.askedFor,
        saysAllAnew = true,
        pages = entry.pages?.let { pages -> { pages.forEach { one -> page(one.label) { DrawnAll(one.children, picture) } } } },
        content = children?.takeIf { it.isNotEmpty() }?.let { { DrawnAll(it, picture) } },
    )
}

// Where a callback of one of several is told, which one it was comes first
private fun Entry.told(event: Event) {
    var given = event.args
    var at: JsonElement? = JsonObject(options)
    val path = mutableListOf<String>()
    for (name in event.option.split('.')) {
        path += name
        at = (at as? JsonObject)?.get(name)
        val list = at as? JsonArray ?: continue
        val index = given.firstOrNull()?.asNumber?.toInt() ?: return
        path += "$index"
        given = given.drop(1)
        at = list.getOrNull(index)
    }
    calls[path.joinToString("/")]?.invoke(given)
}

// What the factory takes: with the names that others know it by, and without what is no day, as a day is a text to an agent
internal fun drawable(entry: Entry): JsonObject {
    val days = Tables.components[entry.component]?.properties.orEmpty().filter { it.isDate }.mapNotNull { it.option }
    val options = LinkedHashMap(entry.options)
    for (name in days) {
        val value = options[name] ?: continue
        if (value is JsonArray) options[name] = JsonArray(value.filter { isDay(it.asText) }) else if (value.asText != "" && !isDay(value.asText)) options -= name // The empty text says that there is none
    }
    entry.points.forEach { (option, to) -> options[option] = JsonPrimitive(to) }
    options["component"] = JsonPrimitive(entry.component)
    options["ref"] = JsonPrimitive(entry.key)
    if (entry.validate != null) options["validate"] = JsonPrimitive(true)
    return JsonObject(options)
}

private fun isDay(text: String?): Boolean = try {
    LocalDate.parse(text.orEmpty())
    true
} catch (_: DateTimeException) {
    false
}

// A picture that is in the message itself. One that is very large is made smaller while it is read, so that it doesn't take all of the memory
private fun pictureIn(address: String): Painter? {
    val bytes = try {
        Base64.decode(address.substringAfter(','), Base64.DEFAULT)
    } catch (_: IllegalArgumentException) {
        return null
    }
    val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, size)
    val longest = maxOf(size.outWidth, size.outHeight)
    if (longest <= 0) return null
    val how = BitmapFactory.Options().apply { inSampleSize = Integer.highestOneBit(maxOf(1, longest / MOST_PIXELS)) }
    return BitmapFactory.decodeByteArray(bytes, 0, bytes.size, how)?.let { BitmapPainter(it.asImageBitmap()) }
}

private const val MOST_PIXELS = 1024
