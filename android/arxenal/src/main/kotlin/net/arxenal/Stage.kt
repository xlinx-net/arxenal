package net.arxenal

import android.os.Handler
import android.os.Looper
import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.unit.dp
import net.arxenal.math.Letters as Text
import kotlin.math.abs
import kotlin.math.max
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

// So many further, without going beyond the ends, however many they are
internal fun Int.plus(steps: Int, last: Int): Int = (toLong() + steps).coerceIn(0, max(0, last).toLong()).toInt()

internal class Letters(val small: Face, val text: Face, val title: Face, val display: Face, val mono: Face = small)

// How a component is drawn at this moment
internal enum class Seen {
    // With the mark of the focus
    All,

    // Without that, as there is no dial
    Unmarked,

    // Nor as if it were held, as no finger is on it either
    Unheld,
}

// What a finger holds, and how that ends: when it is covered, hidden or disabled, at once and whether or not the finger moves
internal class Grip(val on: Component, val isDragging: () -> Boolean, val end: () -> Unit)

/**
 * One screen of components: its skin, its dial, and what is on it.
 *
 * What the dial does follows one rule everywhere:
 *  - Turning moves the focus, which only shows once the dial was used. A press uses what has it. If nothing has it, a
 *    press only shows where the dial is.
 *  - Pressing something with a value holds it. Then turning changes the value until the next press, a tap beside it, or
 *    [back]. If it is the only control on the screen, it is always held.
 *  - What is held lets go when it is disabled, hidden or covered, whether by the dial or by a finger. What it opened closes, too.
 *  - Where there is nothing to turn, none of this shows after a finger, and nothing waits for a dial: see [DialKind.None].
 *  - A tap on a control is the same as moving the focus there and pressing. For a dial that can't be pressed, a tap
 *    beside all controls can be a press too: see [dialTurnsOnly].
 *
 * A callback may do anything: open something, take away or disable what calls it, or all that is around it. What it did counts from
 * then on. If the dial lets go of something on its way elsewhere, and the app is told of that and covers where it was going, nothing
 * is done there.
 *
 * For the main thread only.
 */
@Stable
public class Stage(skin: Skin = Skins.graphite, metrics: Metrics = Metrics(466.dp, 466.dp, round = true)) {
    /** How everything on it looks. Changing it builds nothing again. */
    public var skin: Skin by mutableStateOf(skin)

    /** The size and shape of the screen. The composable of the same name sets it. */
    public var metrics: Metrics by mutableStateOf(metrics)
        internal set

    internal var letters: Letters by mutableStateOf(
        Letters(PlainFace(20f), PlainFace(26f), PlainFace(34f), PlainFace(64f)),
    )

    internal val theme: Theme by derivedStateOf {
        val with = letters
        Theme(this.skin, this.metrics, with.small, with.text, with.title, with.display, with.mono)
    }

    /**
     * The dial of this device can't be pressed, such as the crown of a watch. Then a tap beside all controls presses
     * what has the focus, while that shows.
     */
    public var dialTurnsOnly: Boolean = Sizes.DIAL_TURNS_ONLY

    /** What is turned here, if the app knows it. It goes before [dialTurnsOnly]. With [DialKind.None] there is nothing to turn, as on a phone. Null: nobody says. */
    public var dial: DialKind? by mutableStateOf(null)

    private val turnsOnly: Boolean get() = dial?.turnsOnly ?: dialTurnsOnly

    // Somebody uses keys, or turns something, since the last touch
    private var byKeys by mutableStateOf(false)

    // What was dragged last was so with a mouse. Whoever did sees what that did, and needs no mark of a dial around it. A click leaves one
    private var byMouse by mutableStateOf(false)

    // There is no dial, and nobody uses keys now
    internal val withoutDial: Boolean get() = dial == DialKind.None && !byKeys

    // No mark is to be drawn, though something has the focus and may be held
    internal val unseen: Boolean get() = withoutDial || byMouse

    /** Whether somebody sees which component has the focus. It has it for keys and for a screen reader also where nobody does: see [DialKind.None]. */
    public val marksFocus: Boolean get() = showsFocus && focused?.let { !unseen || it.typedInto } ?: false

    // What a component is drawn as at this moment
    internal var drawing: Seen = Seen.All

    private fun usesKeys() {
        byKeys = true
        byMouse = false
    }

    // From here on it is a finger
    internal fun touched() {
        if (dial == DialKind.None) byKeys = false
    }

    internal fun dragged(byMouse: Boolean) {
        this.byMouse = byMouse
    }

    /**
     * There is a keyboard of the system to type with. Without one, the fields for text bring that of the kit. The
     * composable of the same name finds out.
     */
    public var systemKeyboard: Boolean = false

