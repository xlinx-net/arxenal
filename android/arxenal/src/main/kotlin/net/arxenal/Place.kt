package net.arxenal

import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.ProvidableCompositionLocal
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Size as Area
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.ContentDrawScope
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.isSpecified
import androidx.compose.ui.input.pointer.PointerEvent
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerId
import androidx.compose.ui.input.pointer.PointerInputChange
import androidx.compose.ui.input.pointer.PointerInputScope
import androidx.compose.ui.input.pointer.PointerType
import androidx.compose.ui.input.pointer.changedToDown
import androidx.compose.ui.input.pointer.changedToUpIgnoreConsumed
import androidx.compose.ui.input.pointer.isSecondaryPressed
import androidx.compose.ui.input.pointer.isTertiaryPressed
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Measurable
import androidx.compose.ui.layout.Placeable
import androidx.compose.ui.layout.layoutId
import androidx.compose.ui.node.DrawModifierNode
import androidx.compose.ui.node.ModifierNodeElement
import androidx.compose.ui.node.ParentDataModifierNode
import androidx.compose.ui.node.TraversableNode
import androidx.compose.ui.platform.LocalViewConfiguration
import androidx.compose.ui.platform.ViewConfiguration
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.SemanticsPropertyReceiver
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.hintText
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.onLongClick
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selectableGroup
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.setText
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.semantics.toggleableState
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlinx.coroutines.CancellationException

/** The [Stage] that what is composed here is on. */
public val LocalStage: ProvidableCompositionLocal<Stage> = staticCompositionLocalOf {
    error("The kit's components have to be in a Stage { }")
}

internal val LocalParent = compositionLocalOf<Component?> { null }

internal const val WALK = "net.arxenal"

internal class ComponentNode(var one: Component) :
    Modifier.Node(), DrawModifierNode, TraversableNode, ParentDataModifierNode {
    override val traverseKey: Any get() = WALK

    override fun onAttach() {
        one.node = this
    }

    override fun onDetach() {
        if (one.node === this) one.node = null
    }

    fun change(to: Component) {
        if (one.node === this) one.node = null
        one = to
        if (isAttached) one.node = this
    }

    override fun Density.modifyParentData(parentData: Any?): Any = one

    override fun ContentDrawScope.draw() {
        if (one.away) return
        val stage = one.stage ?: return draw(Seen.All)
        val outer = stage.drawing
        // With a mark that somebody else gave it, or what it is in, it has no other
        val now = if (generateSequence(one) { it.parent }.any { it.givenMark != null }) Seen.Unheld else if (!stage.unseen || one.typedInto && stage.focused === one) Seen.All else if (one.touched) Seen.Unmarked else Seen.Unheld
        stage.drawing = now
        draw(now)
        stage.drawing = outer
    }

    private fun ContentDrawScope.draw(seen: Seen) {
        val theme = one.theme
        val pen = Pen(this, theme)
        val states = theme.skin.states
        val stop = one.focusedStop
        val marked = stop >= 0 && !one.marksFocus
        val heldFill = theme.on(one.behind).heldFill
        if (marked && one.held && heldFill.isSpecified) {
            val by = theme.focusReach / 2
            pen.rect(one.stopBox(stop).inset(-by), one.stopRadius(stop) + by, heldFill)
        }
        if (!one.enabled && states.disabledOpacity > 0) pen.opacity = states.disabledOpacity / 100f
        one.paint(pen)
        drawContent()
        one.paintAfter(pen)
        if (one is ArxValueState) formMarks(pen, theme)
        pen.opacity = 1f
        if (!one.enabled && one.parent?.enabled != false && states.disabledOpacity == 0) pen.veil(one.bounds) // What it is in has one over all of it
        if (marked) mark(pen, one.markOf(stop), one.held)
        one.givenMark?.let { mark(pen, it, one.givenHeld) }
        if (one.learning) learns(pen, theme)
    }

    private fun mark(pen: Pen, mark: PartMark, held: Boolean) {
        val theme = one.theme
        val box = mark.box
        val radius = mark.radius
        if (mark.onLight && theme.skin.oneBit) { // White in white is nothing
            val width = if (theme.tiny) 1f else theme.px(if (held) 4 else 2)
            val away = if (theme.tiny) 1f else theme.px(3)
            if (held || !theme.tiny) pen.frame(box.inset(-width - away), 0f, Color.Black, width) else pen.rect(Box(box.x, box.y - 2, box.w, 1f), 0f, Color.Black)
            return
        }
        // Where there is no room for it beside the component it lies on the edge of that, on all sides alike, so that none is cut off
        var by = 0f
        if (!theme.tiny && one.stage?.roomAround(one, box)?.let { it < theme.focusRoom(true) } == true) {
            by = theme.focusRoom(held)
            if (theme.skin.oneBit) { // With one colour that edge may have it already, so there it lies inside of it, on a dark line of its own
                val gap = theme.metrics.px(Sizes.FOCUS_GAP)
                pen.frame(box.inset(theme.line), max(0f, radius - theme.line), Color.Black, by + gap)
                by += theme.line + gap
            }
        }
        pen.focus(box.inset(by), max(0f, radius - by), held)
    }

    // It waits to be given a control: short lines around it, which are seen on something white as well where there is one colour only
    private fun learns(pen: Pen, theme: Theme) {
        val width = if (theme.tiny) 1f else theme.px(4)
        if (theme.skin.oneBit) pen.frame(one.bounds, 0f, Color.Black, width)
        pen.dashes(one.bounds, theme.on(one.behind).learning, width)
    }

    // What a form says about it: a dot at its corner, and what it is elsewhere below it
    private fun formMarks(pen: Pen, theme: Theme) {
        val on = theme.on(one.behind)
        val high = one.nowLine
        if (high > 0) {
            val pad = if (theme.tiny) 0f else min(theme.px(18), one.wide / 8)
            pen.text(theme.small, one.nowWords, Box(pad, one.tall, one.wide - 2 * pad, high), Align.Left, on.muted)
        }
        if (one.unsent && !one.saysNow) {
            val radius = theme.px(Sizes.formDot) / 2
            val at = if (theme.tiny) 1f else theme.px(3)
            pen.disc(at, at, radius + at, on.color)
            pen.disc(at, at, radius, on.marks.primary)
        }
    }
}

