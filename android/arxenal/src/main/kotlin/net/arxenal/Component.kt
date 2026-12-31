package net.arxenal

import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.LinearOutSlowInEasing
import androidx.compose.animation.core.animate
import androidx.compose.animation.core.tween
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.Saver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.dp
import kotlin.math.max
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

internal data class Extent(val w: Float, val h: Float)

internal data class Touch(
    val phase: Phase,
    // In the component
    val x: Float,
    val y: Float,
    // Since Down
    val dx: Float = 0f,
    val dy: Float = 0f,
    // It has taken the finger already
    val dragging: Boolean = false,
    // Which finger, for what takes several at once
    val finger: Long = 0,
    // How hard, from 0 to 1. Null: the hardware doesn't say, and that isn't 0
    val pressure: Float? = null,
) {
    enum class Phase { Down, Drag, Up, Cancel }

    val across: Boolean get() = dragging || kotlin.math.abs(dx) >= kotlin.math.abs(dy)
    val along: Boolean get() = dragging || kotlin.math.abs(dy) >= kotlin.math.abs(dx)
}

// Around what the mark of a part goes that somebody else marks
internal class PartMark(
    val box: Box,
    val radius: Float,
    // It lies in something that is lit. With one bit the mark is dark there
    val onLight: Boolean = false,
)

internal fun Box.pixels(density: Float): Rect = Rect(x * density, y * density, right * density, bottom * density)

// What a screen reader says about a component or a part of it, and does with it
internal data class Voice(
    val label: String,
    val part: Part? = null,
    val on: Boolean? = null,
    val selected: Boolean? = null,
    val state: String? = null,
    val range: Affordance? = null,
    val enabled: Boolean = true,
    val heading: Boolean = false,
    val live: Boolean = false,
    val pane: Boolean = false,
    // What is in it is several of which one is set
    val ofChoices: Boolean = false,
    val press: (() -> Unit)? = null,
    // What a longer press does, and what a screen reader calls that
    val hold: Pair<String, () -> Unit>? = null,
    val put: ((Float) -> Unit)? = null,
    // All of it at once, as text
    val write: ((String) -> Boolean)? = null,
    val actions: List<Pair<String, () -> Unit>> = emptyList(),
    // Why it can't be used, after what it is
    val why: String = "",
    // What could be in it, while there is nothing: it comes after everything else, as what the system has for that
    val hint: String = "",
    // What it is, if it isn't its number that says so: a screen reader stays on it wherever it goes
    val key: Any? = null,
    // The part of the component it is about, or all of it
    val box: (() -> Box)? = null,
)

/** What all components share. A state holder made by an app can be given to its component, and then used from code. */
@Stable
public abstract class Component internal constructor() {
    /** The stage it is on, or null while it isn't on one. */
    public var stage: Stage? = null
        internal set

    /** Its id among everything on the stage. A number is added if it was taken. */
    public var id: String by mutableStateOf("")
        internal set

    private var words by mutableStateOf("")
    private var allowed by mutableStateOf(true)
    private var reason by mutableStateOf("")
    private var gone by mutableStateOf(false)
    private var waits by mutableStateOf(false)
    private var given by mutableStateOf("")

    // It was on a stage and isn't any more. Then it tells nobody anything
    internal var isGone: Boolean = false

    /** What it is called, on the screen and to others. */
    public var label: String
        get() = words
        set(value) {
            if (value == words) return
            words = value
            changed()
        }

    /**
     * Disabled, it is still offered but can't be used. The dial passes it by, and lets go of it. What is in something that is disabled, such as an [ArxCard], is that with it, whatever
     * it was set to by itself, and is as it was set again once that isn't any more.
     */
    public var enabled: Boolean
        get() = allowed && parent?.enabled != false
        set(value) {
            if (value == allowed) return
            allowed = value
            reachChanged()
            stage?.passOn(this)
            changed()
        }

    /** Why it is disabled, in words for a person. Others get it while it is; it isn't drawn. The nearest that says one counts: its own, or else that of what it is in and is disabled with. */
    public var whyDisabled: String
        get() = if (enabled) reason else generateSequence(this) { it.parent }.firstOrNull { !it.allowed && it.reason.isNotEmpty() }?.reason.orEmpty()
        set(value) {
            if (value == reason) return
            reason = value
            reachChanged()
            changed()
        }

    /** Hidden, it takes no room and isn't offered. The dial lets go of it. */
    public var hidden: Boolean
        get() = gone
        set(value) {
            if (value == gone) return
            gone = value
            reachChanged()
            stage?.passOn(this)
            changed()
        }

    /**
     * It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it
     * can be used as before. It ends with [assign], or when the app says so, and never by itself.
     */
    public var learning: Boolean
        get() = waits
        set(value) {
            if (value == waits) return
            waits = value
            changed()
        }

    /** What it was assigned to, or nothing. */
    public val assigned: String get() = given

    /** It has this control now, such as "CC 74", in the words of the app, and doesn't wait any more. Others see it. Empty: it has none. */
    public fun assign(to: String) {
        if (to == given && !waits) return
        given = to
        waits = false
        changed()
    }