    /**
     * Milliseconds since anything, as long as they only go on. It is for what goes by how long something is held: a
     * [ArxHoldToConfirm]. A test hands in its own.
     */
    public var clock: () -> Long = { System.nanoTime() / 1_000_000 }

    // How hard fingers press, as far as the hardware of this device says that
    internal val pressures: Pressures = Pressures()

    /** What is shown now, such as the route of a page. Another value is the same as [newPage]. */
    public var page: Any? = null
        set(value) {
            if (value == field) return
            field = value
            newPage()
        }

    /** What is on it, as plain data that others can use. */
    public val registry: Registry = Registry(this)

    // One for the screen itself, and one for each thing that covers it
    private class Scope(val overlay: Overlay<*>?, var key: Int, val id: String, val owner: String) {
        var focus: Component? by mutableStateOf(null)
        var stop by mutableIntStateOf(0)
        var held by mutableStateOf(false)

        // What the place is, for a component whose places can come and go
        var name: Any? = null

        // Held because there is nothing else that the dial could be for
        var pinned = false

        // It opened and nobody had asked for that, and nobody has used the dial since
        var unseen = false
    }

    private val components = mutableStateListOf<Component>()
    private val scopes = mutableStateListOf(Scope(null, 0, "main", ""))
    private val main: Scope get() = scopes.first()
    private val top: Scope get() = scopes.last()
    private var telling = false

    // Those that changed since others were told
    private val news = mutableSetOf<Component>()

    // The last key that was given
    internal var keys = 0
        private set

    // Nothing was on the screen since it got its key
    private var fresh = true

    // An app says which page it shows. If it never does, it is noticed when nothing of the page is left.
    private var toldPage = false

    // Resources that an app can translate. In English where there are none, such as in a test
    internal var reasonWords: (String) -> String? by mutableStateOf({ null })
    internal var words: (Word, List<String>) -> String by mutableStateOf(Word::inEnglish)

    internal fun word(word: Word, vararg with: String): String = words(word, with.asList())

    internal fun because(id: String, words: String = ""): Reason =
        Reason(id, words.ifEmpty { reasonWords(id) ?: Reasons.english[id] ?: reasonWords(NOT_VALID) ?: Reasons.english.getValue(NOT_VALID) })

    internal val floating = mutableStateListOf<Floating<*>>()

    // The field that has the text field of the system in it, and how the keys come back from there
    internal var typing: TypingState<*, *>? by mutableStateOf(null)
    internal var takeKeys: () -> Unit = {}

    // It comes once the toast that has the focus is gone
    private var waiting: ArxToastState? = null
    internal var scope: CoroutineScope? = null

    // The components in the order they are in on the screen, given by what draws them
    internal var walk: (() -> List<Component>)? = null

    // Where a point of a component is, from the top left corner of the stage in dp. Null before it was drawn.
    internal var locate: ((Component, Offset) -> Offset?)? = null

    /** The component that the dial is on. It may have been disabled or hidden since: then the next turn goes on from there. */
    public val focused: Component? get() = top.focus

    /** Which of its places the dial is on, such as one of several radio buttons. */
    public val focusedStop: Int get() = top.stop

    /** Turning changes the value of [focused]. */
    public val held: Boolean get() = top.held && top.focus?.let { ready(it, top.stop) } ?: false

    /** The dial was used, so the focus shows. */
    public var showsFocus: Boolean by mutableStateOf(false)
        private set

    /** [back] would do something. */
    public val canGoBack: Boolean get() = typing != null || held && !nowhereElse && !quietly || scopes.size > 1

    // Nobody sees that something is held, so letting go of it alone would look as if nothing had happened
    private val quietly: Boolean get() = withoutDial && focused?.typedInto != true

    // The one that data names, by what that calls it or else by its id
    internal fun named(name: String): Component? = components.find { it.ref == name && scopeOf(it) >= 0 } ?: find(name)

    /** The component with this id, or null. */
    public fun find(id: String): Component? = components.find { it.id == id && scopeOf(it) >= 0 }

    // --- What a real keyboard does

    // Whether what has the focus takes letters, so that a space is one. Not while the text field of the system is there
    internal val typesInto: Component? get() = focused?.takeIf { typing == null && it.takesKeys && ready(it, focusedStop) }

    private fun typeInto(type: Component.() -> Boolean): Boolean {
        follow()
        val one = typesInto ?: return false
        if (one.holds && !one.writing) focus(one, focusedStop, true)
        return one.type()
    }

    /**
     * One letter from a real keyboard, for the field that the dial is on. Typing goes from part to part by itself. False if
     * it is for nobody.
     */
    public fun type(letter: String): Boolean = Text.isText(letter) && Text.count(letter) == 1 && typeInto { typed(letter) }

    /** Backspace, for the field that the dial is on: takes away what was typed last. False if it is for nobody. */
    public fun erase(): Boolean = typeInto(Component::erase)