// The line below it for what it is elsewhere, which isn't part of its own size
private val Component.nowLine: Float get() = if (elsewhere.isEmpty() || !nowGoesBelow) 0f else theme.nowLine

// How far the mark of the focused control goes beyond it
internal val Theme.focusReach: Float
    get() = if (tiny) 2f else px(if (skin.states.focus == FocusMark.Glow) 18 else 10)

// How much of that its line takes, with the gap before it
internal fun Theme.focusRoom(held: Boolean): Float = metrics.px(Sizes.FOCUS_GAP) + metrics.px(if (held) Sizes.FOCUS_WIDTH_HELD else Sizes.FOCUS_WIDTH)

private data class ComponentElement(val one: Component) : ModifierNodeElement<ComponentNode>() {
    override fun create() = ComponentNode(one)

    override fun update(node: ComponentNode) = node.change(one)
}

private class Given(var reach: Reach, var before: Reach = reach)

// Puts a component on the screen, with what an app has given it
@Composable
internal fun <O : Any> Place(
    one: ComponentState<O>,
    options: O,
    modifier: Modifier,
    reach: Reach = Reach(),
    values: Values = Values.Said,
    content: (@Composable () -> Unit)? = null,
) {
    // After every change this is composed again, together with the app, which had its chance to answer. Then what it
    // says is so, also if that is the same as before.
    val revision = one.revision
    val given = remember(one) {
        one.take(options, values)
        // Only what is said, as a state may have been made with something else
        if (!reach.enabled) one.enabled = false
        if (reach.hidden) one.hidden = true
        if (reach.whyDisabled.isNotEmpty()) one.whyDisabled = reach.whyDisabled
        if (reach.learning) one.learning = true
        if (reach.called.isNotEmpty()) one.call(reach.called)
        Given(reach)
    }
    SideEffect {
        val last = given.reach
        one.ending = last.enabled && !reach.enabled || !last.hidden && reach.hidden
        val isLast = revision == one.revision
        one.take(options, values)
        if (isLast) one.hasAnswer()
        given.reach = reach
        given.before = last
        if (last.whyDisabled != reach.whyDisabled) one.whyDisabled = reach.whyDisabled
        if (last.enabled && !reach.enabled) one.enabled = false
        if (!last.hidden && reach.hidden) one.hidden = true
        if (last.learning != reach.learning) one.learning = reach.learning
        if (last.called != reach.called) one.call(reach.called)
        one.ending = false
    }
    Place(one, modifier, content)
    // What is in it was told by now, too: what the app says in the same go was so while it couldn't be used yet
    SideEffect {
        val last = given.before
        given.before = reach
        if (!last.enabled && reach.enabled) one.enabled = true
        if (last.hidden && !reach.hidden) one.hidden = false
    }
}

