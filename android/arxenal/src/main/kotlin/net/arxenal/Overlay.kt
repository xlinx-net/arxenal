package net.arxenal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalContext
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.currentCompositionLocalContext
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.width
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalAccessibilityManager
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Something over the screen. [Stage.show] shows it from code. */
@Stable
public abstract class Floating<O : Any> internal constructor(initial: O) : ComponentState<O>(initial) {
    private var told: (() -> Unit)? = null
    internal var toldToo: (() -> Unit)? = null

    // What opened it for its own use, if not the app. It closes when that can't be used any more
    internal var opener: Component? = null

    // Because a person did something here
    internal var askedFor = true

    // Those of where the app wrote it down, for what the app puts in it
    internal var locals: CompositionLocalContext? by mutableStateOf(null)
    internal var inside: (@Composable () -> Unit)? by mutableStateOf(null)

    // Its id as a context
    internal open val contextId: String get() = wantedId

    // The affordance that opened it for its own use, or empty
    internal open val owner: String get() = ""

    // By a tap beside it, or back
    internal open val canLeave: Boolean get() = true

    internal val enter = Tween(this, 0f)

    // From the left, -1, or from the right, 1. Otherwise it comes from a little below or above
    internal open val from: Float get() = 0f

    /** Sets what is called once it was closed, however that happened. */
    public fun onClosed(told: (() -> Unit)?) {
        this.told = told
    }

    /** Closes it. */
    public fun close() {
        val stage = stage ?: return
        if (this !in stage.floating) return
        stage.dismiss(this)
        gone()
    }

    // It isn't there any more, or never came
    internal fun gone() {
        val too = toldToo
        told?.invoke()
        closedToo?.invoke()
        too?.invoke()
    }

    // What its options say
    internal open val closedToo: (() -> Unit)? get() = null

    // It says something else now, so it is news again although a person closed it
    internal open fun isNews(last: O, now: O): Boolean = false

    internal open fun opening() = Unit

    internal open fun opened() {
        if (theme.normal <= 0) return
        enter.jump(1f)
        enter.go(0f, theme.normal, theme.skin.motion.springy && from == 0f)
    }

    // Where it goes on the stage, if it is this large
    internal abstract fun spot(size: Extent): Offset

    @Composable
    override fun Present(
        options: O,
        modifier: Modifier,
        reach: Reach,
        values: Values,
        content: (@Composable () -> Unit)?,
    ) {
        Show(this, options, null, content)
    }

    @Composable
    internal open fun Body() {
        Settled(this, 1f) { Place(this) }
    }

    @Composable
    internal fun Host() {
        val stage = LocalStage.current
        val body = @Composable { CompositionLocalProvider(LocalStage provides stage, LocalParent provides null) { Body() } }
        val from = locals
        if (from == null) body() else CompositionLocalProvider(from, body)
    }
}

// Puts one thing where it belongs on the stage. It comes in from a little below, or above.
@Composable
private fun Settled(one: Floating<*>, from: Float, content: @Composable () -> Unit) {
    Layout(content) { measurables, constraints ->
        val inside = measurables.first().measure(Constraints(maxWidth = constraints.maxWidth, maxHeight = constraints.maxHeight))
        val at = one.spot(Extent(inside.width / density, inside.height / density))
        layout(constraints.maxWidth, constraints.maxHeight) {
            (one as? Overlay<*>)?.panel = Box(at.x, at.y, inside.width / density, inside.height / density)
            val off = if (one.from == 0f) one.enter.now * one.theme.px(36) * from else 0f
            val beside = one.from * one.enter.now * inside.width
            inside.place((at.x * density + beside).roundToInt(), ((at.y + off) * density).roundToInt())
        }
    }
}

/** Something that covers the screen while it is open. What is under it can't be used, and isn't offered to others. */
@Stable
public abstract class Overlay<O : Any> internal constructor(initial: O) : Floating<O>(initial) {
    // Where what is on it is
    internal var panel = Box.None
    internal open val opaque: Boolean get() = false

    override fun measure(width: Float?): Extent = theme.metrics.let { Extent(it.wide, it.high) }

    override fun contentBox(width: Float): Box = measure(width).let { Box(0f, 0f, it.w, it.h) }

    override fun paint(pen: Pen) {
        // Also what the system has beside the stage
        val all = theme.metrics.run { Box(-insetLeft.value, 0f, wide + insetLeft.value + insetRight.value, tall) }
        if (opaque || theme.tiny) {
            pen.rect(all, 0f, theme.colors.background.color)
        } else {
            theme.skin.anywhere.run { pen.rect(all, 0f, scrim, scrimPercent) }
        }
    }