    /**
     * What somebody pasted into the field that the dial is on, without the spaces around it. It is taken whole or not at
     * all: if it isn't a value of the field nothing changes, and the field says why ([FieldState.refused]). False if it
     * wasn't taken.
     */
    public fun paste(text: String): Boolean = typeInto { paste(text) }

    // --- What the dial does

    // Also one that can't be used now, if the dial is on it, so that it can go on from there
    private data class Stop(val on: Component, val stop: Int, val usable: Boolean)

    // Letting go would lead nowhere: a turn would only take it again
    internal val nowhereElse: Boolean
        get() = held && (top.pinned || top.focus?.keepsDial == true) && stops().all { it.on === top.focus || !it.usable }

    // So many usable ones from there, or as far as they go. -1 if there is none in that direction
    private fun near(stops: List<Stop>, from: Int, steps: Int): Int {
        val ahead = if (steps > 0) stops.indices.drop(from + 1) else (0 until from).reversed()
        return ahead.filter { stops[it].usable }.let { it.getOrNull(abs(steps.toLong()).coerceAtMost(it.size.toLong()).toInt() - 1) } ?: -1
    }

    /** Turns the dial by so many steps, clockwise if positive. False if that did nothing. */
    public fun turn(steps: Int): Boolean {
        if (steps == 0) return false
        usesKeys()
        follow()
        turnedWhileDown?.let {
            it.turned(steps)
            return true
        }
        top.unseen = false
        pressUp()
        typing?.stopTyping()
        follow()
        val showed = showsFocus
        showsFocus = true
        val holding = focused
        if (held && holding != null) {
            holding.turned(steps)
            return true
        }
        val stops = stops()
        val first = near(stops, -1, 1)
        if (first < 0) return scroll(steps)
        val only = stops[first]
        if (near(stops, first, 1) < 0 && only.on.holds) { // Nothing else the dial could be for
            if (focus(only.on, only.stop, true)) {
                top.pinned = true
                only.on.turned(steps)
            }
            return true
        }
        val now = here(stops)
        val next = if (now < 0) firstInView(stops) else near(stops, now, steps)
        if (next >= 0) {
            turnTo(stops[next].on, stops[next].stop)
        } else if (stops[now].usable) {
            return scroll(steps) || !showed // There may be something to read beyond the last control
        } else { // What it was on can't be used, and was the last one
            near(stops, now, if (steps < 0) 1 else -1).let { turnTo(stops[it].on, stops[it].stop) }
        }
        return true
    }

    /**
     * Presses the dial: uses what has the focus, or holds it, or lets it go. If nothing has it that can be used, it only
     * shows where the dial is.
     */
    public fun press() {
        usesKeys()
        typing?.stopTyping()
        follow()
        if (onlySeen()) return
        val one = focused
        if (one == null || !ready(one, focusedStop)) {
            val stops = stops()
            val now = here(stops)
            val next = if (now < 0) firstInView(stops) else near(stops, now, 1).let { if (it < 0) near(stops, now, -1) else it }
            if (next >= 0) turnTo(stops[next].on, stops[next].stop)
            return
        }
        showsFocus = true
        when {
            held -> if (!one.nextPart() && focused === one) letGo() // And not what that has opened
            one.holds -> focus(one, focusedStop, true)
            one.heldDown && one.turnsWhileDown -> { // Both ends of it at once
                pressDown()
                pressUp()
            }
            else -> one.activate(focusedStop)
        }
    }

    // Whether this press was meant for what was there before something opened unasked. Then it only shows where the dial is
    private fun onlySeen(): Boolean {
        val unseen = top.unseen
        top.unseen = false
        val shows = unseen && focused?.let { ready(it, focusedStop) } == true // Otherwise a press does no more than that anyway
        if (shows) showsFocus = true
        return shows
    }

    // What the dial, or a key, has down now, if both ends of a press matter there. What fingers have down is in `kept`
    private var down: Component? = null
    private val kept = mutableListOf<Component>()

    // When that happened, as whoever saw it says. Null if nobody did, and then only what is looked at counts
    internal var moment: Long? = null
        private set

    // While what happened then is told
    internal inline fun <T> during(at: Long?, tell: () -> T): T {
        val before = moment
        moment = at
        return try {
            tell()
        } finally {
            moment = before
        }
    }

    /**
     * Presses the dial and keeps it down until [pressUp]. For a dial that tells both. What an [ArxHoldToConfirm] does goes by
     * how long that is, and what an [ArxCell] does by whether it was turned meanwhile. Everything else is pressed at once, and only once,
     * however long that is.
     *
     * @param at when that was, in milliseconds on any clock, as whoever saw it says: the `eventTime` of a key. Handed in at both ends, a
     * program that was busy and hears of both late takes a short press for a short one.
     */
    public fun pressDown(at: Long? = null) {
        usesKeys()
        pressUp(at)
        follow()
        if (onlySeen()) return
        val one = focused
        if (one == null || !one.heldDown || !ready(one, focusedStop)) return press()
        showsFocus = true
        down = one
        during(at) { one.pushed(true) }
    }

