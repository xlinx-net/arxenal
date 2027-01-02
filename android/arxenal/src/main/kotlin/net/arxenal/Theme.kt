package net.arxenal

import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.min
import net.arxenal.math.Colour
import kotlinx.serialization.json.JsonObject
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

/** A colour, and what is written on it. */
@Immutable
public data class Role(val color: Color, val on: Color)

/** The colours of a skin by what they are for. */
@Immutable
public data class Colors(
    /** Behind everything. */
    val background: Role,
    /** Cards and lists on it. */
    val surface: Role,
    /** Controls, and what lies on a surface. */
    val raised: Role,
    /** What matters most. */
    val primary: Role,
    /** What went well. */
    val success: Role,
    /** What needs care. */
    val warning: Role,
    /** What went wrong, or can't be undone. */
    val danger: Role,
    /** Text of less importance, on background and surface. */
    val muted: Color,
    /** Borders and dividers. */
    val outline: Color,
    /** What the dial is on. */
    val focus: Color,
)

/** How boxes are drawn. */
public enum class Surface {
    /** Filled, nothing else. */
    Flat,

    /** A thin border, no fill. */
    Hairline,

    /** A thin border and a soft shadow that never moves. */
    Paper,

    /** A thick lower edge, which a press pushes in. */
    Chunky,

    /** A thin border that shines when it matters. */
    Glow,

    /** One bit: black, white and patterns of both. */
    Ink,
}

/** How the tracks of sliders and progress are drawn. */
public enum class Track { Solid, Thin, Segments, Hatched }

/** What is dragged on a track. */
public enum class Thumb { Round, Ring, Bar, Square }

/** The mark on what the dial would press. */
public enum class FocusMark { Ring, Corners, Glow }

/** How the states of any control show. */
@Immutable
public data class States(
    /** The mark on what the dial would press. */
    val focus: FocusMark,
    /** What the dial holds is also filled softly. */
    val heldFills: Boolean,
    /** Percent toward the text's colour under a finger. */
    val pressedMix: Int,
    /** Percent of opacity when disabled. 0 draws a pattern over it instead. */
    val disabledOpacity: Int,
)

/** How long things move, in milliseconds. 0 is at once. */
@Immutable
public data class Motion(
    /** Presses and switches. */
    val quick: Int,
    /** Values and the focus. */
    val normal: Int,
    /** What comes and goes over the screen. */
    val slow: Int,
    /** Goes a little too far and comes back. */
    val springy: Boolean,
)

/** A colour for each [Tone]. */
@Immutable
public data class Tones(val primary: Color, val neutral: Color, val success: Color, val warning: Color, val danger: Color) {
    /** That of one tone. */
    public operator fun get(tone: Tone): Color = when (tone) {
        Tone.Primary -> primary
        Tone.Neutral -> neutral
        Tone.Success -> success
        Tone.Warning -> warning
        Tone.Danger -> danger
    }
}

/** How a box is drawn. What there is none of is [Color.Unspecified]. */
@Immutable
public data class Look(
    /** What it is filled with. */
    val fill: Color,
    /** Text and icons on it. */
    val ink: Color,
    /** Its border, as thick as the stroke of the skin. */
    val line: Color,
    /** Its lower edge, which a press pushes in. */
    val edge: Color = Color.Unspecified,
)

/** How a control is drawn in each of its states. A disabled one is also drawn with [States.disabledOpacity]. */
@Immutable
public data class Looks(val normal: Look, val pressed: Look, val disabled: Look)

/** The colours of a row in a list. */
@Immutable
public data class RowInks(
    /** Its label. */
    val text: Color,
    /** The label of something dangerous. */
    val danger: Color,
    /** What is below the label. */
    val detail: Color,
    /** The mark of the one that is chosen. */
    val chosen: Color,
    /** Its icon. */
    val icons: Tones,
)

/** A list that turns behind a window. Its rows fade from [beside] to [farthest] the further they are from it. */
@Immutable
public data class ListLooks(
    /** The window in the middle. */
    val window: Look,
    /** The row in the window. */
    val inside: RowInks,
    /** A row right beside it. */
    val beside: RowInks,
    /** A row at the edge of the screen. */
    val farthest: RowInks,
)