    override val isTouched: Boolean get() = true

    override fun takesTouch(x: Float, y: Float): Boolean = true

    internal open fun isOn(x: Float, y: Float): Boolean = panel.contains(x, y)

    override fun tapped(x: Float, y: Float) {
        if (isOn(x, y)) stage?.tappedBeside() else if (canLeave) close()
    }

    override fun voice(): Voice = Voice(label, pane = label.isNotEmpty())

    @Composable
    internal abstract fun Panel()

    @Composable
    override fun Body() {
        Place(this) { Settled(this, 1f) { Panel() } }
    }
}

// Shows something for as long as it is written down, or until it is closed
@Composable
private fun <O : Any> Show(one: Floating<O>, options: O, onClosed: (() -> Unit)?, content: (@Composable () -> Unit)? = null) {
    val stage = LocalStage.current
    val locals = currentCompositionLocalContext
    remember(one) {
        one.take(options)
        one.inside = content
        one.locals = locals
        true
    }
    SideEffect {
        val last = one.options
        one.take(options)
        if (one.isNews(last, options)) stage.show(one)
        one.toldToo = onClosed
        one.inside = content
        one.locals = locals
    }
    DisposableEffect(one, stage) {
        stage.show(one)
        onDispose { stage.dismiss(one) }
    }
}

// --- Dialog -----------------------------------------------------------------------------------------------------------

/** One of the answers of an [ArxDialog]. */
@Immutable
public data class ArxDialogButton(
    /** Its words. */
    val label: String = "",
    /** Danger for what can't be undone. */
    val tone: Tone = Tone.Primary,
    /** Its id. Made from its label if left out. */
    val id: String = "",
    /** Called when it was pressed. The dialog is closed by then. */
    val onPress: (() -> Unit)? = null,
)

/** What an [ArxDialog] is made from. */
@Immutable
public data class ArxDialogOptions(
    /** The question. */
    val title: String = "",
    /** What there is to know about it. */
    val text: String = "",
    /** Its id as a context. */
    val id: String = "dialog",
    /** Drawn above the title, if there is room. */
    val icon: Icon? = null,
    /** The colour of the icon. */
    val tone: Tone = Tone.Primary,
    /** The answers. The last one is the one to press, unless it is dangerous. */
    val buttons: List<ArxDialogButton> = emptyList(),
    /** Whether a tap beside it or back closes it. */
    val canLeave: Boolean = true,
    /** Called once it was closed, however that happened. A button is told after this. */
    val onClosed: (() -> Unit)? = null,
)

/** A question over the screen. Made with options, it can be given to [Stage.show]. */
@Stable
public class ArxDialogState() : Overlay<ArxDialogOptions>(ArxDialogOptions()) {
    private val picture = ArxAvatarState()
    private val question = ArxTextState()
    private val words = ArxTextState()
    private val card = ArxCardState()
    private var answers by mutableStateOf(emptyList<ArxButtonState>())
    private var ids = emptyList<String>()

    /** A dialog with these options. */
    public constructor(options: ArxDialogOptions) : this() {
        take(options)
    }

    override val closedToo: (() -> Unit)? get() = options.onClosed
    override val name: String get() = "dialog"
    override val wantedId: String get() = options.id
    override val canLeave: Boolean get() = options.canLeave
    override val parts: List<Component> get() = answers
    private val disc: Float get() = theme.metrics.wide / 2 - theme.px(12)
    private val round: Boolean get() = theme.round && !theme.tiny

    // A card would lose its corners on a round screen, so there the dialog is as round as the screen
    override val ground: Color? get() = if (round) theme.colors.surface.color else null

    override fun labelOf(options: ArxDialogOptions): String = options.title

    // Its text is read with its title when it opens
    override fun voice(): Voice =
        sentences(options.title, options.text).let { Voice(it, pane = it.isNotEmpty()) }