    /** The dial came up again after [pressDown]. */
    public fun pressUp(at: Long? = null) {
        val one = down ?: return
        down = null
        during(at) { one.pushed(false) }
    }

    // A finger holds it down. Turning is for that one until it lets go, wherever the focus is
    internal fun keepDown(one: Component) {
        pressUp()
        kept += one
    }

    internal fun letUp(one: Component) {
        kept -= one
    }

    // Turning changes what is held down, and doesn't move on from there
    private val turnedWhileDown: Component? get() = kept.lastOrNull { it.turnsWhileDown } ?: down?.takeIf { it.turnsWhileDown }

    internal fun holdsDown(one: Component): Boolean = down === one

    /**
     * Enter on a keyboard that is really there. In a field with `onDone` it says that a person is done, and lets go of what is held: in one for letters wherever the caret is, in one of parts while a part is held. While the value won't do nobody is
     * told, and it stays held.
     *
     * @return false if it is nothing of that. Then it is a press as of the dial, for which there is [press], or [pressDown].
     */
    public fun enter(): Boolean {
        follow()
        val one = focused
        if (one == null || top.unseen || !ready(one, focusedStop)) return false
        usesKeys()
        return one.enterKey()
    }

    // The same key as it goes down
    internal fun enterDown(at: Long? = null) {
        if (!enter()) pressDown(at)
    }

    // Another key that uses things, such as that in the middle of a pad. It also says that a word is written
    internal fun use(at: Long? = null) {
        val one = typesInto
        if (one?.writing == true) one.finishWriting() else pressDown(at)
    }

    // Goes to the next control as the Tab key does, and takes hold at once of what has a value. False beyond the last.
    internal fun tab(steps: Int): Boolean {
        usesKeys()
        follow()
        val stops = stops().filter { it.usable }
        val now = here(stops)
        val next = if (now >= 0) now + steps else if (steps > 0) firstInView(stops) else stops.lastIndex
        val from = top
        letGo()
        if (top !== from) return true // What that told the app opened something
        // What is open keeps it, until it is closed
        val to = stops.getOrNull(next) ?: if (top.overlay != null) (if (steps > 0) stops.firstOrNull() else stops.lastOrNull()) else null
        if (to == null) {
            val left = around(top.focus)
            top.focus = null
            showsFocus = false
            left.forEach(::gone)
            return false
        }
        turnTo(to.on, to.stop)
        if (focused === to.on) focus(to.on, to.stop, to.on.heldByTab)
        return true
    }

    // Where the dial is among them, or -1
    private fun here(stops: List<Stop>) = stops.indexOfFirst { it.on === focused && it.stop == focusedStop }

    /**
     * Lets go of what is held, or closes what is open. False if there is nothing to go back from. True for a dialog that
     * can't be left, which stays.
     */
    public fun back(): Boolean {
        follow()
        typing?.let { // Puts its keyboard away, and what was typed stays
            it.stopTyping()
            return true
        }
        if (held && !nowhereElse) {
            val quietly = quietly
            letGo()
            if (!quietly) return true
        }
        if (scopes.size <= 1) return false
        closeTop()
        return true
    }

    // Closes what is on top. False if it has to be answered, or if there is nothing.
    internal fun closeTop(): Boolean {
        val open = top.overlay ?: return false
        if (!open.canLeave) return false
        open.close()
        return true
    }