    // --- Parts of it that can't be changed while the others can

    internal var partsOff: List<DisabledPart> by mutableStateOf(emptyList())
        private set

    internal fun setPartsOff(parts: List<DisabledPart>) {
        val to = parts.toList()
        if (to == partsOff) return
        partsOff = to
        partsChanged()
        val gone = inHand.filter(::isOff)
        gone.forEach(::handGone) // What the app says of these is so at once
        // With nothing left that it drags the finger is lost, or it would take what is beside that
        if (gone.isNotEmpty() && inHand.isEmpty()) stage?.loseFingers(this, onlyDragging = true)
        changed()
    }

    // Others of its parts can't be changed now. What is held of these lets go
    internal open fun partsChanged() = Unit

    // Why this part can't be changed, or null if it can. A name that the component hasn't counts for nothing
    internal fun off(part: String): DisabledPart? = partsOff.firstOrNull { it.part == part }

    internal fun can(part: String): Boolean = off(part) == null

    // The same for what a hand can have
    internal open fun isOff(part: Any): Boolean = part is String && !can(part)

    // What others see of a part that can't be changed
    internal fun Affordance.unless(part: String): Affordance = off(part)?.let { copy(enabled = false, whyDisabled = it.why.ifEmpty { whyDisabled }) } ?: this

    // --- What the app calls its parts

    internal var namesOfParts: List<PartName> by mutableStateOf(emptyList())
        private set

    internal fun nameParts(names: List<PartName>) {
        val to = names.toList()
        if (to == namesOfParts) return
        namesOfParts = to
        partsRenamed()
        changed()
    }

    // What it has made of these names is to be made anew
    internal open fun partsRenamed() = Unit

    // Of two for one part the first counts
    private fun namedAs(part: String): PartName? = namesOfParts.firstOrNull { it.part == part }

    // For who hears it: there is always something. [otherwise] is the kit's own word
    internal fun heardName(part: String, otherwise: String): String = namedAs(part)?.name.orEmpty().ifEmpty { otherwise }

    // For who sees it. Empty: whoever draws the component writes it beside that
    internal fun writtenName(part: String, otherwise: String): String = namedAs(part).let { if (it == null) otherwise else it.name }

    // Where only a letter stands for it. That says which one it is, so it is there in any case
    internal fun letterFor(part: String, otherwise: String): String {
        val own = namedAs(part) ?: return otherwise
        return own.letter.ifEmpty { if (own.name.isEmpty()) otherwise else own.name.substring(0, own.name.offsetByCodePoints(0, 1)) }
    }

    // --- A part of it that who has the dial marks

    internal var givenPart: String by mutableStateOf("")
        private set
    internal var givenHeld by mutableStateOf(false)
        private set

    // Only what is drawn. The focus of the stage stays, nobody is told, and others can't notice it
    internal fun markPart(part: String, held: Boolean) {
        givenPart = part
        givenHeld = held && part.isNotEmpty()
    }

    // Around what the mark of this part goes. Null if it isn't there
    internal open fun partMark(part: String): PartMark? = null

    // The one that is to be drawn now
    internal val givenMark: PartMark? get() = if (givenPart.isEmpty()) null else partMark(givenPart)

    internal fun markOf(stop: Int): PartMark = PartMark(stopBox(stop), stopRadius(stop))

    // Whether anything can be changed where the dial would stop. It passes by one where nothing can
    internal open fun canUse(stop: Int): Boolean = true

    // --- A hand that is ahead of the app

    // The parts of it that a hand has: they go by the hand, as an app that is somewhere else answers late
    private val inHand = mutableSetOf<Any>()

    // What the app said of each of them meanwhile, the last of it
    private val meanwhile = linkedMapOf<Any, () -> Unit>()

    // A finger moves this part from here on, until it lifts or is taken away. For each move, before anything is changed
    internal fun fingerHas(part: Any = WHOLE) {
        if (stage?.isTouched(this) == true) handHas(part)
    }

    // The same for what a hand holds in another way, such as one of several fingers. That says when it lets go
    internal fun handHas(part: Any = WHOLE) {
        inHand += part
    }

    internal fun hasHand(part: Any = WHOLE): Boolean = part in inHand

    // What the app says of a part that a hand has waits until that lets go, and only the last of it counts then. True if it waits. Nothing of this goes by time
    internal fun waits(part: Any = WHOLE, said: () -> Unit): Boolean {
        if (part !in inHand) return false
        meanwhile[part] = said
        return true
    }

    // The app is about to hear of another value. What it said before that is older, and doesn't count any more
    internal fun outdated(part: Any = WHOLE) {
        meanwhile -= part
    }

    internal fun handGone(part: Any) {
        inHand -= part
        meanwhile.remove(part)?.invoke() // Which calls nobody back
    }

    // Also where it goes while a finger is on it: an app may have its state, and reads there what it said
    internal fun handsGone() {
        inHand.clear()
        val said = meanwhile.values.toList()
        meanwhile.clear()
        said.forEach { it() }
    }