    override fun accept(last: ArxDialogOptions?, now: ArxDialogOptions) {
        // A button stays the one it was, wherever it is now, and so does the dial on it
        val before = ids.zip(answers).toMap()
        ids = unique(now.buttons.map { it.id.ifEmpty { idOf(it.label) } })
        val after = ids.map { before[it] ?: ArxButtonState() }
        val gone = answers.filter { it !in after }
        val moved = after != answers
        answers = after
        // Its words come first: they are what a new one is called by
        answers.forEachIndexed { i, one -> one.take(answer(i, one.options.width)) }
        if (moved) {
            stage?.takeIf { this in it.floating }?.let { stage ->
                gone.forEach(stage::remove)
                after.forEach { stage.add(it, this) }
                stage.arrange(after)
            }
        }
        picture.take(ArxAvatarOptions(icon = now.icon, size = Size.Small, tone = now.tone))
        question.take(ArxTextOptions(now.title, title = true, maxLines = 2))
        words.take(ArxTextOptions(now.text, muted = true))
    }

    private fun answer(i: Int, width: Width): ArxButtonOptions {
        val one = options.buttons[i]
        val leads = i == options.buttons.lastIndex
        return ArxButtonOptions(
            label = one.label,
            id = one.id,
            variant = if (leads) Variant.Solid else Variant.Soft,
            tone = if (one.tone == Tone.Primary && !leads) Tone.Neutral else one.tone,
            width = width,
            primary = leads && one.tone != Tone.Danger,
            onPress = {
                val after = options.buttons.getOrNull(i)?.onPress
                close()
                after?.invoke()
            },
        )
    }

    override fun opened() {
        super.opened()
        val first = answers.firstOrNull() ?: return
        stage?.focus(if (options.buttons.last().tone == Tone.Danger) first else answers.last())
    }

    override fun paint(pen: Pen) {
        super.paint(pen)
        if (!round) return
        val look = cardLook(theme, theme.colors.background.color).copy(deep = false, fill = theme.colors.surface.color)
        pen.box(Box(wide / 2 - disc, tall / 2 - disc, 2 * disc, 2 * disc), CIRCLE, look)
    }

    override fun isOn(x: Float, y: Float): Boolean {
        if (!round) return super.isOn(x, y)
        val dx = x - wide / 2
        val dy = y - tall / 2
        return dx * dx + dy * dy <= disc * disc
    }

    override fun spot(size: Extent): Offset = theme.metrics.let { Offset((it.wide - size.w) / 2, (it.high - size.h) / 2) }

    @Composable
    override fun Panel() {
        val t = theme
        val m = t.metrics
        val inner = if (round) m.wide * 0.58f else m.column.value - 2 * m.pad
        val gap = if (round) t.px(14) else if (t.tiny) 2f else t.px(16)
        // Beside each other if they fit
        val half = (inner - m.gap) / 2
        val spare = if (t.tiny) 4f else t.control(Size.Medium) * 0.5f
        val fits = answers.size == 2 && options.buttons.all { t.text.width(it.label) + spare <= half }
        val text = if (round) m.wide * 0.70f else inner
        val limit = (if (round) m.high * 0.70f else m.high - if (t.tiny) 0f else 2 * t.px(20)) -
            if (round) 0f else 2 * m.pad + t.edge
        val rows = if (fits) 1 else answers.size
        val high = t.control(Size.Medium) + t.edge
        // What doesn't fit: the picture first, then the end of the text
        var used = rows * (high + gap)
        if (options.title.isNotEmpty()) used += question.sized(this, text) + gap
        val all = if (options.text.isEmpty()) 0 else t.text.wrap(options.text, text, if (t.tiny) 2 else MESSAGE_LINES).size
        fun words(lines: Int) = if (lines == 0) 0f else t.text.height(lines) + t.text.cap * 0.75f + 1 + gap
        val shown = options.icon != null && !t.tiny && used + words(all) + t.control(Size.Small) <= limit
        val lines = (all downTo 1).firstOrNull { used + words(it) <= limit } ?: min(1, all)
        val column = @Composable {
            if (shown) Place(picture)
            if (options.title.isNotEmpty()) Place(question)
            if (all > 0) Place(this.words, ArxTextOptions(options.text, muted = true, maxLines = lines), Modifier)
            val buttons = @Composable {
                answers.forEachIndexed { i, one -> Place(one, answer(i, Width.of((if (fits) half else inner).dp)), Modifier) }
            }
            if (fits) Line(m.gap, content = buttons) else buttons()
        }
        if (round) {
            Stack(gap, Modifier.width(text.dp), column)
        } else {
            card.filled = true
            card.fixed = Width.of(if (t.tiny) m.column + 6.dp else m.column)
            Place(card, ArxCardOptions(id = "${options.id}-card"), Modifier) { Stack(gap, content = column) }
        }
    }
}

private fun ArxTextState.sized(on: Component, width: Float): Float {
    stage = on.stage
    return measure(width).h
}