    /**
     * Puts the dial on a component without showing it, and holds it if [hold] and if it has something to hold. What is
     * covered has the focus once it isn't any more. What is disabled or hidden isn't held.
     *
     * @return whether the dial is there now, and can use it. What let go before may have told the app, which may have covered, disabled or
     * taken away what this was for: then nothing more is to be done there.
     */
    public fun focus(on: Component, stop: Int = 0, hold: Boolean = false): Boolean {
        if (on !in components || stop !in 0 until on.stops) return false
        val key = scopeOf(on)
        val scope = scopes.find { it.key == key } ?: return false
        if (typing !== on) typing?.stopTyping() // Whoever goes on to something else is done with it
        if (down !== on) pressUp()
        val before = scope.focus
        // It goes from these, and from what is around them
        val had = if (before === on) emptyList() else around(before)
        val has = if (before === on) emptyList() else around(on)
        val moved = before !== on || scope.stop != stop
        if (scope.held && moved && before != null) {
            scope.held = false
            scope.pinned = false
            release(before)
            // Something may be over it by now, or the app has put the dial elsewhere, which is later than what this is for
            val stays = on in components && stop < on.stops && scope === top && scopeOf(on) == scope.key
            if (!stays || scope.held || scope.focus != null && scope.focus !== before) return false
        }
        val holds = hold && on.holdsAt(stop) && scope === top && ready(on, stop)
        val taken = holds && (moved || !scope.held)
        val seen = if (moved) listOfNotNull(before, on).map { it.describe() } else emptyList()
        val dropped = before.takeIf { scope.held && !holds }
        scope.focus = on
        scope.stop = stop
        scope.name = on.nameOf(stop)
        on.placedAt(stop)
        scope.held = holds
        scope.pinned = false
        has.forEach { if (it !in had) it.cameTo() } // The last that is known of it: what follows may call back
        if (hold && scope === top) showsFocus = true
        if (dropped != null) release(dropped)
        if (taken) on.taken()
        if (moved) {
            on.stopReached(stop)
            // For others the focus is only where a list says which of its items it is on
            if ((before !== on || on.tellsStop) && seen != listOfNotNull(before, on).map { it.describe() }) changed() else settle()
        }
        if (before !== on) before?.left()
        had.forEach { if (it !in has) gone(it) }
        return focused === on && focusedStop == stop && on.usable
    }

    // It, and all that it is in
    private fun around(one: Component?): List<Component> = generateSequence(one) { it.parent }.toList()

    // Somebody went elsewhere, which can mean that they are done with it. What comes of that is the app's, as of what lets go
    private fun gone(one: Component) {
        if (one in components && one.goneFrom() && scope != null) released = true
    }

    // Whether an app was told something while what was held let go. In a composition what it does then shows only once that was composed
    private var released = false

    // It isn't held any more. What comes of that is the app's, and at a moment that nobody chose
    private fun release(one: Component) {
        val before = registry.seq
        one.released()
        if (registry.seq != before && scope != null) released = true
    }

    /**
     * Brings the dial to a place for a finger, or for whoever has none, and does what that is for if it is still there and can be used by
     * then. If something else let go on the way and the app was told, that is once the app had its say: what it writes down to be open, disabled
     * or gone is so after the next composition.
     */
    internal fun go(on: Component, stop: Int, hold: Boolean, then: () -> Unit) {
        released = false
        val there = focus(on, stop, hold)
        val waits = released
        released = false
        if (!there) return
        val scope = scope
        if (!waits || scope == null) return then()
        scope.launch {
            repeat(2) { withFrameNanos { } } // The first one still comes before the composition
            follow()
            if (focused === on && focusedStop == stop && on.usable) then()
        }
    }

    // The same for a finger that goes on: what comes next of the drag is soon enough
    internal fun take(on: Component, stop: Int, hold: Boolean): Boolean {
        released = false
        val there = focus(on, stop, hold)
        return (there && !released).also { released = false }
    }

    /** Stops holding what the dial holds. */
    public fun letGo() {
        val had = top.focus.takeIf { top.held }
        top.held = false
        top.pinned = false
        if (had != null) release(had)
    }

    /** Moves the focus to a component as turning would, and shows it. */
    public fun turnTo(on: Component, stop: Int = 0) {
        showsFocus = true
        focus(on, stop)
        if (focused === on || !onTop(on)) generateSequence(on) { it.parent }.forEach { it.reveal(on, stop) }
    }

    /** Puts the dial on the first control of what was opened last. */
    public fun aim() {
        stops().firstOrNull { it.usable }?.let { focus(it.on, it.stop, it.on.keepsDial) }
    }

    /** A tap beside all controls: lets go of what is held. With [dialTurnsOnly] it is the press that the dial can't do. */
    public fun tappedBeside() {
        when {
            typing != null -> typing?.stopTyping()
            held -> if (!nowhereElse) letGo()
            turnsOnly && showsFocus && focused != null -> beside()
        }
    }

    // One tap is one end of a press where both matter, as such a dial has none. It has no length either, so what has to be held asks
    private fun beside() {
        if (onlySeen()) return
        val one = focused
        when {
            one == null || !one.heldDown || !ready(one, focusedStop) -> press()
            !one.turnsWhileDown -> click(one, focusedStop)
            down === one -> pressUp()
            else -> pressDown()
        }
    }

    /**
     * For who has only a click, which says neither when it began nor when it ended: a screen reader, a voice, a switch. For most components it is what a tap is. What has to
     * be held or slid asks instead whether it is meant, with a button that has the focus then, and a click on that is the yes.
     *
     * @return false if it can't be used.
     */
    public fun click(on: Component, stop: Int = 0): Boolean {
        follow()
        if (!on.usable || stop !in 0 until on.stops || !on.canUse(stop)) return false
        usesKeys()
        on.clicked(stop)
        return true
    }