    // What a form says about its value, for what has one: see ArxValueState
    internal var unsent by mutableStateOf(false)
        private set
    internal var elsewhere by mutableStateOf("")
        private set

    internal fun call(name: String) {
        if (name == otherName) return
        otherName = name
        changed()
    }

    internal fun say(changed: Boolean, now: String) {
        if (changed == unsent && now == elsewhere) return
        unsent = changed
        elsewhere = now
        changed()
    }

    // Something else than its label, for what has none
    internal open val ownName: String get() = label

    // What whoever made it from data calls it to others and to who doesn't see it, whatever is drawn. Empty: nobody did
    internal var otherName: String by mutableStateOf("")

    internal val called: String get() = otherName.ifEmpty { ownName }

    // What others in the same data name it by, as its id may be another one. Empty: by its id
    internal var ref: String by mutableStateOf("")

    // It says itself what a form says about it
    internal open val saysNow: Boolean get() = false

    // What it is elsewhere stands on a line of its own below it
    internal open val nowGoesBelow: Boolean get() = !saysNow

    // Hidden by the app, or closed by a person
    internal open val away: Boolean get() = hidden

    internal var parent: Component? = null
    internal var node: ComponentNode? = null

    // As large as it was laid out
    internal var wide = 0f
    internal var tall = 0f
    internal var contentTall = 0f
    internal val bounds: Box get() = Box(0f, 0f, wide, tall)

    // What comes right after it in its column, for the line between two rows
    internal var next: Component? by mutableStateOf(null)

    internal val theme: Theme get() = stage?.theme ?: PLAIN
    internal abstract val name: String
    internal open val wantedId: String get() = ""

    // What it adds to its id for those of its parts, so that nothing else gets one of them
    internal open val idEnds: List<String> get() = emptyList()
    internal open val width: Width get() = Width.Natural

    // It may be wider than the column that it is in, and is in the middle of that then
    internal open val goesBeyond: Boolean get() = false

    // It is on a stage and has its id, which its parts can take theirs from
    internal open fun named() = Unit

    // Components it is made of, besides those an app puts in it
    internal open val parts: List<Component> get() = emptyList()

    // --- The dial. A component has stops, places that can have the focus: a button one, five radio buttons five.

    internal open val stops: Int get() = 0

    internal open fun stopBox(stop: Int): Box = bounds

    internal open fun stopRadius(stop: Int): Float = theme.controlRadius(stopBox(stop).h)

    // A press keeps the dial on it, and turning changes it
    internal open val holds: Boolean get() = false

    // The same for one of its stops, wherever the focus is by now
    internal open fun holdsAt(stop: Int): Boolean = holds

    // Tab takes hold of it at once, so that the arrows change it
    internal open val heldByTab: Boolean get() = true

    // Arrow keys: up is more, as for a slider. Otherwise down is further, as in a list.
    internal open val upIsMore: Boolean get() = false

    // It is all there is for the dial, so it never lets go
    internal open val keepsDial: Boolean get() = false

    // It draws its own mark
    internal open val marksFocus: Boolean get() = false

    // A press, or a tap, on a stop
    internal open fun activate(stop: Int) = Unit

    // While it holds the dial
    internal open fun turned(steps: Int) = Unit

    // It goes by how long the dial, or a key, is down, or by what is done meanwhile. Only this hears of both ends of a press
    internal open val heldDown: Boolean get() = false

    // Turning meanwhile changes something of it. Otherwise a turn ends the press, and goes on from there
    internal open val turnsWhileDown: Boolean get() = false

    internal open fun pushed(down: Boolean) = Unit

    // The dial doesn't hold it any more, also if nobody pressed for that
    internal open fun released() = Unit

    // A press while it holds the dial: true if there is more to set
    internal open fun nextPart(): Boolean = false

    // The dial holds it from now on. What has two parts starts with the first.
    internal open fun taken() = Unit

    // It was enabled, disabled, hidden or shown, or what it is in was
    internal open fun reachChanged() = Unit

    // Something is over it from now on that covers it
    internal open fun wentUnder() = Unit

    // It isn't on the stage any more
    internal open fun removed() = Unit

    // It has something that ends once it is covered, or can't be used any more, and that no finger of the stage's holds: what asks, and what an app plays with its
    // own fingers. After covered() it has nothing of that
    internal open val pending: Boolean get() = false

    internal open fun covered() = Unit

    // The end of a note or of a hold is owed to the app also when this is gone. It hears of that as soon as nothing is being taken away any more
    internal fun owe(tell: () -> Unit) {
        val stage = stage
        if (isGone && stage != null) stage.later(tell) else tell()
    }

    // The focus came to one of its stops
    internal open fun stopReached(stop: Int) = Unit

    // It is at another of its stops, as others came or went, and nobody turned it there
    internal open fun stopShifted(stop: Int): Unit = stopReached(stop)

    // The dial was put on this one
    internal open fun placedAt(stop: Int) = Unit