/**
 * A question over the screen, with its answers as buttons. It is there for as long as it is written down, or until a
 * person closed it: then [onClosed] is called. [ArxDialogOptions] says what the other options do.
 */
@Composable
public fun ArxDialog(
    title: String = "",
    text: String = "",
    id: String = "dialog",
    icon: Icon? = null,
    tone: Tone = Tone.Primary,
    buttons: List<ArxDialogButton> = emptyList(),
    canLeave: Boolean = true,
    state: ArxDialogState = remember { ArxDialogState() },
    onClosed: (() -> Unit)? = null,
) {
    Show(state, ArxDialogOptions(title, text, id, icon, tone, buttons, canLeave, onClosed), null)
}

// --- Sheet ------------------------------------------------------------------------------------------------------------

/** What an [ArxSheet] is made from. */
@Immutable
public data class ArxSheetOptions(
    /** Drawn at its top. */
    val title: String = "",
    /** Its id as a context. */
    val id: String = "sheet",
    /** How high it is. 0 is 86% of a round screen, 76% of any other, and all of a tiny one. */
    val height: Dp = 0.dp,
    /** For a few things: they are in the middle of it. */
    val centered: Boolean = false,
    /** Called once it was closed, however that happened. */
    val onClosed: (() -> Unit)? = null,
)

/** Something that comes in from the bottom. Made with options and content, it can be given to [Stage.show]. */
@Stable
public class ArxSheetState() : Overlay<ArxSheetOptions>(ArxSheetOptions()) {
    private val page = ArxPageState()

    /** A sheet with these options and [content]. */
    public constructor(options: ArxSheetOptions, content: @Composable () -> Unit) : this() {
        take(options)
        inside = content
    }

    override val closedToo: (() -> Unit)? get() = options.onClosed
    override val name: String get() = "sheet"
    override val wantedId: String get() = options.id
    override val parts: List<Component> get() = listOf(page)

    // One that a component opens, with what is in it: that is there at once, so that the dial can be put on it
    internal constructor(options: ArxSheetOptions, made: List<Component>) : this() {
        page.made = made
        take(options)
        inside = { made.forEach { Place(it) } }
    }

    override fun labelOf(options: ArxSheetOptions): String = options.title

    private fun about(): ArxPageOptions {
        val m = theme.metrics
        val share = if (m.tiny) 1f else if (m.round) 0.86f else 0.76f
        val height = if (options.height > 0.dp) options.height else m.height * share
        return ArxPageOptions(options.title, centered = options.centered, height = height)
    }

    override fun opening(): Unit = page.take(about())

    override fun spot(size: Extent): Offset = theme.metrics.let { Offset((it.wide - size.w) / 2, it.high - size.h) }

    @Composable
    override fun Panel() {
        Place(page, about(), Modifier) { PageContent(page) { inside?.invoke() } }
    }
}

/**
 * Comes in from the bottom, with room for controls. It is there for as long as it is written down, or until a person
 * closed it: then [onClosed] is called. [ArxSheetOptions] says what the other options do.
 */
@Composable
public fun ArxSheet(
    title: String = "",
    id: String = "sheet",
    height: Dp = 0.dp,
    centered: Boolean = false,
    state: ArxSheetState = remember { ArxSheetState() },
    onClosed: (() -> Unit)? = null,
    content: @Composable () -> Unit,
) {
    Show(state, ArxSheetOptions(title, id, height, centered, onClosed), null, content)
}

// --- Popover ----------------------------------------------------------------------------------------------------------

/** What an [ArxPopover] is made from. */
@Immutable
public data class ArxPopoverOptions(
    /** The state of the component it is about, which has to be on the same stage. */
    val about: Component,
    /** How wide it is. 0 is 290 on a screen of 466, and as much smaller as the screen is. */
    val width: Dp = 0.dp,
    /** Called once it was closed, however that happened. */
    val onClosed: (() -> Unit)? = null,
)

// What a popover and a hint are about until they get their options
private fun nothing(): Component = ArxSpinnerState()

// Above something, or below it if there is no room, inside the screen
private fun beside(theme: Theme, about: Box, size: Extent, gap: Float): Pair<Offset, Boolean> {
    val m = theme.metrics
    val below = about.y - gap - size.h < max(m.top, if (m.round) theme.px(20) else 2f)
    val y = (if (below) about.bottom + gap else about.y - gap - size.h).coerceIn(0f, max(0f, m.high - size.h))
    val free = m.freeWidth(y, y + size.h)
    val edge = (m.wide - free) / 2 + if (m.tiny) 0f else theme.px(8)
    val x = (about.cx - size.w / 2).coerceIn(edge, max(edge, m.wide - edge - size.w))
    return Offset(if (m.wide - 2 * edge < size.w) (m.wide - size.w) / 2 else x, y) to below
}