/** A few values that turn behind a window. */
@Immutable
public data class WheelLook(
    /** The window in the middle: filled, or a line above and below it. The ink is that of the row in it. */
    val window: Look,
    /** The row beside it, where three show. */
    val next: Color,
    /** A row at its edge. */
    val farthest: Color,
    /** Those of a row beside the window at equal distances: the first at the window, the last at the edge. */
    val fading: List<Color>,
)

/** An alert in one tone. */
@Immutable
public data class AlertLook(
    /** Its box. The ink is that of its icon. */
    val box: Look,
    /** Its first line. */
    val title: Color,
    /** The lines below that. */
    val text: Color,
    /** Its cross. */
    val close: Color,
)

/** What a filled box throws on what is behind it. */
@Immutable
public data class Shade(
    /** Its colour. Left out, it is that of the box, and only for a solid control that isn't neutral. */
    val color: Color,
    /** How strong it is. */
    val percent: Int,
    /** How far it fades. */
    val width: Int,
    /** How far it is moved down. */
    val down: Int,
)

/** What shines around the mark of the dial. Sizes are those on a screen of 466 dp. */
@Immutable
public data class FocusGlow(
    /** Its colour. */
    val color: Color,
    /** How strong it is. */
    val percent: Int,
    /** How far it fades. */
    val width: Int,
    /** How wide the line in it is. */
    val line: Int,
    /** How strong it is while the dial holds something. */
    val percentHeld: Int,
    /** How far it fades then. */
    val widthHeld: Int,
    /** How wide the line is then. */
    val lineHeld: Int,
)

/** The shadow under what is dragged on a track. */
@Immutable
public data class ThumbShade(
    /** Its colour. */
    val color: Color,
    /** How strong it is. */
    val percent: Int,
    /** How far it is moved down. */
    val down: Int,
)

/** What shines above the line under the chosen tab, in the colour of that line. */
@Immutable
public data class TabShine(
    /** How strong it is. */
    val percent: Int,
    /** How high it is. */
    val height: Int,
)

/** What a horizon is drawn with. */
@Immutable
public data class HorizonLook(
    /** Above the edge. */
    val sky: Color,
    /** Below it. */
    val ground: Color,
    /** The lines of pitch on the sky. */
    val onSky: Color,
    /** Those on the ground. */
    val onGround: Color,
    /** What it is on, which stays in the middle. */
    val wings: Color,
)

/** What a dial without ends is turned by: a knob, whose [ink][Look.ink] is its notch. */
@Immutable
public data class KnobLook(
    /** What it is filled with. */
    val fill: Color,
    /** The notch, and what is written on it. */
    val ink: Color,
    /** Its edge. */
    val line: Color,
)

/** What a fader is held by. */
@Immutable
public data class CapLook(
    /** What it is filled with. */
    val fill: Color,
    /** Its edge. */
    val edge: Color,
    /** What runs across its middle. */
    val line: Color,
)

/** How a lit pad is drawn. */
@Immutable
public data class CellLook(
    /** Its light. Off, it has none. */
    val fill: Color,
    /** Its edge. */
    val line: Color,
    /** How much, along its lower edge. */
    val bar: Color,
    /** What is left of that. */
    val rest: Color,
    /** Its label. */
    val ink: Color,
    /** Its second edge while somebody holds it, which is seen on its light. */
    val ring: Color,
)

/** Lit pads: one that is off, and one that is on in each [Tone], from the least amount to all of it at equal distances. */
@Immutable
public data class CellLooks(val off: CellLook, val on: List<List<CellLook>>)

/** What the keys of a piano are drawn with. A white key is white in every skin. */
@Immutable
public data class KeyLook(
    /** A white key. */
    val white: Color,
    /** A black one. */
    val black: Color,
    /** Between them. */
    val line: Color,
    /** One that sounds, or is held. */
    val down: Color,
    /** The dot on a white one that is in the scale. */
    val markWhite: Color,
    /** The same on a black one. */
    val markBlack: Color,
    /** The name on a white one. */
    val inkWhite: Color,
    /** The name on one that sounds. */
    val inkDown: Color,
    /** A white one beyond the notes that there are. */
    val goneWhite: Color,
    /** The same for a black one. */
    val goneBlack: Color,
)