    // The number that the place has by now that the dial was put on, or that of the one that it is on without it. For what has no names for its places
    internal open fun placeNow(stop: Int): Int = stop

    // The focus went to another component
    internal open fun left() = Unit

    // The focus came to it, or to something in it, from elsewhere
    internal open fun cameTo() = Unit

    // It is neither on it nor on anything in it any more, as somebody went elsewhere. True if an app was told that they are done
    internal open fun goneFrom(): Boolean = false

    // Enter on a keyboard that is really there. True if that said that somebody is done, or why they aren't. Otherwise it is a press
    internal open fun enterKey(): Boolean {
        if (!writing || stage?.typesInto !== this) return false
        finishWriting()
        return true
    }

    // Others are told which of its stops the dial is on
    internal open val tellsStop: Boolean get() = true

    // What a stop is, if others can come before it: the id of a choice, not its number. Null if its number is what it is.
    internal open fun nameOf(stop: Int): Any? = null

    // What an app gives it as a function may answer something else by now
    internal open fun follow() = Unit

    // The dial came to something in it, which has to be seen
    internal open fun reveal(inside: Component, stop: Int) = Unit

    // --- A real keyboard. By then it can be used, and the dial is on it. False if that is nothing for it

    // It has parts that something can be typed into
    internal open val takesKeys: Boolean get() = false

    // One letter
    internal open fun typed(letter: String): Boolean = false

    // Backspace
    internal open fun erase(): Boolean = false

    // Somebody typed a word into it since the dial came, so a space is a letter and Return is done with it
    internal open val writing: Boolean get() = false

    // Return, while somebody writes
    internal open fun finishWriting() = Unit

    // All at once. It says itself why it wasn't taken
    internal open fun paste(text: String): Boolean = false

    // One that is held down types again and again. Not where that would count as another try
    internal open val takesRepeats: Boolean get() = true

    // --- What it is to others

    // Its parts are one thing: they say so with its id
    internal open val isTogether: Boolean get() = false

    internal open fun describe(): List<Affordance> = emptyList()

    // What is in it comes before it in the document
    internal open val describedLast: Boolean get() = false

    internal open fun perform(id: String, operation: Operation): Outcome = Outcome.Unsupported

    // False for what is in something that is closed
    internal open val showsInside: Boolean get() = true

    // The app says in the same go that it can't be used any more. What else it says is already for one that can't
    internal var ending = false

    internal val offered: Boolean
        get() = generateSequence(this) { it.parent }.withIndex().all { (i, one) -> !one.away && (i == 0 || one.showsInside) }

    // Neither it nor what it is in is disabled or hidden. It may be covered
    internal val inReach: Boolean get() = enabled && offered

    // A person can use it now: it is enabled, it is there, and nothing covers it
    internal val usable: Boolean get() = enabled && offered && stage?.reaches(this) ?: false

    // What it was to others when they were told last. Null while it isn't on a stage.
    internal var said: List<Affordance>? = null

    internal fun about(kind: Kind): Affordance {
        val whole = generateSequence(this) { it.parent }.firstOrNull { it.isTogether }
        return Affordance(
            id,
            called,
            kind,
            enabled,
            whyDisabled = if (enabled) "" else whyDisabled,
            changed = unsent,
            now = elsewhere,
            learning = learning,
            assigned = assigned,
            together = whole?.id.orEmpty(),
        )
    }

    // For a screen reader. Most have one thing to say, and those with several stops one for each.
    internal open fun voice(): Voice? {
        if (stops != 1) return null
        val one = describe().singleOrNull() ?: return null
        return voiceOf(one)
    }

    internal open fun voices(): List<Voice> = emptyList()

    internal fun voiceOf(one: Affordance, box: (() -> Box)? = null): Voice = plainVoiceOf(one, box).copy(why = one.whyDisabled)

    private fun plainVoiceOf(one: Affordance, box: (() -> Box)?): Voice = when (one.kind) {
        Kind.Action -> Voice(one.label, Part.Button, enabled = one.enabled, press = { tell(one, Operation.Invoke()) }, box = box)
        // What nobody knows isn't off, nor between the two, which means something else. A press does nothing to it
        Kind.Toggle if one.unknown -> Voice(one.label, Part.Switch, state = word(Word.NotKnown), enabled = one.enabled, press = {}, box = box)
        Kind.Toggle -> Voice(one.label, Part.Switch, one.on, enabled = one.enabled, press = { tell(one, Operation.Flip(!one.on)) }, box = box)
        Kind.Range -> Voice(
            one.label,
            range = one,
            // Where the app has no words for it there has to be something all the same, or the system reads out a percentage of its own
            state = if (one.unknown) word(Word.NotKnown) else if (one.says != null) heard(one.says) else numberText(one.value, one.way.exact(one.value), one.unit),
            enabled = one.enabled,
            put = { tell(one, Operation.Set(it)) },
            box = box,
        )
        Kind.List -> Voice(one.label, box = box)
        Kind.Choice -> Voice(one.label, box = box, ofChoices = true)
        Kind.Reading -> Voice(one.label, box = box)
    }

