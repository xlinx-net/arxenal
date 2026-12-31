package net.arxenal.demo

import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.LocalActivity
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import net.arxenal.ArxBreadcrumb
import net.arxenal.ArxCard
import net.arxenal.Choice
import net.arxenal.ArxPage
import net.arxenal.ArxStage
import net.arxenal.ArxRow
import net.arxenal.ArxSection
import net.arxenal.ArxSegmented
import net.arxenal.ArxSelect
import net.arxenal.Skins
import net.arxenal.Trailing
import net.arxenal.rememberArxPageState
import net.arxenal.Width

// The last one is the screen of the device itself
internal enum class Shape(val wide: Int, val high: Int) { Round(320, 320), Tall(300, 460), Tiny(128, 64), Whole(0, 0) }

/** What the gallery shows at first. */
internal data class Start(val open: String? = null, val skin: Int = 0, val shape: Shape = Shape.Round) {
    companion object {
        fun of(open: String?, skin: String?, shape: String?) = Start(
            examples.find { it.name.equals(open, ignoreCase = true) }?.name,
            Skins.all.indexOfFirst { it.name.equals(skin, ignoreCase = true) }.coerceAtLeast(0),
            Shape.entries.find { it.name.equals(shape, ignoreCase = true) } ?: Shape.Round,
        )
    }
}

/** The list of all components, and one of them on a screen of its own. The gallery is made of the kit too. */
@Composable
internal fun Gallery(start: Start = Start()) {
    var skin by rememberSaveable { mutableIntStateOf(start.skin) }
    var shape by rememberSaveable { mutableIntStateOf(start.shape.ordinal) }
    var open by rememberSaveable { mutableStateOf(start.open) }
    // With the keyboard of the system, and the cutout in landscape
    val room = WindowInsets.safeDrawing.asPaddingValues()
    val behind = Skins.all[skin].colors.background.color
    BarsOver(behind)
    val list = rememberArxPageState()
    BackHandler(open != null) { open = null }
    ArxStage(
        skin = Skins.all[skin],
        insetTop = room.calculateTopPadding(),
        insetBottom = room.calculateBottomPadding(),
        insetLeft = room.calculateLeftPadding(LocalLayoutDirection.current),
        insetRight = room.calculateRightPadding(LocalLayoutDirection.current),
    ) {
        val example = examples.find { it.name == open }
        if (example != null && shape == Shape.Whole.ordinal) {
            example.show()
        } else if (example == null) {
            ArxPage(title = "Arxenal", state = list) {
                SkinChoice(skin) { skin = it }
                for ((group, some) in examples.groupBy { it.group }) {
                    ArxSection(group, value = "${some.size}")
                    ArxCard(id = group, gap = 0.dp, flush = true) {
                        for (one in some) {
                            ArxRow(one.name, id = "open-${one.name}", trailing = Trailing.Chevron, onPress = { open = one.name })
                        }
                    }
                }
            }
        } else {
            ArxPage(title = example.name) {
                ArxBreadcrumb("Back", listOf(Choice("Arxenal"), Choice(example.name))) { open = null }
                SkinChoice(skin) { skin = it }
                ArxSegmented(Shape.entries.map { Choice(it.name) }, label = "Screen", chosen = shape, width = Width.Fill) {
                    shape = it
                }
                Screen(example, Shape.entries[shape], skin)
            }
        }
    }
}

// The clock and the signs of the system have to be seen on the skin, whichever the system would use for its own light or dark
@Composable
private fun BarsOver(ground: Color) {
    val activity = LocalActivity.current as? ComponentActivity ?: return
    LaunchedEffect(activity, ground) {
        val clear = Color.Transparent.toArgb()
        val style = if (ground.luminance() > 0.5f) SystemBarStyle.light(clear, clear) else SystemBarStyle.dark(clear)
        activity.enableEdgeToEdge(style, style)
    }
}

@Composable
private fun SkinChoice(skin: Int, onChange: (Int) -> Unit) {
    ArxSelect(Skins.all.map { Choice(it.name) }, label = "Skin", chosen = skin, onChange = onChange)
}

// A small screen inside this one, with a stage of its own
@Composable
private fun Screen(example: Example, shape: Shape, skin: Int) {
    val round = shape == Shape.Round
    val edge = if (round) CircleShape else RoundedCornerShape(if (shape == Shape.Tiny) 2.dp else 16.dp)
    Box(
        Modifier
            .size(shape.wide.dp, shape.high.dp)
            .border(1.dp, Skins.all[skin].colors.outline, edge)
            .clip(edge)
            .testTag("screen"),
    ) {
        key(example, shape) {
            // A phone has a keyboard. The others show the one of the kit.
            ArxStage(skin = Skins.all[skin], round = round, systemKeyboard = shape == Shape.Tall, takesFocus = false) { example.show() }
        }
    }
}