/** What playing cards are drawn with. A face is light in every skin, and the two colours of the suits are far enough from it to be told apart. */
@Immutable
public data class CardColors(
    /** Its front. */
    val face: Color,
    /** Its edge. */
    val line: Color,
    /** Spades and clubs. */
    val black: Color,
    /** Hearts and diamonds. */
    val red: Color,
    /** Its back. */
    val back: Color,
    /** The pattern on that. */
    val backMark: Color,
    /** The line around a place where a card can lie. */
    val place: Color,
)

/** The colours of a skin that are the same whatever is behind them. */
@Immutable
public data class Anywhere(
    /** Over what is behind something open. */
    val scrim: Color,
    /** How much of that. */
    val scrimPercent: Int,
    /** A toast. */
    val toast: Look,
    /** What can be pressed in it. */
    val toastAction: Color,
    /** The icon in it. */
    val toastIcons: Tones,
    /** A few words about a control. */
    val hint: Look,
    /** A switch that is on. The ink is that of what moves in it. */
    val switchOn: Look,
    /** A switch that is off. */
    val switchOff: Look,
    /** Where the song is, on a ring in the primary colour. */
    val positionHandle: Color,
    /** What is still loading goes from this colour... */
    val skeletonFrom: Color,
    /** ... to this one, and back. */
    val skeletonTo: Color,
    /** What filled boxes throw on what is behind them, if they do. */
    val shade: Shade?,
    /** What shines around the mark of the dial, if something does. */
    val focusGlow: FocusGlow?,
    /** The shadow under what is dragged on a track, if it has one. */
    val thumbShade: ThumbShade?,
    /** What shines above the line under the chosen tab, if something does. */
    val tabShine: TabShine?,
)

/** All colours on one of the grounds of a skin: its background, its surface, or what is raised. */
@Immutable
public data class Ground(
    /** What is behind. */
    val color: Color,
    /** Text on it. */
    val text: Color,
    /** Text of less importance. */
    val muted: Color,
    /** Text in the colour of a tone. */
    val words: Tones,
    /** Icons, dots, lines and frames in the colour of a tone. */
    val marks: Tones,
    /** A line that has to be seen, such as around an empty checkbox. */
    val outline: Color,
    /** One that is seen, but matters less, such as around a colour. */
    val outlineFaint: Color,
    /** One that only joins things, such as the moments of a timeline. */
    val outlineFaintest: Color,
    /** Between rows. */
    val dividingLine: Color,
    /** Around the colour in the middle of a colour picker. */
    val pickerLine: Color,
    /** The mark of the dial. */
    val focus: Color,
    /** Behind what the dial holds. */
    val heldFill: Color,
    /** A row under a finger. */
    val rowPressed: Color,
    /** One of several choices under a finger. */
    val lightlyPressed: Color,
    /** A card on it. */
    val card: Look,
    /** A card under a finger. */
    val cardPressed: Color,
    /** A list on it. */
    val list: ListLooks,
    /** A wheel on it. */
    val wheel: WheelLook,
    /** An alert on it, for each [Tone]. */
    val alerts: List<AlertLook>,
    /** An avatar on it, for each [Tone]. */
    val avatars: List<Look>,
    /** What is there in place of a cover. */
    val art: Look,
    /** The bars of a sparkline but the last. */
    val pastBars: Tones,
    /** What is below the line of a chart. */
    val areas: Tones,
    /** The plus of a number that is at its end. */
    val noFurther: Color,
    /** Buttons and the like: for each [Variant] all of each [Tone]. */
    val controls: List<Looks>,
    /** What the bubble of a level moves on. */
    val levelFill: Color,
    /** The same while it is level. */
    val levelFillGood: Color,
    /** A horizon on it. */
    val horizon: HorizonLook,
    /** What counts as near before a sensor for distance. [Color.Unspecified] where there are only two colours: there is a line at its end. */
    val nearArea: Color,
    /** The icon of somebody who is there, on the colour for success. */
    val presenceIcon: Color,
    /** Of a donut and a usage bar, in order: five tones, and the same ones paler. */
    val shares: List<Color>,
    /** What a dial without ends is turned by. */
    val knob: KnobLook,
    /** Lit pads on it. */
    val pads: CellLooks,
    /** The keys of a piano on it. */
    val keys: KeyLook,
    /** Around what waits to be given a control. */
    val learning: Color,
    /** What a fader on it is held by, for each [Tone]. Either what it is filled with or its edge is seen on this ground. */
    val faderCaps: List<CapLook>,
    /** Playing cards on it. */
    val cards: CardColors,
) {
    /** How a control on it is drawn. */
    public fun control(variant: Variant, tone: Tone): Looks = controls[variant.ordinal * Tone.entries.size + tone.ordinal]

    // For who asked the system for more contrast: cases/system.json of the catalogue
    internal fun stronger(): Ground {
        fun lined(look: Look) = if (look.fill == Color.Unspecified) look else look.copy(line = outline)
        return copy(
            muted = text,
            noFurther = muted,
            outlineFaint = outline,
            outlineFaintest = outline,
            dividingLine = outline,
            pickerLine = outline,
            card = lined(card),
            pads = pads.copy(off = pads.off.copy(line = outline)),
            controls = controls.mapIndexed { i, one ->
                val solid = i / Tone.entries.size == Variant.Solid.ordinal
                if (solid && i % Tone.entries.size != Tone.Neutral.ordinal) one else Looks(lined(one.normal), lined(one.pressed), lined(one.disabled))
            },
        )
    }
}