    // The app's words, for who doesn't see that there are none
    internal fun heard(says: String): String = says.ifEmpty { word(Word.NotKnown) }

    // What a form says about it, in words
    internal open val nowWords: String
        get() {
            val words = because("changed_elsewhere").words
            return if (NOW in words) words.replace(NOW, elsewhere) else "$words $elsewhere"
        }

    // What can be used is never without a name: then it is that of its kind
    internal fun Voice.named(): Voice = if (why.isNotEmpty()) copy(state = joined(state.orEmpty(), why), why = "").named() else when {
        label.isNotBlank() || press == null && put == null && write == null -> this
        range != null || put != null -> copy(label = word(Word.Value))
        on != null || part == Part.Switch -> copy(label = word(Word.Switch))
        else -> copy(label = word(Word.Button))
    }

    // The same for who doesn't see the screen
    internal fun Voice.withNow(): Voice {
        val more = listOfNotNull(
            if (unsent) word(Word.Changed) else null,
            if (elsewhere.isEmpty()) null else nowWords,
            if (learning) word(Word.Learning) else if (assigned.isEmpty()) null else word(Word.AssignedTo, assigned),
        )
        return if (more.isEmpty()) this else copy(state = joined(listOfNotNull(state) + more))
    }

    internal fun tell(one: Affordance, operation: Operation) {
        if (usable) perform(one.id, operation)
    }

    // --- How it looks

    // What it wants to be, for this width. Without one: as wide as it likes.
    internal abstract fun measure(width: Float?): Extent

    // Where what an app puts in it goes, for this width. Its height is a limit, or 0 for none.
    internal open fun contentBox(width: Float): Box? = null

    // It has the size that it was laid out with
    internal open fun laidOut() = Unit

    internal open fun paint(pen: Pen) = Unit

    // Over what is inside
    internal open fun paintAfter(pen: Pen) = Unit

    // The colour it puts behind what is in it
    internal open val ground: Color? get() = null

    internal val behind: Color
        get() = generateSequence(parent) { it.parent }.firstNotNullOfOrNull { it.ground } ?: theme.colors.background.color

    // --- A finger

    internal var pressed by mutableStateOf(false)
    internal var pressedStop by mutableIntStateOf(-1)

    internal open fun takesTouch(x: Float, y: Float): Boolean = isTouched

    // A finger can be for it somewhere. Where nothing of it can be used what is beside it gets that, as if it weren't there
    internal open val isTouched: Boolean get() = stops > 0

    // A finger that comes down where nothing of it is, isn't for it but for what is behind: that hears of it as if nothing were there. What is there is drawn()
    internal open val letsThrough: Boolean get() = false

    // Where something of it is, in pixels, of so many for one dp. Asked for again once what it goes by has changed
    internal open fun drawn(density: Float): Path = Path().apply { addRect(bounds.pixels(density)) }

    // Each finger on it is one of its own. Otherwise the first one is all that counts
    internal open val takesFingers: Boolean get() = false

    // It hears of every move of a finger, and not only from where that has gone far enough to be a drag. So the page isn't dragged from here
    internal open val takesMoves: Boolean get() = false

    // Return true to take a drag from the page it is on
    internal open fun touch(touch: Touch): Boolean = false

    // No finger is on it any more, and what that was for is done
    internal open fun untouched() = Unit

    internal open fun tapped(x: Float, y: Float) {
        val count = stops
        if (count == 0) {
            stage?.tappedBeside()
            return
        }
        val stop = if (count == 1) 0 else fingerStop(x, y)
        if (stop >= 0) reach(stop)
    }

    // --- What a finger gets of what is smaller than it

    // Its parts are small, and what is beside them isn't for anything else of it. Otherwise a finger is for what it is on, and it says itself what is near enough
    internal open val givesRoom: Boolean get() = !letsThrough

    // At least as large as a finger needs, around its middle. What is drawn stays as it is
    internal fun forFinger(box: Box): Box {
        if (theme.tiny || box.w <= 0 || box.h <= 0) return box
        val least = max(FINGER, theme.control(Size.Small))
        val beside = max(0f, least - box.w) / 2
        val above = max(0f, least - box.h) / 2
        return box.inset(-beside, -above)
    }

    // Which of its places a finger there is for: the one that it is on, or else the nearest that is smaller than a finger, if it is no further from that than a finger needs. -1: none
    internal fun fingerStop(x: Float, y: Float): Int {
        val count = stops
        var best = -1
        var least = Float.MAX_VALUE
        for (i in 0 until count) {
            val box = stopBox(i)
            if (box.contains(x, y)) return i
            if (!givesRoom || !forFinger(box).contains(x, y)) continue
            val across = max(0f, max(box.x - x, x - box.right))
            val along = max(0f, max(box.y - y, y - box.bottom))
            val far = across * across + along * along
            if (far < least) {
                best = i
                least = far
            }
        }
        return best
    }