private enum class Slot { Content, Touch }

@Composable
internal fun Place(one: Component, modifier: Modifier = Modifier, content: (@Composable () -> Unit)? = null) {
    val stage = LocalStage.current
    val parent = LocalParent.current
    remember(one, stage, parent) {
        one.stage = stage
        one.parent = parent
        true
    }
    DisposableEffect(one, stage, parent) {
        stage.add(one, parent)
        onDispose { stage.remove(one) }
    }
    Notice(one, stage)
    val touch = if (stage.metrics.input == Input.TouchAndDial && one.isTouched) Modifier.pointerInput(one) { follow(one) } else Modifier
    val letsThrough = one.letsThrough
    val plain = LocalViewConfiguration.current
    val roomy = remember(plain, one) { Roomy(plain, one) }
    CompositionLocalProvider(LocalViewConfiguration provides roomy) { Laid(one, modifier, plain, content, if (letsThrough) Modifier else touch, if (letsThrough) touch else null) }
}

// It says how large a finger's area of one is: as large as the parts of it need, on all sides. Compose gives what lies beside two of them to the nearer one, and nothing of what is somebody else's
private class Roomy(private val plain: ViewConfiguration, private val one: Component) : ViewConfiguration by plain {
    override val minimumTouchTargetSize: DpSize
        get() {
            val least = plain.minimumTouchTargetSize
            if (one.theme.tiny || least == DpSize.Zero) return least // An app that wants none has none
            val (beside, above) = one.fingerBeside
            return DpSize((one.wide + 2 * beside).dp, (one.tall + one.nowLine + 2 * above).dp)
        }
}

@Composable
private fun Laid(one: Component, modifier: Modifier, plain: ViewConfiguration, content: (@Composable () -> Unit)?, touch: Modifier, onlyWhereDrawn: Modifier?) {
    Layout(
        content = {
            CompositionLocalProvider(LocalViewConfiguration provides plain) {
                if (content != null) {
                    CompositionLocalProvider(LocalParent provides one) {
                        Frame(Modifier.layoutId(Slot.Content), propagateMinConstraints = true) { content() }
                    }
                }
                Voices(one)
                if (onlyWhereDrawn != null) TouchedWhereDrawn(one, onlyWhereDrawn)
            }
        },
        modifier = modifier
            .semantics { if (!one.away) one.heard()?.let { speak(one, it) } }
            .then(ComponentElement(one))
            .then(touch),
    ) { measurables, constraints ->
        if (one.away) return@Layout layout(0, 0) {}
        val most = if (constraints.hasBoundedWidth) constraints.maxWidth / density else one.theme.metrics.column.value
        val width = when (val wanted = one.width) {
            Width.Fill -> most
            Width.Natural -> null
            else -> wanted.dp?.value
        }
        val inside = measurables.firstOrNull { it.layoutId == Slot.Content }
        val spot = if (inside == null) null else one.contentBox(width ?: most)
        val held = if (spot == null || !one.showsInside) {
            null
        } else {
            val w = (spot.w * density).roundToInt().coerceAtLeast(0)
            val limit = if (spot.h > 0) (spot.h * density).roundToInt() else Constraints.Infinity
            inside?.measure(Constraints.fitPrioritizingWidth(w, w, 0, limit))
        }
        one.contentTall = (held?.height ?: 0) / density
        val extent = one.measure(width)
        val w = if (one.goesBeyond) (extent.w * density).px() else constraints.constrainWidthTo(extent.w * density)
        val below = (one.nowLine * density).roundToInt()
        val h = max(constraints.minHeight - below, (extent.h * density).px()).coerceAtMost(max(0, constraints.maxHeight - below))
        one.wide = w / density
        one.tall = h / density
        one.laidOut()
        val voices = one.voices()
        val said = measurables.filter { it.layoutId is Int }.mapNotNull { measurable ->
            val box = voices.getOrNull(measurable.layoutId as Int)?.box?.invoke() ?: return@mapNotNull null
            measurable.measure(fixed((box.w * density).px(), (box.h * density).px())) to box
        }
        val touched = measurables.firstOrNull { it.layoutId == Slot.Touch }?.measure(fixed(w, h + below))
        layout(w, h + below) {
            touched?.place(0, 0)
            if (held != null && spot != null) held.place((spot.x * density).roundToInt(), (spot.y * density).roundToInt())
            said.forEach { (placeable, box) -> placeable.place((box.x * density).roundToInt(), (box.y * density).roundToInt()) }
        }
    }
}