/**
 * What everything looks like. Its colours are given with all that the kit makes of them, as [grounds]: another skin with
 * other colours needs those too. Sizes are those on a screen of 466 dp; smaller ones
 * scale them down.
 */
@Immutable
public data class Skin(
    /** What it is called in data. */
    val id: String,
    /** What people call it. */
    val name: String,
    /** Its colours. */
    val colors: Colors,
    /** How boxes are drawn. */
    val surface: Surface,
    /** How tracks are drawn. */
    val track: Track,
    /** What is dragged on a track. */
    val thumb: Thumb,
    /** How states show. */
    val states: States,
    /** Corners of controls, in percent of a full pill. */
    val controlRound: Int,
    /** Corners of cards and dialogs. */
    val cardRadius: Int,
    /** Borders and icons. */
    val stroke: Int,
    /** How wide tracks are. */
    val trackWidth: Int,
    /** Height of controls in percent. Below 100 is tighter. */
    val density: Int,
    /** Small labels are in capitals. */
    val capitals: Boolean,
    /** How long things move. */
    val motion: Motion,
    /** It is for displays that are only black and white. */
    val oneBit: Boolean,
    /** The part of a track that isn't reached. */
    val trackEmpty: Color,
    /** The colours that are the same on everything. */
    val anywhere: Anywhere,
    /** The colours on its background, on its surface, and on what is raised. */
    val grounds: List<Ground>,
) {
    init {
        require(grounds.take(2).map { it.color } == listOf(colors.background.color, colors.surface.color)) {
            "The grounds of $name aren't those of its background and its surface"
        }
    }

    /** Whether its page is dark: white reads better on it than black. */
    public val isDark: Boolean get() = contrast(Color.White, colors.background.color) >= contrast(Color.Black, colors.background.color)

    // What is behind something is always one of them
    internal fun on(behind: Color): Ground = grounds.find { it.color == behind } ?: grounds.first()

    public companion object {
        /**
         * All skins in the text of a file, such as the one that `arxenal-skin make` writes, or one skin by itself. It has the form of `skins.json` in the
         * catalogue, with all that is derived from the colours.
         *
         * @throws IllegalArgumentException if it isn't one, or if something is missing or makes no sense. It says what.
         */
        public fun allFrom(text: String): List<Skin> = readSkins(text)

        /** One skin of such a file: an item of its `skins`. */
        public fun from(data: JsonObject): Skin = readSkin(data)
    }
}