    // How far beside it a finger can still be for it, at both sides and above and below. The nearer one of two gets that, and what another has stays with that: Compose sees to both
    internal val fingerBeside: Pair<Float, Float>
        get() {
            val all = forFinger(bounds)
            var beside = -all.x
            var above = -all.y
            if (stops in 2..MOST_WITH_ROOM && givesRoom) for (i in 0 until stops) {
                val box = forFinger(stopBox(i))
                if (box.w <= 0) continue
                beside = maxOf(beside, -box.x, box.right - wide)
                above = maxOf(above, -box.y, box.bottom - tall)
            }
            return beside to above
        }

    // Somebody who has only a click, which says neither when it began nor when it ended: a screen reader, a voice, a switch. For most it is what a tap is
    internal open fun clicked(stop: Int): Unit = reach(stop)

    // The same as moving the focus there and pressing. `then` comes after that, if it is still there and can be used
    internal fun reach(stop: Int, then: () -> Unit = {}) {
        if (!usable || stop !in 0 until stops || !canUse(stop)) return
        stage?.go(this, stop, holdsAt(stop)) {
            if (!holdsAt(stop)) activate(stop)
            then()
        }
    }

    // Brings the dial here for a finger that goes on. False if there is nothing to do yet: something else let go for it, and the app had to say
    // what comes of that
    internal fun takeDial(stop: Int = 0, hold: Boolean = true): Boolean = stage?.take(this, stop, hold) ?: false

    // --- What components use

    // -1 without the focus, and while it is drawn where no mark is to be seen: see Stage.unseen
    internal val focusedStop: Int
        get() = stage?.let { if (it.focused === this && it.showsFocus && it.focusedStop < stops && it.drawing == Seen.All) it.focusedStop else -1 } ?: -1

    // Not while it is drawn where nobody is to see it
    internal val held: Boolean get() = holding && stage?.drawing != Seen.Unheld

    // Whatever is seen of that
    internal val holding: Boolean get() = stage?.let { it.focused === this && it.held } ?: false

    // A finger may go on with it however it moves, as it was taken before. Without a dial nobody sees that, so whoever goes to the side there may want to scroll
    internal fun takenBefore(touch: Touch): Boolean = holding && (touch.dragging || stage?.withoutDial != true)

    // From a place across it to the nearer side of the stage: more than that is cut off
    internal fun roomBeside(x: Float): Float = stage?.locate?.invoke(this, Offset(x, 0f))?.let { minOf(it.x, theme.metrics.wide - it.x).coerceAtLeast(0f) } ?: Float.MAX_VALUE

    // Letters go into it, so it shows that it has the focus also where there is no dial
    internal open val typedInto: Boolean get() = false

    // A finger is on it. What that holds may look held
    internal var touched by mutableStateOf(false)

    // Draws a part of it, dim if that can't be changed. Not twice where all of it is disabled. It is one thing then: what lies over each other in it isn't seen through each other
    internal inline fun Pen.part(can: Boolean, box: Box, draw: () -> Unit) {
        if (can || !enabled) return draw()
        val percent = theme.skin.states.disabledOpacity
        if (percent > 0) return faintly(box, percent / 100f, draw)
        draw()
        veil(box)
    }

    internal val standing: Now
        get() = Now(focused = focusedStop >= 0, held = held && focusedStop >= 0, pressed = pressed, disabled = !enabled)

    // Nobody but who sees the screen may know how often it changed: that is how many letters a secret has
    internal open val hushes: Boolean get() = false

    // What others could see of it then
    internal var sawLast: List<Affordance>? = null

    internal open fun changed() {
        if (hushes) {
            val now = describe()
            if (now == sawLast) return stage?.settle() ?: Unit
            sawLast = now
        }
        stage?.changed(this)
    }

    internal companion object {
        // What a hand has of something that is one value
        const val WHOLE = ""

        // So large is the least that Android has for a finger, in dp. The catalogue's own smallest control is less on a phone and on a small round screen
        const val FINGER = 48f

        // With more of them they lie close to each other, and none has room to get
        const val MOST_WITH_ROOM = 64

        // Where the value goes in the words of changed_elsewhere
        private const val NOW = "{now}"

        val PLAIN = Theme(Skins.graphite, Metrics(466.dp, 466.dp, true), PlainFace(20f), PlainFace(26f), PlainFace(34f), PlainFace(64f))
    }
}

/** One part of a component that can't be changed now, while the others can: a tempo that follows a clock, a stage of an envelope that this person may not set. */
@Immutable
public data class DisabledPart(
    /** Which, by the component's own word for it: `tempo`, `attack`, `low`, or the id of a target of an [ArxXyField]. One that it hasn't counts for nothing. */
    val part: String,
    /** Why, for a person. Others get it, and a screen reader does. It isn't drawn. */
    val why: String = "",
)

/** What an app calls one part of a component, in place of the kit's own word. */
@Immutable
public data class PartName(
    /** Which, by the same word as in [DisabledPart.part]. One that the component hasn't counts for nothing. */
    val part: String,
    /** What it is called: a noun as it stands alone, such as "Halten". Empty: it is written nowhere, for who writes it beside the component. Others and a screen reader get the kit's own word then, as something has to be there. */
    val name: String = "",
    /** What is written where only a letter stands for it, as on the switches of an [ArxMixerStrip] and on the days. Left out: the first letter of [name], or the kit's own if there is no name. Say it where two would have the same. */
    val letter: String = "",
)