// Nothing to see: what takes the fingers of one that lets others through. Compose looks for what is under a finger before anything hears of that, and goes on to what is behind only where nothing was found.
// A layer that is cut to a shape is found nowhere else. Nor is it found beside its edge, as something small would be
@Composable
private fun TouchedWhereDrawn(one: Component, touch: Modifier) {
    val plain = LocalViewConfiguration.current
    val exact = remember(plain) {
        object : ViewConfiguration by plain {
            override val minimumTouchTargetSize = DpSize.Zero
        }
    }
    CompositionLocalProvider(LocalViewConfiguration provides exact) {
        Frame(
            Modifier.layoutId(Slot.Touch)
                .graphicsLayer {
                    one.drawn(density) // What that goes by is what this goes by, too
                    clip = true
                    shape = object : Shape {
                        override fun createOutline(size: Area, layoutDirection: LayoutDirection, density: Density) = Outline.Generic(one.drawn(density.density))
                    }
                }
                .then(touch),
        )
    }
}

// What it says of itself, and what a form says about it
private fun Component.heard(): Voice? = (voice() ?: if (unsent || elsewhere.isNotEmpty() || otherName.isNotEmpty()) Voice("") else null)
    ?.let { if (otherName.isNotEmpty() && (it.label.isEmpty() || it.label == label)) it.copy(label = otherName) else it }?.named()?.withNow()

// As large as anything can be laid out. An agent may say any number, and none of these ends the app
private const val LARGEST = (1 shl 18) - 2

private fun Float.px(): Int = roundToInt().coerceIn(0, LARGEST)

private fun fixed(w: Int, h: Int): Constraints = Constraints.fitPrioritizingWidth(w, w, h, h)

private fun Constraints.constrainWidthTo(width: Float): Int = width.px().coerceIn(minWidth, maxWidth)

// What an app gives as a function is data too. If that answers something else, others are told.
@Composable
private fun Notice(one: Component, stage: Stage) {
    one.id // It gets that once it is on the stage
    val now = one.describe()
    SideEffect { stage.noticed(one, now) }
}

// Nothing to see: places for a screen reader, one for each part of a component that can be used
@Composable
private fun Voices(one: Component) {
    one.voices().forEachIndexed { i, voice -> key(voice.key ?: i) { Frame(Modifier.layoutId(i).semantics { speak(one, with(one) { voice.named() }) }) } }
}