/** Of several skins, such as the dark and the light form of one, the first that is as dark or as light as the system, or else the first. */
public fun List<Skin>.fit(dark: Boolean): Skin = find { it.isDark == dark } ?: first()

/** How large a control is. */
public enum class Size { Small, Medium, Large }

/** How strongly something is drawn. */
public enum class Variant { Solid, Soft, Outline, Ghost }

/** What something is about, as a colour. */
public enum class Tone { Primary, Neutral, Success, Warning, Danger }

/** Where text is in its place. */
public enum class Align { Left, Center, Right }

/** What people use the screen with. */
public enum class Input {
    /** Fingers, and a dial or keys where there are any. */
    TouchAndDial,

    /** Only a dial or keys. Touches do nothing. */
    DialOnly,
}

/** What is turned where somebody uses a [Stage]. */
public enum class DialKind {
    /** One that can be pressed as well. */
    Knob,

    /** One that can only be turned. */
    KnobWithoutASwitch,

    /** That of a watch, whose button belongs to the system. */
    Crown,

    /** The ring around a watch. */
    Bezel,

    /** One of these two, as nobody can ask a watch which it has. */
    CrownOrBezel,

    /** That of a mouse, which is pressed as a button. */
    WheelOfAMouse,

    /** The keys of a keyboard or a D-pad. */
    ArrowKeys,

    /**
     * There is nothing to turn, as on a phone. A touch still gives the focus and holds, for a screen reader and for keys, and nothing shows that. The first key shows it and goes on from there, and
     * the next touch takes the mark away. Nothing waits for a dial either: what would take a second tap opens with the first, and [Stage.back] closes what is open in one go.
     */
    None,
    ;

    // It can't be pressed, so a tap beside all controls does that
    internal val turnsOnly: Boolean get() = Sizes.DIAL_KINDS.getValue(name.replace(Regex("(?<=.)(?=[A-Z])"), "_").lowercase())
}

/** How wide a component is. */
@Immutable
public class Width private constructor(internal val dp: Dp?, private val word: String) {
    public companion object {
        /** As wide as what is in it. */
        public val Natural: Width = Width(null, "natural")

        /** As wide as what it is in. */
        public val Fill: Width = Width(null, "fill")

        /** Exactly this wide. */
        public fun of(width: Dp): Width = Width(width, "")
    }

    override fun equals(other: Any?): Boolean = other is Width && other.dp == dp && other.word == word

    override fun hashCode(): Int = 31 * dp.hashCode() + word.hashCode()

    override fun toString(): String = dp?.toString() ?: word
}