/** What the options of everything have that is several controls together. */
public interface ArxPartsOptions {
    /** These parts can't be changed now: the dial passes them by, and neither a finger nor others change them. The app can. */
    public val disabledParts: List<DisabledPart>

    /**
     * This part has the mark of the dial, by the same word as in [disabledParts]. It is for an app that has the dial itself and a scene of its own, and only draws with the component. The mark is drawn on
     * any stage, also on one without a dial, and is nothing but drawn: the focus of the stage stays where it is, nothing is held, no value changes, and nobody is told. While a part is marked the component
     * draws no other mark. It goes by the part and not by a place of the dial, as one place can be for two parts. Empty, or a part that isn't there: no mark.
     */
    public val markedPart: String

    /** Whoever has the dial holds that part, so the mark is that of something that is held. */
    public val markedPartHeld: Boolean

    /**
     * What the app calls these parts, by the same words as in [disabledParts]: where the component writes a name, and for others and a screen reader. A part that isn't in it has the kit's word. Ids don't go by it, and neither does
     * what a callback says. It goes before the `label` of a stage of an [ArxEnvelope] and of a target of an [ArxXyField].
     */
    public val partNames: List<PartName>
}

/** What is several controls together, of which some may not be there to be changed. */
public sealed interface ArxPartsState {
    /**
     * The parts that can't be changed now, with the reason of each: see [ArxPartsOptions.disabledParts]. Those that aren't in it can be changed again. Setting it is so until the options say
     * something else. What is held of these lets go. While all of it is disabled so are they, each for its own reason if it has one.
     */
    public var disabledParts: List<DisabledPart>
        get() = (this as Component).partsOff
        set(value) = (this as Component).setPartsOff(value)

    /** What the app calls the parts: see [ArxPartsOptions.partNames]. Setting it says all of them anew, until the options say something else. It doesn't call back. */
    public var partNames: List<PartName>
        get() = (this as Component).namesOfParts
        set(value) = (this as Component).nameParts(value)

    /** The part that has the mark of a dial that isn't the stage's, or nothing: see [ArxPartsOptions.markedPart]. */
    public val markedPart: String get() = (this as Component).givenPart

    /** Whether that is the mark of something that is held. */
    public val markedPartHeld: Boolean get() = (this as Component).givenHeld

    /** Another part has that mark, or none. That is so until the options say something else. It doesn't call back, and others can't notice it. */
    public fun setMarkedPart(part: String, held: Boolean = false): Unit = (this as Component).markPart(part, held)
}

// What was there when a person came to something, so that it knows once they leave whether anything is another. What the app says in between is where they begin from, but for what it was told by them
internal class Visit {
    private var from = ""
    private var now = ""

    fun at(value: String) {
        from = value
        now = value
    }

    fun become(value: String, byPerson: Boolean) {
        if (value == now) return
        now = value
        if (!byPerson) from = value
    }

    val isOther: Boolean get() = now != from
}

// Whether a component can be used, as its app says it
internal data class Reach(val enabled: Boolean = true, val hidden: Boolean = false, val whyDisabled: String = "", val learning: Boolean = false, val called: String = "")

// What the values in the options of a component are
internal enum class Values {
    // What is so, each time they are given. What a person did is only shown until then.
    Said,

    // Where it starts. After that they are its own, until another one is said.
    Start,

    // Nothing: they are its own from the start
    Own,
}

/** A component that was made from [options][O]. */
@Stable
public abstract class ComponentState<O : Any> internal constructor(initial: O) : Component() {
    private var given: O? = null

    // Its values are those from before the activity was made again
    internal var restored = false

    // Rises with each change, so that what the app says is looked at again after it
    internal var revision by mutableIntStateOf(0)
        private set

    /** What it was made with, or changed to since. What a person did isn't in here. */
    public var options: O by mutableStateOf(initial)
        internal set

    internal val begun: Boolean get() = given != null
    private var starting = false

    internal open fun labelOf(options: O): String = ""

    // What can't be meant, such as a scale that ends nowhere, is what it is without it
    internal open fun meant(options: O): O = options

    internal fun take(options: O, values: Values = Values.Said) {
        isSaid = values != Values.Own
        saysAll = values == Values.Said
        accepted(meant(options), values)
    }

    // --- What an app makes of what it was told

    // It has values of its own, and says them with each composition. Then its answer to a change comes with the next composition, and saying nothing is one as well
    private var isSaid = false

    // All of them are so each time, also what isn't its value but what a person can change of it and the app is told of
    internal var saysAll = false
        private set

    // Which change it has answered
    private var answered = 0
    private val owed = mutableListOf<() -> Unit>()