internal fun SemanticsPropertyReceiver.speak(one: Component, voice: Voice) {
    if (voice.label.isNotEmpty()) contentDescription = voice.label
    voice.part?.let { role = it }
    voice.on?.let { toggleableState = ToggleableState(it) }
    voice.selected?.let { selected = it }
    voice.state?.let { stateDescription = it }
    if (voice.hint.isNotEmpty()) hintText = voice.hint
    if (voice.pane) paneTitle = voice.label
    if (voice.heading) heading()
    if (voice.live) liveRegion = LiveRegionMode.Polite
    if (voice.ofChoices) selectableGroup()
    voice.range?.let {
        if (it.unknown || it.value.isNaN()) {
            progressBarRangeInfo = ProgressBarRangeInfo.Indeterminate
            return@let
        }
        val steps = if (it.steps > 0) it.steps - 1 else if (it.step > 0) ((it.max - it.min) / it.step).roundToInt() - 1 else 0
        progressBarRangeInfo = ProgressBarRangeInfo(it.value, it.min..max(it.min, it.max), steps.coerceAtLeast(0))
    }
    if (!voice.enabled) return disabled()
    voice.press?.let { press ->
        onClick {
            one.usable.also { if (it) press() }
        }
    }
    voice.hold?.let { (name, hold) ->
        onLongClick(name) {
            one.usable.also { if (it) hold() }
        }
    }
    voice.write?.let { write ->
        setText { text -> one.usable && write(text.text) }
    }
    if (voice.actions.isNotEmpty()) {
        customActions = voice.actions.map { (name, act) ->
            CustomAccessibilityAction(name) { one.usable.also { if (it) act() } }
        }
    }
    voice.put?.let { put ->
        setProgress { to ->
            (one.usable && to.isFinite()).also { if (it) put(to) }
        }
    }
}

// So far inside of its edge is still in it
private const val EDGE = 0.01f

// One finger from when it comes down on a component until it lifts, or until it isn't for that any more
private class Contact(private val one: Component, private val first: PointerInputChange, private val scope: PointerInputScope) {
    private val density = scope.density

    // What is smaller than a finger is given what comes down just beside it, too. That is as good as on its edge
    private val besideX: Float
    private val besideY: Float

    init {
        val least = scope.viewConfiguration.minimumTouchTargetSize
        besideX = max(0f, least.width.value - one.wide) / 2
        besideY = max(0f, least.height.value - one.tall - (if (least == DpSize.Zero) 0f else one.nowLine)) / 2
    }

    private val fromX = first.position.x / density
    private val fromY = first.position.y / density
    private val stage = one.stage
    private val grip = Grip(one, { dragging }, ::lose)
    private var last = first

    // Once it is disabled, hidden or covered this finger is no longer for it, also when that is over
    private var ended = false

    // The place that it came down on, if that is one of several. What was pressed is that, and nothing else
    private var began = -1

    // What it was on has taken it from the page
    var dragging = false
        private set

    private fun within(x: Float, from: Float, to: Float) = if (x < 0 && x >= -from) 0f else if (x >= to && x < to + from) to - EDGE else x

    // False if it isn't for this component
    fun begins(): Boolean {
        val startX = within(fromX, besideX, one.wide)
        val startY = within(fromY, besideY, one.tall)
        val isMany = one.stops > 1
        val stop = if (isMany) one.fingerStop(fromX, fromY).let { if (it < 0) one.fingerStop(startX, startY) else it } else if (one.stops == 1 && one.stopBox(0).contains(startX, startY)) 0 else -1
        if (one.away || !one.takesTouch(startX, startY)) return false
        // It has the room beside it for its small parts, and none of these is there
        if (isMany && stop < 0 && !one.bounds.contains(fromX, fromY)) return false
        first.consume()
        ended = !one.usable
        if (ended) return true
        stage?.grip(grip)
        one.touched = true
        began = if (isMany) stop else -1
        one.pressedStop = max(0, stop)
        one.pressed = true
        tell(Touch.Phase.Down, first)
        return true
    }

    private fun tell(phase: Touch.Phase, change: PointerInputChange): Boolean {
        last = change
        val x = change.position.x / density
        val y = change.position.y / density
        val touch = Touch(phase, x, y, x - fromX, y - fromY, dragging, first.id.value, stage?.pressures?.of(change))
        val took = stage?.during(change.uptimeMillis) { one.touch(touch) } ?: one.touch(touch)
        // Now it goes by what the app says again. Where there are several fingers each says so itself
        if ((phase == Touch.Phase.Up || phase == Touch.Phase.Cancel) && !one.takesFingers) one.handsGone()
        return took
    }