/** The size and shape of the screen, and what it can do. */
@Immutable
public data class Metrics(
    /** How wide the stage is. */
    val width: Dp,
    /** How high the stage is. */
    val height: Dp,
    /** The display is a circle. */
    val round: Boolean = false,
    /** Touch, or a dial only. */
    val input: Input = Input.TouchAndDial,
    /** Whether anything moves. Off for slow displays, or for a person who doesn't want it. */
    val animate: Boolean = true,
    /** What the system draws over at the top, such as a status bar. */
    val insetTop: Dp = 0.dp,
    /** What the system draws over at the bottom. */
    val insetBottom: Dp = 0.dp,
    /** What there is beside the stage at the left, such as a cutout in landscape: nothing is on it, but what covers the stage covers it, too. */
    val insetLeft: Dp = 0.dp,
    /** The same at the right. */
    val insetRight: Dp = 0.dp,
    /**
     * How large the screen is that has the page on it, where the stage is a part of a page and no small screen: one control among others, which an app draws itself. All sizes are those of that
     * screen then, and only the width and the height above are the stage's own. Null: it is a screen by itself.
     */
    val page: DpSize? = null,
    /** The person asked the system for more contrast: what is written faintly is as strong as the rest, each line is as strong as one that has to be seen, and what was only filled has one. */
    val moreContrast: Boolean = false,
) {
    internal val wide: Float = width.value
    internal val high: Float = height.value
    internal val top: Float = insetTop.value
    internal val bottom: Float = insetBottom.value
    private val side = (page?.run { min(this.width, this.height) } ?: min(width, height)).value

    /** Such as 128 x 64: less around things, and fewer words. */
    public val tiny: Boolean = side < Sizes.TINY_BELOW

    // How high a row of a tiny screen is, which its controls come from
    private val row = floor(side * Sizes.TINY_ROW_PERCENT / 100).coerceIn(Sizes.TINY_ROW_LEAST, Sizes.TINY_ROW_MOST)

    // Controls on a tablet are for the same fingers as on a panel, so they stop growing with the largest of the catalogue
    internal val scale: Float = min(side / Sizes.DESIGNED_FOR, Sizes.LARGEST_SCALE)

    // Nothing is scaled on a tiny screen. All others have the sizes of the one that everything is designed for, by scale.
    private val sizes = if (tiny) Sizes.tiny else Sizes.designed
    internal val gap: Float = scaled(sizes.gap)
    internal val pad: Float = scaled(sizes.pad)
    internal val thumb: Float = scaled(sizes.thumb)

    /** How wide the column of a page is, so that its rows are whole over most of a round screen. */
    public val column: Dp = (if (round) floor(side * Sizes.ROUND_COLUMN + 0.5f) else wide - 2 * (if (tiny) Sizes.TINY_BESIDE_COLUMN else pad)).dp

    // Each is whole by itself, before anything is worked out from it, and never 0 for something that is there
    internal fun px(at466: Float): Float = if (at466 <= 0) 0f else max(1f, floor(at466 * scale + 0.5f))

    internal fun px(at466: Int): Float = px(at466.toFloat())

    private fun scaled(size: Float) = if (tiny) size else px(size)

    internal fun control(size: Size): Float = sizes.control[size.ordinal].let { if (tiny) row + it else px(it) }

    internal fun icon(size: Size): Float = scaled(sizes.icon[size.ordinal])

    // The width that can be seen in all rows between these two
    internal fun freeWidth(from: Float, to: Float): Float {
        if (!round) return wide
        val r = side / 2
        val far = max(abs(from - high / 2), abs(to - high / 2))
        return if (far >= r) 0f else 2 * sqrt(r * r - far * far)
    }
}

/** The letters. Sizes are in sp on a screen of 466 dp, and follow both the screen and what a person set for text. */
@Immutable
public data class Fonts(
    /** The font of all text. */
    val family: FontFamily = FontFamily.Default,
    /** Details and small labels. */
    val small: Float = Sizes.TEXT_SMALL,
    /** Most text. */
    val text: Float = Sizes.TEXT_TEXT,
    /** Titles, and numbers in their place. */
    val title: Float = Sizes.TEXT_TITLE,
    /** Large numbers. */
    val display: Float = Sizes.TEXT_DISPLAY,
    /** The font of code, whose letters are all equally wide. It has the size of small labels. */
    val mono: FontFamily = FontFamily.Monospace,
)

internal const val DETAIL_LINES = 2

// A name has two lines at most. A value that is below it has as many as it needs, so that nothing of it is lost
internal const val NAME_LINES = 2
internal const val VALUE_LINES = 20
internal const val MESSAGE_LINES = 6

/** All that decides how things look: a skin, a screen, and letters. */
@Immutable
internal class Theme(val skin: Skin, val metrics: Metrics, val small: Face, val text: Face, val title: Face, val display: Face, val mono: Face = small) {
    val colors: Colors get() = skin.colors
    val tiny: Boolean get() = metrics.tiny
    val round: Boolean get() = metrics.round
    val stroke: Float = px(skin.stroke)
    val line: Float = if (tiny) Sizes.TINY_BORDER else stroke
    val cardRadius: Float = if (tiny) (if (skin.cardRadius > 0) 2f else 0f) else px(skin.cardRadius)
    val wordsGap: Float = if (tiny) Sizes.TINY_WORDS_GAP else metrics.px(Sizes.WORDS_GAP)
    val body: Face get() = if (tiny) small else text
    val trackWidth: Float = if (tiny) Sizes.TINY_TRACK_WIDTH else px(skin.trackWidth)
    val iconGap: Float = if (tiny) 3f else px(10)
    val edge: Float = if (skin.surface == Surface.Chunky && !tiny) px(6) else 0f
    val quick: Int get() = if (metrics.animate) skin.motion.quick else 0
    val normal: Int get() = if (metrics.animate) skin.motion.normal else 0
    val slow: Int get() = if (metrics.animate) skin.motion.slow else 0
    val outlined: Boolean get() = skin.surface == Surface.Hairline || skin.surface == Surface.Glow || skin.oneBit