    // The dial can be on this stop of it
    private fun ready(one: Component, stop: Int) = one.enabled && one.offered && stop < one.stops && one.canUse(stop)

    // What an app gives as a function may answer something else by now. Before anything is done with a component, it goes
    // to where what it is on went.
    internal fun follow() {
        components.toList().forEach { it.follow() }
        settle()
    }

    // The dial stays on what it was on, wherever among the places of its component that is now. What a hand holds and can't be used any more
    // lets go, whether that is a dial or a finger, and what it had opened closes
    internal fun settle() {
        val other = mutableListOf<Scope>()
        for (scope in scopes.toList()) {
            val one = scope.focus ?: continue
            val place = one.placeNow(scope.stop)
            if (place != scope.stop) {
                scope.stop = place
                one.stopShifted(place)
            }
            if (scope.name != null && scope.name != one.nameOf(scope.stop)) {
                val now = (0 until one.stops).firstOrNull { one.nameOf(it) == scope.name }
                scope.stop = now ?: scope.stop.coerceAtMost(max(0, one.stops - 1))
                scope.name = one.nameOf(scope.stop)
                one.stopShifted(scope.stop)
                // Something else is there, so whoever meant what was there has to be told
                if (now == null) other += scope
            } else if (scope.name == null) {
                if (scope.stop >= one.stops && one.stops > 0) { // A text that got shorter
                    scope.stop = one.stops - 1
                    one.stopShifted(scope.stop)
                }
                scope.name = one.nameOf(scope.stop)
            }
            if (scope.held && (scope !== top || !ready(one, scope.stop))) {
                scope.held = false
                scope.pinned = false
                release(one)
            }
        }
        other.forEach(::renew)
        if (down?.usable == false) pressUp()
        while (true) {
            val lost = grips.firstOrNull { !it.on.usable } ?: break
            grips -= lost
            lost.end()
        }
        while (true) (components.firstOrNull { it.pending && !it.usable } ?: break).covered()
        while (true) floating.lastOrNull { it.opener?.let { by -> by !in components || !by.enabled || !by.offered } == true }?.close() ?: break
    }

    // What fingers hold
    private val grips = mutableListOf<Grip>()

    internal fun grip(one: Grip) {
        grips += one
    }

    internal fun ungrip(one: Grip) {
        grips -= one
    }

    // Those on it are for nobody from here on, until they come down anew
    internal fun loseFingers(one: Component, onlyDragging: Boolean = false) {
        grips.filter { it.on === one && (!onlyDragging || it.isDragging()) }.forEach {
            grips -= it
            it.end()
        }
    }

    // One of them is on it now
    internal fun isTouched(one: Component): Boolean = grips.any { it.on === one }

    // Where turning goes, from the first to the last
    internal val places: List<Pair<Component, Int>> get() = stops().filter { it.usable }.map { it.on to it.stop }

    private fun stops(): List<Stop> = inOrder(forDial = true).filter { scopeOf(it) == top.key }.flatMap { one ->
        val usable = one.enabled && one.offered
        val isFocus = one === top.focus
        when {
            !usable && !isFocus -> emptyList()
            // It has fewer than it had
            isFocus && top.stop >= one.stops -> (0 until one.stops).map { Stop(one, it, usable && one.canUse(it)) } + Stop(one, top.stop, false)
            else -> (0 until one.stops).map { Stop(one, it, usable && one.canUse(it)) }
        }
    }

    // The first one that is still on the screen, however far it was scrolled
    private fun firstInView(stops: List<Stop>): Int {
        val limit = metrics.control(Size.Medium) / 2
        val found = stops.indexOfFirst { (on, stop, usable) -> usable && (middleOf(on, stop) ?: limit) >= limit }
        return if (found < 0) stops.indexOfLast { it.usable } else found
    }

    internal fun middleOf(one: Component, stop: Int): Float? {
        val box = one.stopBox(stop)
        return locate?.invoke(one, Offset(box.cx, box.cy))?.y
    }

    // How far a place of a component is from the edge of the stage, where that is nearest. In a page there is always room above and below, as that scrolls. Null before it was drawn
    internal fun roomAround(one: Component, box: Box): Float? {
        val at = locate?.invoke(one, Offset(box.x, box.y)) ?: return null
        val beside = minOf(at.x, metrics.width.value - at.x - box.w)
        return if (pageAround(one) != null) beside else minOf(beside, at.y, metrics.height.value - at.y - box.h)
    }

    internal fun pageAround(one: Component): ArxPageState? =
        generateSequence(one) { it.parent }.firstNotNullOfOrNull { it as? ArxPageState }