private fun Stage.boxOf(one: Component): Box {
    val at = locate?.invoke(one, Offset.Zero) ?: return Box(metrics.wide / 2, metrics.high / 2, 0f, 0f)
    return Box(at.x, at.y, one.wide, one.tall)
}

/** A small card beside a component. Made with options and content, it can be given to [Stage.show]. */
@Stable
public class ArxPopoverState() : Overlay<ArxPopoverOptions>(ArxPopoverOptions(nothing())) {
    private val card = ArxCardState()

    /** A popover with these options and [content]. */
    public constructor(options: ArxPopoverOptions, content: @Composable () -> Unit) : this() {
        take(options)
        inside = content
    }

    override val closedToo: (() -> Unit)? get() = options.onClosed
    override val name: String get() = "popover"
    override val wantedId: String get() = options.about.id + "-more"

    override fun labelOf(options: ArxPopoverOptions): String = options.about.label

    override fun spot(size: Extent): Offset {
        val stage = stage ?: return Offset.Zero
        return beside(theme, stage.boxOf(options.about), size, theme.px(14)).first
    }

    @Composable
    override fun Panel() {
        val m = theme.metrics
        card.filled = true
        card.fixed = Width.of(if (options.width > 0.dp) options.width else if (m.tiny) m.column else theme.px(290).dp)
        Place(card, ArxCardOptions(id = options.about.id + "-card"), Modifier) { Stack(null) { inside?.invoke() } }
    }
}

/**
 * A small card above or below the component it is about. It is there for as long as it is written down, or until a person
 * closed it: then [onClosed] is called. [ArxPopoverOptions] says what the other options do.
 */
@Composable
public fun ArxPopover(
    about: Component,
    width: Dp = 0.dp,
    state: ArxPopoverState = remember { ArxPopoverState() },
    onClosed: (() -> Unit)? = null,
    content: @Composable () -> Unit,
) {
    Show(state, ArxPopoverOptions(about, width, onClosed), null, content)
}

// --- Chooser ----------------------------------------------------------------------------------------------------------

/** What an [ArxChooser] is made from. */
@Immutable
public data class ArxChooserOptions(
    /** Its id as a context. */
    val id: String = "",
    /** The id of the affordance that opened it for its own use. */
    val owner: String = "",
    /** What to choose from. Its `onPick` is called once it is closed, and its id is that of the chooser with `-list` after it. */
    val list: ArxListOptions = ArxListOptions(),
    /** In a circle in place of a list. */
    val radial: Boolean = false,
    /** Called once it was closed, however that happened. Then the one that was picked is told. */
    val onClosed: (() -> Unit)? = null,
)

/** The list that a select and a menu open. Made with options, it can be given to [Stage.show]. */
@Stable
public class ArxChooserState() : Overlay<ArxChooserOptions>(ArxChooserOptions()) {
    private val list = ArxListState()
    private val ring = ArxRadialState()

    // The field over the list that narrows it, and how that is made
    private var find: ArxSearchFieldState? = null
    private var finding: ((ArxListState) -> ArxSearchFieldOptions)? = null

    /** A chooser with these options. */
    public constructor(options: ArxChooserOptions) : this() {
        take(options)
    }

    internal constructor(options: ArxChooserOptions, finding: (ArxListState) -> ArxSearchFieldOptions) : this(options) {
        this.finding = finding
        find = ArxSearchFieldState().apply { take(finding(list), Values.Own) }
    }

    override val closedToo: (() -> Unit)? get() = options.onClosed
    override val name: String get() = "chooser"
    override val wantedId: String get() = options.id.ifEmpty { "chooser" }
    override val owner: String get() = options.owner
    override val opaque: Boolean get() = true
    override val parts: List<Component> get() = listOfNotNull(if (options.radial) ring else list, find)

    override fun labelOf(options: ArxChooserOptions): String = options.list.title