    // Something covered it, or it can't be used any more
    private fun lose() {
        if (ended) return
        ended = true
        one.pressed = false
        stage?.ungrip(grip)
        tell(Touch.Phase.Cancel, last)
    }

    // As far as a page takes for a drag, or that one would have it first
    private fun isFar(change: PointerInputChange) =
        max(abs(change.position.x - first.position.x), abs(change.position.y - first.position.y)) >= scope.viewConfiguration.touchSlop

    // Where it presses, or null: a finger that slides off what it came down on takes that back. One that only wobbled over an edge is where it came down
    private fun pressedAt(change: PointerInputChange): Pair<Float, Float>? {
        val x = change.position.x / density
        val y = change.position.y / density
        if (began in 0 until one.stops) {
            // Beside a part that is smaller than a finger it is on that
            val box = one.stopBox(began)
            val room = if (one.givesRoom) one.forFinger(box) else box
            return if (room.contains(x, y)) box.nearest(x, y) else if (isFar(change)) null else box.nearest(fromX, fromY)
        }
        val on = within(x, besideX, one.wide) to within(y, besideY, one.tall)
        if (one.bounds.contains(on.first, on.second)) return on
        return if (isFar(change)) null else within(fromX, besideX, one.wide) to within(fromY, besideY, one.tall)
    }

    // The place in it that is nearest to there
    private fun Box.nearest(px: Float, py: Float): Pair<Float, Float> = px.coerceIn(x, max(x, right - EDGE)) to py.coerceIn(y, max(y, bottom - EDGE))

    fun moves(change: PointerInputChange) {
        if (!ended && !one.usable) lose()
        if (!ended) {
            if ((dragging || one.takesMoves || isFar(change)) && tell(Touch.Phase.Drag, change)) {
                if (!dragging) stage?.dragged(first.type == PointerType.Mouse)
                dragging = true
            }
        }
        if (!dragging) return
        one.pressed = false
        change.consume()
    }

    fun lifts(change: PointerInputChange) {
        val taken = change.isConsumed && !dragging
        change.consume()
        if (!ended && !one.usable) lose()
        if (!ended) {
            ended = true
            one.pressed = false
            tell(if (dragging) Touch.Phase.Up else Touch.Phase.Cancel, change)
            stage?.ungrip(grip) // What a tap sets no finger has
            val on = if (dragging || taken || !one.usable) null else pressedAt(change)
            if (on != null) stage?.dragged(false) // A click chose what the dial is for
            if (on != null) stage?.during(change.uptimeMillis) { one.tapped(on.first, on.second) } ?: one.tapped(on.first, on.second)
        }
        left()
    }

    // It was taken away, by the page or by the system
    fun ends() {
        lose()
        left()
    }

    // The system says no more of it, or what it is on goes while it is there. Which of the two it is shows once all of that was done: what is gone by then tells nobody. Until then nothing else happens to it
    fun isTakenAway() {
        stage?.later(::ends) ?: ends()
    }

    private fun left() {
        stage?.ungrip(grip)
        if (stage?.isTouched(one) != true) one.touched = false
        if (!one.takesFingers) one.handsGone()
        one.untouched()
    }
}

// Another button of a mouse means something else
private val PointerEvent.isPress: Boolean get() = !buttons.isSecondaryPressed && !buttons.isTertiaryPressed

private suspend fun PointerInputScope.follow(one: Component) = if (one.takesFingers) followAll(one) else followFirst(one)

// One finger at a time
private suspend fun PointerInputScope.followFirst(one: Component) = awaitEachGesture {
    val down = awaitFirstDown()
    if (!currentEvent.isPress) return@awaitEachGesture
    val finger = Contact(one, down, this@followFirst)
    if (!finger.begins()) return@awaitEachGesture
    try {
        while (true) {
            val change = awaitPointerEvent().changes.firstOrNull { it.id == down.id } ?: break
            if (change.changedToUpIgnoreConsumed()) {
                // Compose ends one that is taken away as if it had lifted, but as something that was used already
                if (change.isConsumed && finger.dragging) finger.isTakenAway() else finger.lifts(change)
                return@awaitEachGesture
            }
            if (change.isConsumed && !finger.dragging) break
            finger.moves(change)
            if (finger.dragging) continue
            // The page may take it after this
            if (awaitPointerEvent(PointerEventPass.Final).changes.any { it.id == down.id && it.isConsumed }) break
        }
        finger.ends()
    } catch (reason: CancellationException) {
        finger.isTakenAway()
        throw reason
    }
}