    private fun scroll(steps: Int): Boolean {
        val page = focused?.let(::pageAround)
            ?: components.firstNotNullOfOrNull { one -> (one as? ArxPageState)?.takeIf { scopeOf(it) == top.key } }
        return page?.scrollBy((steps * metrics.px(72)).dp) ?: false
    }

    // --- What is on it

    internal fun add(one: Component, parent: Component? = null) {
        if (one in components) return
        one.stage = this
        one.parent = parent
        one.isGone = false
        // What a component is made of has the ids that this keeps for it
        val isPart = parent != null && one in parent.parts
        // What closes gives its ids up at once, though it is only taken off the screen once that was composed
        val there = components.filter { scopeOf(it) >= 0 }
        val taken = there.flatMapTo(mutableSetOf(Registry.BACK)) { if (isPart && it === parent) listOf(it.id) else it.ids(it.id) }
        one.id = one.freeId(taken)
        components += one
        if (one.isOfThePage) fresh = false
        one.named()
        if (one.hushes) one.sawLast = one.describe()
        changed(one)
        one.parts.forEach { add(it, one) }
    }

    // The first one like it that isn't taken
    private fun Component.freeId(taken: Set<String>): String {
        val wanted = wantedId.ifEmpty { idOf(label) }.ifEmpty { "control" }
        return generateSequence(1) { it + 1 }.map { if (it == 1) wanted else "$wanted-$it" }.first { id -> ids(id).none { it in taken } }
    }

    // It has something to offer from now on, and others had no id for it so far
    internal fun nameAnew(one: Component) {
        if (one !in components) return
        one.id = one.freeId(components.filter { it !== one && scopeOf(it) >= 0 }.flatMapTo(mutableSetOf(Registry.BACK)) { it.ids(it.id) })
    }

    // Those of one component are in this order from now on, in the places that they have together
    internal fun arrange(parts: List<Component>) {
        val at = parts.map(components::indexOf).sorted()
        if (at.any { it < 0 }) return
        at.forEachIndexed { i, place -> components[place] = parts[i] }
        changed()
    }

    private fun Component.ids(id: String): List<String> = idEnds.map { id + it } + id

    private val Component.isOfThePage: Boolean
        get() = generateSequence(this) { it.parent }.none { it is Floating<*> }

    /**
     * It shows another page from now on. What others were told before isn't taken from them any more: see
     * [Registry.operate]. If an app never says this, another page is noticed when nothing of the old one is left.
     */
    public fun newPage() {
        toldPage = true
        if (scopes.size == 1) letGo()
        turnPage()
    }

    // What was there has gone, so whoever still means that has to be told
    private fun turnPage() {
        if (fresh && components.none { it.isOfThePage }) return
        fresh = true
        renew(main)
    }

    private fun renew(scope: Scope) {
        scope.key = ++keys
        registry.leave()
        changed()
    }

    // Another row is where the one was that others were told of
    internal fun renew(one: Component) {
        val key = scopeOf(one)
        scopes.find { it.key == key }?.let(::renew)
    }

    // The keys go on after those of a stage before this one, whose documents others may still have
    internal fun after(keys: Int) {
        this.keys = keys + 1
        main.key = this.keys
    }

    internal fun remove(one: Component) {
        if (!components.remove(one)) return
        one.isGone = true
        if (down === one) down = null
        kept -= one
        loseFingers(one)
        (one as? Overlay<*>)?.let { closeScope(it) }
        for (scope in scopes) {
            if (scope.focus === one) {
                scope.focus = null
                scope.held = false
                scope.pinned = false
            }
        }
        one.parts.forEach(::remove)
        news -= one
        registry.removed(one)
        one.said = null
        one.removed()
        if (!toldPage && one.isOfThePage && components.none { it.isOfThePage }) turnPage()
        changed()
    }

    internal fun changed(one: Component? = null) {
        settle()
        registry.changed()
        val scope = scope
        if (scope == null) {
            registry.tell()
        } else {
            if (one != null && one in components) news += one
            if (telling) return
            telling = true
            scope.launch {
                telling = false
                news.forEach { it.said = it.describe() }
                news.clear()
                registry.tell()
            }
        }
    }

    // It was enabled, disabled, hidden or shown, and so is all that is in it. From the outside in, and any of them may take others away
    internal fun passOn(from: Component) {
        fun around(one: Component) = generateSequence(one.parent) { it.parent }
        for (one in components.filter { inside -> around(inside).any { it === from } }.sortedBy { around(it).count() }) {
            if (one !in components) continue
            one.reachChanged()
            if (scope != null) news += one
        }
    }

    // What it says of itself now. If that is something else than others were told, and nobody noticed so far, they are:
    // what an app gives as a function may answer something else at any time.
    internal fun noticed(one: Component, now: List<Affordance>) {
        if (one !in components) return
        one.follow()
        if (one in news) return
        val before = one.said
        one.said = now
        if (before != null && before != now) changed(one)
    }