    override fun accept(last: ArxChooserOptions?, now: ArxChooserOptions) {
        val pick = { index: Int ->
            val after = options.list.onPick
            close()
            after?.invoke(index)
            Unit
        }
        if (now.radial) {
            val items = (0 until min(now.list.count, RADIAL_ITEMS)).map { now.list.item?.invoke(it) ?: ArxListItem() }
            ring.take(ArxRadialOptions(now.list.title, "$wantedId-ring", items, onPick = pick))
        } else {
            list.take(now.list.copy(id = "$wantedId-list", onPick = pick))
        }
    }

    override fun opened() {
        super.opened()
        if (!options.radial) stage?.focus(list, 0, true)
    }

    override fun spot(size: Extent): Offset = theme.metrics.let { Offset((it.wide - size.w) / 2, (it.high - size.h) / 2) }

    // The only one that is left, once somebody is done with the text
    internal fun pickTheOnlyOne() {
        if (list.count == 1) list.nextPart()
    }

    @Composable
    override fun Panel() {
        val find = find
        val finding = finding
        if (find == null || finding == null) return Place(if (options.radial) ring else list)
        Layout(
            content = {
                Place(list)
                Cover()
                find.Present(finding(list), Modifier, Reach(), Values.Own, null) // With the text field of the system in it
            },
        ) { measurables, constraints ->
            val (rows, cover, field) = measurables
            val t = theme
            val above = if (t.tiny) t.metrics.top else max(t.px(if (t.round) 26 else 10), t.metrics.top)
            val over = field.measure(Constraints(maxWidth = constraints.maxWidth))
            val top = (above * density).roundToInt()
            val under = cover.measure(Constraints.fixed(constraints.maxWidth, top + over.height + ((if (t.tiny) 1f else t.px(24)) * density).roundToInt()))
            val all = rows.measure(constraints)
            layout(constraints.maxWidth, constraints.maxHeight) {
                all.place((constraints.maxWidth - all.width) / 2, 0)
                under.place(0, 0)
                over.place((constraints.maxWidth - over.width) / 2, top)
            }
        }
    }

    // Under the field, so that rows neither show around it nor can be touched there
    @Composable
    private fun Cover() {
        val color = theme.colors.background.color
        val soft = if (theme.tiny || theme.skin.oneBit) 0f else theme.px(20)
        Frame(
            Modifier
                .pointerInput(this) {
                    awaitEachGesture {
                        awaitFirstDown().consume()
                        if (waitForUpOrCancellation() != null && stage?.metrics?.input == Input.TouchAndDial) stage?.tappedBeside()
                    }
                }
                .drawBehind {
                    val end = size.height - soft * density
                    drawRect(color, size = size.copy(height = end))
                    if (soft > 0) drawRect(Brush.verticalGradient(listOf(color, color.copy(alpha = 0f)), end, size.height), Offset(0f, end))
                },
        )
    }
}

/**
 * The list that [ArxSelect] and [ArxMenu] open, over the whole screen. Apps rarely need it. It is there for as long as it is
 * written down, or until a person closed it: then [onClosed] is called. [ArxChooserOptions] says what the others do.
 */
@Composable
public fun ArxChooser(
    list: ArxListOptions = ArxListOptions(),
    id: String = "",
    owner: String = "",
    radial: Boolean = false,
    state: ArxChooserState = remember { ArxChooserState() },
    onClosed: (() -> Unit)? = null,
) {
    Show(state, ArxChooserOptions(id, owner, list, radial, onClosed), null)
}

// --- Toast ------------------------------------------------------------------------------------------------------------

/** What an [ArxToast] is made from. */
@Immutable
public data class ArxToastOptions(
    /** What it says, in at most two lines. */
    val text: String = "",
    /** Left out, it is one that fits the tone, or none if that is neutral. */
    val icon: Icon? = null,
    /** What kind of news it is, as the colour of the icon. */
    val tone: Tone = Tone.Neutral,
    /** Something to do about it, such as "Undo". */
    val action: String = "",
    /** Called when that was pressed. */
    val onAction: (() -> Unit)? = null,
    /**
     * How long it stays, in milliseconds. Longer for a person who has set that for the device, and with something to do
     * about it for as long as that has the focus, or a finger on it.
     */
    val ms: Int = 3500,
    /**
     * While this is the same it is the same toast, also when it says something else. Made from the action if left out, and then it keeps
     * that when it gets another one.
     */
    val id: String = "",
)