    // Once the app had its say about all that it was told of this: at once, unless it has yet to be composed for that. What it put there itself nobody is done with, so [then] has to look at what is there by then
    internal fun onceAnswered(then: () -> Unit) {
        if (!isSaid || stage?.scope == null || revision == answered) then() else owed += then
    }

    // It has all that the app says about the last change. In a composition others are changed as well, so what comes of it is told once that is done, and before the next one
    internal fun hasAnswer() {
        answered = revision
        if (owed.isEmpty()) return
        val all = owed.toList()
        owed.clear()
        stage?.soon { if (!isGone) all.forEach { it() } }
    }

    private fun accepted(options: O, values: Values) {
        val last = given
        val first = last == null
        if (last == options) {
            passOn(options, values)
            if (values == Values.Said) assign(options, false)
            return
        }
        val saw = if (stage != null && !first) describe() else null
        given = options
        this.options = options
        if (last == null || labelOf(last) != labelOf(options)) label = labelOf(options)
        starting = first
        if (options is ArxValueOptions) {
            val before = last as? ArxValueOptions
            say(
                if (before?.changed == options.changed) unsent else options.changed,
                if (before?.now == options.now) elsewhere else options.now,
            )
        }
        if (options is ArxPartsOptions && (last as? ArxPartsOptions)?.disabledParts != options.disabledParts) setPartsOff(options.disabledParts)
        if (options is ArxPartsOptions && (last as? ArxPartsOptions).let { it?.markedPart != options.markedPart || it.markedPartHeld != options.markedPartHeld }) markPart(options.markedPart, options.markedPartHeld)
        if (options is ArxPartsOptions && (last as? ArxPartsOptions)?.partNames != options.partNames) nameParts(options.partNames)
        accept(last, options)
        follow()
        passOn(options, values)
        val another = last != null && sayingOf(last) != sayingOf(options)
        if (values == Values.Said || values == Values.Start && (another || first && !restored)) assign(options, first)
        settled()
        if (first) begin()
        starting = false
        if (saw != null && saw != describe()) changed()
        stage?.settle()
    }

    // Everything but its values. `last` is null the first time.
    internal open fun accept(last: O?, now: O) = Unit

    // Data doesn't say its value any more, which isn't the same as saying an empty one: it is what one is at first that is made without. Before it takes the options
    internal open fun unsay() = Unit

    // Whether it can show the value of these options at all. An app that says one that it can't changes nothing. Who says all of them anew, as data does, has made another component with that: it begins as without a value
    internal open fun canShow(options: O): Boolean = true

    // What the options say its values are. Where they are only a start, another one later is so, too
    internal open fun sayingOf(options: O): Any? = null

    // Makes its values those of the options, without calling back
    internal open fun assign(now: O, first: Boolean) = Unit

    // Its values are what they are to be, whether that took assign() or not
    internal open fun settled() = Unit

    // For what is made of others that have values
    internal open fun passOn(now: O, values: Values) = Unit

    // It has its first values: what moves starts where they are
    internal open fun begin() = Unit

    // What the app says is looked at again, once it had its chance to answer
    internal fun lookAgain() {
        revision++
    }

    override fun changed() {
        if (starting) return // Nobody knows it yet
        lookAgain()
        super.changed()
    }

    // What a person did, as something that a Bundle can hold. Null if there is nothing to keep.
    internal open fun save(): Any? = null

    internal open fun restore(saved: Any) = Unit

    // Puts it on the screen. Its composable does this, and so does what builds a page from data.
    @Composable
    internal open fun Present(
        options: O,
        modifier: Modifier,
        reach: Reach,
        values: Values,
        content: (@Composable () -> Unit)?,
    ) {
        Place(this, options, modifier, reach, values, content)
    }
}

// Keeps what a person did with a component when the activity is made again
@Composable
internal fun <S : ComponentState<*>> rememberState(make: () -> S, first: () -> S): S =
    rememberSaveable(saver = remember { saverOf(make) }, init = first)

internal fun <S : ComponentState<*>> saverOf(make: () -> S): Saver<S, Any> = Saver(
    save = { it.save() },
    restore = { saved ->
        make().apply {
            restore(saved)
            restored = true
        }
    },
)

// A number on its way to another. Always starts from where it is, so it can be sent elsewhere halfway.
internal class Tween(private val owner: Component, value: Float) {
    var now by mutableFloatStateOf(value)
        private set
    var target = value
        private set
    private var job: Job? = null

    fun jump(to: Float) {
        job?.cancel()
        job = null
        target = to
        now = to
    }

    fun go(to: Float, ms: Int, springy: Boolean = false) {
        val scope = owner.stage?.scope
        if (ms <= 0 || scope == null || to == now) return jump(to)
        if (to == target && job?.isActive == true) return
        target = to
        job?.cancel()
        job = scope.launch {
            animate(now, to, animationSpec = tween(ms, easing = if (springy) OVERSHOOT else LinearOutSlowInEasing)) { value, _ ->
                now = value
            }
        }
    }

    private companion object {
        val OVERSHOOT = CubicBezierEasing(0.34f, 1.56f, 0.64f, 1f)
    }
}