// Each finger is one of its own, however many there are
private suspend fun PointerInputScope.followAll(one: Component) {
    awaitPointerEventScope {
        val fingers = linkedMapOf<PointerId, Contact>()
        try {
            while (true) {
                val event = awaitPointerEvent()
                val older = fingers.keys.toSet()
                for (change in event.changes) {
                    val finger = fingers[change.id]
                    when {
                        finger == null -> if (change.changedToDown() && event.isPress) {
                            Contact(one, change, this@followAll).takeIf { it.begins() }?.let { fingers[change.id] = it }
                        }
                        change.changedToUpIgnoreConsumed() -> fingers.remove(change.id)?.let { if (change.isConsumed && it.dragging) it.isTakenAway() else it.lifts(change) }
                        change.isConsumed && !finger.dragging -> fingers.remove(change.id)?.ends()
                        else -> finger.moves(change)
                    }
                }
                // Those that left without a word
                (older - event.changes.map { it.id }.toSet()).forEach { fingers.remove(it)?.ends() }
                if (fingers.values.all { it.dragging }) continue
                val after = awaitPointerEvent(PointerEventPass.Final)
                for (id in older) {
                    if (fingers[id]?.dragging == false && after.changes.any { it.id == id && it.isConsumed }) fingers.remove(id)?.ends()
                }
            }
        } finally {
            fingers.values.toList().forEach(Contact::isTakenAway)
        }
    }
}

// Things below each other, each in the middle, with the gap of the theme between them. What is hidden leaves no gap.
@Composable
internal fun Stack(gap: Float?, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val stage = LocalStage.current
    Layout(content, modifier) { measurables, constraints ->
        val width = if (constraints.hasBoundedWidth) constraints.maxWidth else (stage.metrics.column.value * density).roundToInt()
        val space = ((gap ?: stage.metrics.gap) * density).roundToInt()
        val shown = measurables.filterNot { (it.parentData as? Component)?.away ?: false }
        shown.forEachIndexed { i, one -> (one.parentData as? Component)?.next = shown.getOrNull(i + 1)?.parentData as? Component }
        val placed = shown.map { it.measure(Constraints(maxWidth = width)) }.filter { it.width > 0 || it.height > 0 }
        val high = placed.sumOf { it.height } + space * max(0, placed.size - 1)
        layout(width, high.coerceAtLeast(constraints.minHeight)) {
            var y = 0
            for (one in placed) {
                one.place((width - one.width) / 2, y)
                y += one.height + space
            }
        }
    }
}

// Beside each other in the middle, on as many lines as it takes
@Composable
internal fun Line(gap: Float?, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val stage = LocalStage.current
    Layout(content, modifier) { measurables: List<Measurable>, constraints ->
        val width = if (constraints.hasBoundedWidth) constraints.maxWidth else (stage.metrics.column.value * density).roundToInt()
        val space = ((gap ?: stage.metrics.gap) * density).roundToInt()
        val lines = mutableListOf<MutableList<Placeable>>()
        var used = 0
        for (one in measurables.map { it.measure(Constraints(maxWidth = width)) }) {
            if (one.width == 0) continue
            if (lines.isEmpty() || used + space + one.width > width) {
                lines += mutableListOf(one)
                used = one.width
            } else {
                lines.last() += one
                used += space + one.width
            }
        }
        val highs = lines.map { line -> line.maxOf { it.height } }
        layout(width, highs.sum() + space * max(0, lines.size - 1)) {
            var y = 0
            lines.forEachIndexed { i, line ->
                var x = (width - line.sumOf { it.width } - space * (line.size - 1)) / 2
                for (one in line) {
                    one.place(x, y + (highs[i] - one.height) / 2)
                    x += one.width + space
                }
                y += highs[i] + space
            }
        }
    }
}