// Goes away by itself
@Composable
private fun Fleeting(one: Floating<*>, ms: Int, said: Any, icon: Boolean, control: Boolean) {
    val people = LocalAccessibilityManager.current
    LaunchedEffect(one, ms, said) {
        delay(people?.calculateRecommendedTimeoutMillis(ms.toLong(), icon, true, control) ?: ms.toLong())
        // Not from under the dial: what has the focus stays until it is somewhere else
        if (one is ArxToastState && one.isUsed) one.over = true else one.close()
    }
}

/** A few words at the top. Made with options, it can be given to [Stage.show]. */
@Stable
public class ArxToastState() : Floating<ArxToastOptions>(ArxToastOptions()) {
    private var lines = emptyList<String>()

    /** A toast with these options. */
    public constructor(options: ArxToastOptions) : this() {
        take(options)
    }

    override val name: String get() = "toast"
    override val wantedId: String get() = options.id.ifEmpty { if (options.action.isEmpty()) "toast" else idOf(options.action) }
    override val stops: Int get() = if (options.action.isEmpty()) 0 else 1

    override fun labelOf(options: ArxToastOptions): String = options.action

    // Its time is over, or another one waits. It only stays for the dial, or for a finger
    internal var over = false

    // The dial or a finger is on what there is to press
    internal val isUsed: Boolean get() = stops > 0 && stage?.let { it.hasFocus(this) || it.isTouched(this) } ?: false

    // It was pressed, and the app hasn't had its say yet
    private var pressing = false

    private fun goesIfOver() {
        if (over && !pressing && !isUsed) close()
    }

    override fun left(): Unit = goesIfOver()

    override fun untouched(): Unit = goesIfOver()

    // What it says now, for whether that is something else. Then its time begins again
    private val saying: Any get() = listOf(options.text, options.action, options.icon, options.tone)

    /** It says something else from now on, with another action or none. It is the same one: it keeps its id and the focus, and its time begins again. */
    public fun set(options: ArxToastOptions) {
        over = false
        take(options)
    }

    override fun isNews(last: ArxToastOptions, now: ArxToastOptions): Boolean = last.text != now.text || last.action != now.action

    // A new one takes the place of the last
    override fun opening() {
        over = false
        stage?.let { stage -> stage.floating.filterIsInstance<ArxToastState>().forEach { it.close() } }
    }

    private val icon: Icon? get() = options.icon ?: if (options.tone == Tone.Neutral) null else options.tone.icon
    private val iconRoom: Float get() = if (icon == null) 0f else theme.icon(Size.Small) + theme.wordsGap * 2 / 3
    private val pad: Float get() = if (theme.tiny) 4f else theme.px(22)
    private val top: Float
        get() = theme.metrics.let { if (it.tiny) it.top else max(theme.px(if (it.round) 58 else 16), it.top + theme.px(8)) }

    override fun measure(width: Float?): Extent {
        val t = theme
        val face = t.small
        val ends = if (t.tiny) 3f else t.px(18)
        val action = if (options.action.isEmpty()) 0f else face.width(options.action) + t.wordsGap
        val free = t.metrics.freeWidth(top + t.px(10), top + 2 * ends + face.line + face.cap) - t.px(4)
        val most = min(free, t.metrics.column.value)
        lines = face.wrap(options.text, most - 2 * pad - iconRoom - action, 2)
        val words = lines.maxOfOrNull { face.width(it) + 1 } ?: 0f
        return Extent(words + 2 * pad + iconRoom + action, face.height(max(1, lines.size)) + 2 * ends)
    }

    override fun spot(size: Extent): Offset = Offset((theme.metrics.wide - size.w) / 2, top)

    override fun paint(pen: Pen) {
        val t = theme
        val colors = t.skin.anywhere
        val face = t.small
        // It has no edge that could be pushed in, but it does have a shadow
        val look = colors.toast.drawn(t)
        pen.box(bounds, min(t.controlRadius(tall), t.px(28)), look)
        icon?.let {
            val size = t.icon(Size.Small)
            pen.icon(it, pad + size / 2, tall / 2, size, colors.toastIcons[options.tone], 1.2f)
        }
        val high = face.height(lines.size)
        pen.lines(face, lines, Box(pad + iconRoom, (tall - high) / 2, wide, tall), Align.Left, look.ink)
        val action = Box(0f, 0f, wide - pad, tall)
        pen.text(face, options.action, action, Align.Right, colors.toastAction)
    }

    override val isTouched: Boolean get() = true

    override fun takesTouch(x: Float, y: Float): Boolean = true