    fun px(at466: Int): Float = metrics.px(at466)

    // A size inside a component, which the catalogue has for both kinds of screens
    fun px(one: Measure): Float = if (tiny) one.tiny + if (one.andLetters) letters else 0f else metrics.px(one.pixels)

    // How much room a line of letters has on a tiny screen: a little more than its capitals are high
    private val letters: Float get() = max(Sizes.TINY_TEXT, small.cap)

    // A row of letters, which a person may have made larger
    fun high(one: Measure, letters: Float): Float = if (tiny) px(one) else max(px(one), letters)

    // Whole, as all sizes are, and never lower than its words, which a person may have made larger
    fun control(size: Size): Float =
        max(floor(metrics.control(size) * skin.density / 100), if (tiny) 0f else (if (size == Size.Small) small else text).cap * 2.3f)

    fun icon(size: Size): Float = metrics.icon(size)

    fun controlRadius(height: Float): Float = height * skin.controlRound / 200

    fun tone(tone: Tone): Role = when (tone) {
        Tone.Primary -> colors.primary
        Tone.Success -> colors.success
        Tone.Warning -> colors.warning
        Tone.Danger -> colors.danger
        Tone.Neutral -> colors.raised
    }

    // Made once, as everything that is drawn asks for one
    private val strong: Map<Color, Ground> by lazy { skin.grounds.associate { it.color to it.stronger() } }

    fun on(behind: Color): Ground = skin.on(behind).let { if (metrics.moreContrast) strong[it.color] ?: it else it }

    // What is said beside a label or below a control, in the colour for what matters less
    val nowLine: Float get() = high(Sizes.formNowLine, small.cap * 1.9f)

    fun caps(text: String): String = if (skin.capitals) text.uppercase() else text
}

// The kit's arithmetic has colours as numbers
internal val Color.rgb: Int get() = toArgb() and 0xFFFFFF
internal val Int.color: Color get() = Color(0xFF000000 or toLong())

// On its way to another colour: for what moves, and for the few pictures that the skins have no colours for (a horizon, the sixth part of a whole)
internal fun Color.toward(to: Color, share: Float): Color {
    fun part(from: Float, end: Float) = from + (end - from) * share.coerceIn(0f, 1f)
    return Color(part(red, to.red), part(green, to.green), part(blue, to.blue))
}

/** How far apart two colours are by WCAG's measure, from 1 to 21. Text needs 4.5. */
public fun contrast(a: Color, b: Color): Float = Colour.contrast(a.rgb, b.rgb)

/** The first pair of colours of [skin] that is hard to read, or null. For the tests of your own skins. */
public fun hardToRead(skin: Skin): String? {
    val c = skin.colors
    fun hard(a: Color, b: Color, atLeast: Float = 4.5f) = contrast(a, b) < atLeast
    return when {
        hard(c.background.on, c.background.color) -> "background"
        hard(c.surface.on, c.surface.color) -> "surface"
        hard(c.background.on, c.surface.color) -> "background's text on surface"
        hard(c.background.on, c.raised.color) -> "background's text on raised"
        hard(c.raised.on, c.raised.color) -> "raised"
        hard(c.primary.on, c.primary.color) -> "primary"
        hard(c.success.on, c.success.color) -> "success"
        hard(c.warning.on, c.warning.color) -> "warning"
        hard(c.danger.on, c.danger.color) -> "danger"
        hard(c.muted, c.background.color) -> "muted on background"
        hard(c.muted, c.surface.color) -> "muted on surface"
        hard(c.focus, c.background.color, 3f) -> "focus"
        else -> null
    }
}