    // What it says about itself in documents may come after what is in it
    internal fun inOrder(forDial: Boolean): List<Component> {
        val seen = walk?.invoke().orEmpty().filter { it in components }
        val order = if (seen.size == components.size) {
            seen
        } else {
            // Something is new, and nobody has drawn it yet: it goes behind what was added before it
            seen.toMutableList().apply {
                val known = seen.toMutableSet()
                components.forEachIndexed { i, one ->
                    if (known.add(one)) add(if (i == 0) 0 else indexOf(components[i - 1]) + 1, one)
                }
            }
        }
        if (forDial || order.none { it.describedLast }) return order
        return order.toMutableList().apply {
            for (one in order.filter { it.describedLast }) {
                val last = indexOfLast { inside -> generateSequence(inside.parent) { it.parent }.any { it === one } }
                if (last > indexOf(one)) {
                    remove(one)
                    add(last, one)
                }
            }
        }
    }

    // The key of what a component is in: that of the page for the screen itself, and -1 for something that was closed
    internal fun scopeOf(one: Component): Int {
        val overlay = generateSequence(one) { it.parent }.firstOrNull { it is Overlay<*> } ?: return main.key
        return scopes.find { it.overlay === overlay }?.key ?: -1
    }

    internal fun onTop(one: Component): Boolean = scopeOf(one) == top.key

    // It is on this stage, and nothing that covers the screen was opened over it
    internal fun reaches(one: Component): Boolean {
        if (one !in components) return false
        val own = generateSequence(one) { it.parent }.firstNotNullOfOrNull { it as? Floating<*> }
        if (own != null && own !in floating) return false
        return floating.drop(if (own == null) 0 else floating.indexOf(own) + 1).none { it is Overlay<*> }
    }

    // Something over it covers it
    internal fun covers(one: Component): Boolean = one in components && !reaches(one)

    internal fun contexts(): List<Context> =
        scopes.map { Context(it.id, it.key, it.owner, it.overlay?.canLeave ?: true) }

    // --- What is over it

    /**
     * Shows something over the screen: a dialog, a sheet, a popover, a chooser, a toast or a hint. It goes away when it
     * is closed. The composables of these do the same for as long as they are part of the page.
     *
     * @param askedFor whether it comes because a person did something here. If not, such as when an agent says so, a press may have been
     * on its way that was meant for what was there before. So the first press of the dial after that only shows where the dial is, unless it was turned meanwhile.
     */
    public fun show(one: Floating<*>, askedFor: Boolean = true) {
        one.askedFor = askedFor
        show(one)
    }

    internal fun show(one: Floating<*>) {
        if (one in floating || one === waiting) return
        one.stage = this
        val now = floating.firstNotNullOfOrNull { it as? ArxToastState }
        if (one is ArxToastState && now != null && now.isUsed) { // Only the last one waits
            val dropped = waiting
            waiting = one
            now.over = true
            dropped?.gone()
            return
        }
        one.opening()
        if (one in floating) return
        floating += one
        if (one is Overlay<*>) scopes += Scope(one, ++keys, one.contextId, one.owner).apply { unseen = !one.askedFor }
        if (one is Overlay<*>) components.filterNot(::reaches).forEach { it.wentUnder() }
        add(one) // What it covers lets go with that
        if (one in floating) one.opened()
    }

    // The same for what something opens for its own use. It closes when that can't be used any more
    internal fun show(one: Floating<*>, by: Component) {
        one.opener = by
        show(one)
    }

    // Takes it away without telling the app
    internal fun dismiss(one: Floating<*>) {
        if (one === waiting) waiting = null
        if (one !in floating) return
        floating -= one
        remove(one)
        if (one is ArxToastState) {
            val next = waiting ?: return
            waiting = null
            show(next)
        }
    }

    // What is still owed to an app by what is gone. In a composition others are being taken away, too, so that waits until all of it is done. Not in the scope of the stage, as
    // that may be what goes
    internal fun later(tell: () -> Unit) {
        if (scope == null) tell() else Handler(Looper.getMainLooper()).post(tell)
    }

    // After this composition, and before anything of the next
    internal fun soon(tell: () -> Unit) {
        scope?.launch { tell() } ?: tell()
    }

    private fun closeScope(one: Overlay<*>) {
        val scope = scopes.find { it.overlay === one } ?: return
        val held = scope.focus.takeIf { scope.held }
        scope.held = false
        scopes -= scope
        if (held != null) release(held)
    }

    // Something may wait for it to be gone
    internal fun hasFocus(one: Component): Boolean = scopes.any { it.focus === one }

    internal fun siblings(one: Component): List<Component> = components.filter { it !== one && it.parent === one.parent }

    private companion object {
        const val NOT_VALID = "not_valid"
    }
}