    override fun activate(stop: Int) {
        val stage = stage ?: return
        if (this !in stage.floating || pressing || options.action.isEmpty()) return
        val before = saying
        pressing = true
        options.onAction?.invoke()
        // If that made it say something else it stays. What an app writes down shows once that was composed
        fun after() {
            pressing = false
            if (saying == before) close()
        }
        stage.scope?.launch {
            repeat(2) { withFrameNanos { } }
            after()
        } ?: after()
    }

    override fun tapped(x: Float, y: Float): Unit = if (options.action.isEmpty()) close() else activate(0)

    override fun describe(): List<Affordance> = if (stops > 0) listOf(about(Kind.Action)) else emptyList()

    override fun voice(): Voice = Voice(options.text, live = true)

    override fun voices(): List<Voice> = describe().map { one ->
        val words = theme.small.width(options.action) + pad
        voiceOf(one) { Box(max(0f, wide - words - pad), 0f, words + pad, tall) }
    }

    override fun perform(id: String, operation: Operation): Outcome = pressed(operation) { activate(0) }

    @Composable
    override fun Body() {
        Settled(this, -0.8f) { Place(this) }
        Fleeting(this, options.ms, saying, icon != null, options.action.isNotEmpty())
    }
}

/**
 * Says something at the top, and goes away by itself: then [onClosed] is called. A new one takes the place of the last,
 * but waits for one that the dial is on. If it says something else later, it shows again.
 * [ArxToastOptions] says what the other options do.
 */
@Composable
public fun ArxToast(
    text: String = "",
    icon: Icon? = null,
    tone: Tone = Tone.Neutral,
    action: String = "",
    ms: Int = 3500,
    id: String = "",
    state: ArxToastState = remember { ArxToastState() },
    onAction: (() -> Unit)? = null,
    onClosed: (() -> Unit)? = null,
) {
    Show(state, ArxToastOptions(text, icon, tone, action, onAction, ms, id), onClosed)
}

// --- Hint -------------------------------------------------------------------------------------------------------------

/** What an [ArxHint] is made from. */
@Immutable
public data class ArxHintOptions(
    /** The state of the component it is about, which has to be on the same stage. */
    val about: Component,
    /** The words, in one line. */
    val text: String,
    /** How long it stays, in milliseconds. Longer for a person who has set that for the device. */
    val ms: Int = 2500,
)

/** A few words about a component. Made with options, it can be given to [Stage.show]. */
@Stable
public class ArxHintState() : Floating<ArxHintOptions>(ArxHintOptions(nothing(), "")) {
    private var below by mutableStateOf(false)
    private var tip by mutableFloatStateOf(0f)

    /** A hint with these options. */
    public constructor(options: ArxHintOptions) : this() {
        take(options)
    }

    override val name: String get() = "hint"
    override val wantedId: String get() = "hint"

    override fun labelOf(options: ArxHintOptions): String = options.text

    override fun opened(): Unit = Unit

    override fun voice(): Voice = Voice(label, live = true)

    override fun measure(width: Float?): Extent {
        val t = theme
        val wide = t.small.width(label) + if (t.tiny) 6f else t.px(32)
        return Extent(min(wide, t.metrics.column.value), t.small.cap + if (t.tiny) 6f else t.px(26))
    }

    override fun spot(size: Extent): Offset {
        val about = stage?.boxOf(options.about) ?: return Offset.Zero
        val (at, under) = beside(theme, about, size, if (theme.tiny) 3f else theme.px(16))
        below = under
        tip = about.cx - at.x
        return at
    }

    override fun paint(pen: Pen) {
        // The other way around than the screen, so that it stands out without a shadow
        val t = theme
        val (fill, ink) = t.skin.anywhere.hint
        pen.rect(bounds, min(t.controlRadius(tall), t.px(16)), fill)
        val size = if (t.tiny) 2f else t.px(8)
        val x = tip.coerceIn(size * 3, max(size * 3, wide - size * 3))
        pen.tip(x, if (below) 0f else tall, size, if (below) -size else size, fill)
        pen.text(t.small, label, bounds, Align.Center, ink)
    }

    @Composable
    override fun Body() {
        super.Body()
        Fleeting(this, options.ms, options.text, false, false)
    }
}

/**
 * A few words about a control, for a moment: then [onClosed] is called. [ArxHintOptions] says what the other options do.
 */
@Composable
public fun ArxHint(
    about: Component,
    text: String,
    ms: Int = 2500,
    state: ArxHintState = remember { ArxHintState() },
    onClosed: (() -> Unit)? = null,
) {
    Show(state, ArxHintOptions(about, text, ms), onClosed)
}
