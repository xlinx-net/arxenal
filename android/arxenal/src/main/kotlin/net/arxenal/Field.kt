package net.arxenal

import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role as Part
import net.arxenal.math.Parts
import net.arxenal.math.Typist
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** What the options of all fields have. */
public interface ArxFieldOptions : ArxValueOptions {
    /** Drawn above the box. */
    public val label: String

    /** Its id for others. */
    public val id: String

    /** How wide it is. */
    public val width: Width

    /** It has to have something in it. */
    public val required: Boolean
}

// What is written in a field: a part of its value, or what stands between two
internal data class Piece(
    val text: String,
    // The parts that it stands for. None: it only separates.
    val first: Int,
    val count: Int = 1,
    // Room for so many digits, so that nothing moves while it is turned
    val digits: Int = 0,
    val hex: Boolean = false,
    val faint: Boolean = false,
    // Beside it, on the screen that everything is designed for
    val pad: Int = if (count > 0) 4 else 1,
    // After its text
    val icon: Icon? = null,
    // Never narrower than this
    val least: Float = 0f,
) {
    fun has(part: Int): Boolean = part in first until first + count
}

// A part as a number, for others and for a screen reader
internal data class Amount(
    val value: Int,
    val min: Int,
    val max: Int,
    // As it is written
    val words: String = "$value",
    // What its id has after that of the field, if others get it
    val end: String? = null,
    // What others hear in place of the number
    val says: String = "",
    // How far one step of it goes
    val step: Int = 1,
)

// Three things can be so in a field, and no two of them are the same
internal enum class There { Value, None, Unknown }

// What is in it. Where there is no value, `value` is what its parts say to others all the same: what one is that is made without
internal data class Held<V : Any>(val value: V, val there: There = There.Value)

/**
 * What all fields share: a label, and a box with the parts of a value. Turning goes from part to part and on to the next
 * component. A press holds a part, and turning then changes it: what is past its end starts over. The next press, a tap
 * beside it or back lets go. By a finger, a tap holds a part, and dragging up and down turns it.
 *
 * There is a value in it, or none, or nobody knows. None is a value like any other where the field allows that, and what nobody knows is never told to an app as none: see [known], [isEmpty] and [allowEmpty].
 */
@Stable
public abstract class FieldState<O : ArxFieldOptions, V : Any> internal constructor(
    initial: O,
    // Null: nobody knows it
    private val begins: String?,
) :
    ComponentState<O>(initial), ArxValueState {
    // What its options are where nobody says anything
    private val unsaid: O = initial

    // How its value is made of parts, for the options that it has now
    internal val how: Parts<V> by derivedStateOf { partsOf(options, !mayBeEmpty) }

    private var made by mutableStateOf<Held<V>?>(null)

    // From before the activity was made again, until its options say how to read that
    private var kept: String? = null
    private var needed by mutableStateOf(false)
    private var allows by mutableStateOf<Boolean?>(allowOf(initial))
    private var turnedAway by mutableStateOf<Reason?>(null)

    // What a real keyboard made of it since the dial came to a part
    private val typist = Typist()

    // What was typed into the part that the dial is on, which it may not have yet
    internal var typedSoFar by mutableStateOf("")
        private set

    private fun startOver() {
        typist.begin()
        typedSoFar = ""
    }

    // The digit that turning changes, where a part has several places
    private var place by mutableIntStateOf(0)
    private var dragged = 0
    private var rows = 1

    // How large the letters are that fit
    private var size = 0

    // Which part a screen reader is on
    private var read by mutableIntStateOf(0)

    internal var state: Held<V>
        get() = made ?: kept?.let { heldFor(if (it == UNKNOWN) null else it) } ?: atFirst
        set(value) {
            made = value
        }

    internal val current: V get() = state.value

    // What is in it before anybody says something
    private val atFirst: Held<V> get() = heldFor(begins) ?: Held(how.start)

    // What an app says is in it. Null: it can't show that
    internal fun heldFor(text: String?): Held<V>? = when {
        text == null -> Held(how.start, There.Unknown)
        text.isEmpty() && !hasBlank && canHaveNone -> Held(how.start, There.None)
        else -> how.hold(text)?.let { Held(it) }
    }

    private fun isSame(one: Held<V>, other: Held<V>) = one.there == other.there && (one.there != There.Value || how.same(one.value, other.value))

    // `needed`: there has to be something in it
    internal abstract fun partsOf(options: O, needed: Boolean): Parts<V>

    // The option `value`, as text. Null: nobody knows it
    internal abstract fun valueOf(options: O): String?

    // The option `allow_empty`. Null: nobody says anything about it
    internal open fun allowOf(options: O): Boolean? = null

    // --- A value, none, and what nobody knows

    // Its value can be nothing by itself, as a text can: there is none then
    internal open val hasBlank: Boolean get() = false
    internal open val isBlank: Boolean get() = false

    // It has the place for none, if it may be empty. One that never has can't be unknown either
    internal open val offersNone: Boolean get() = true

    /** Whether somebody knows what is in it. If not it shows as `--` and isn't valid. */
    public open val known: Boolean get() = state.there != There.Unknown

    /** Whether there is none, and that is known. */
    public open val isEmpty: Boolean get() = known && (state.there == There.None || isBlank)

    internal val hasValue: Boolean get() = known && !isEmpty

    // The same for one whose value is a number
    internal fun numberOf(value: Int): FieldNumber = if (!known) FieldNumber.Unknown else if (isEmpty) FieldNumber.None else FieldNumber(value)

    internal fun putNumber(to: FieldNumber): Boolean = if (to.text == null) true.also { setUnknown() } else put(to.text)

    /** Nobody knows any more what is in it, which isn't the same as none. Doesn't call back, and does nothing for tags and a gradient: no option can say that of these, so they are always known. */
    public open fun setUnknown() {
        if (known && offersNone) replace(Held(how.start, There.Unknown))
    }

    /** There is none from now on, if [allowEmpty] or [required] lets it have none. A field for letters or a code can always have none. Doesn't call back. */
    public open fun clear() {
        if (canHaveNone) heldFor("")?.let { if (it != state) replace(it) }
    }

    /**
     * What the app says is in it, as if it had begun with this. One that won't do is in it all the same, and it says why: [whyNot]. What it can't show at all leaves what was there. A number is a text here as well, and the empty text is
     * none, where there can be none. Doesn't call back.
     */
    public open fun holdValue(text: String) {
        val to = heldFor(text) ?: return
        if (!isSame(to, state)) replace(to)
    }

    /**
     * Whether there may be none: the empty text is a value like any other then, and at the end of the box is a place that says so at once, by a dial and by a finger. Null goes by the kind of field: one for letters or for a code may be empty
     * and has no such place, and any other may not. [required] counts before it. What is in it stays.
     */
    public var allowEmpty: Boolean?
        get() = allows
        set(value) {
            if (value == allows) return
            allows = value
            changed()
        }

    internal val mayBeEmpty: Boolean get() = !required && (allows ?: hasBlank)

    // It can show it, also where it won't do then
    private val canHaveNone: Boolean get() = canHaveNone(allows, required)

    private fun canHaveNone(allows: Boolean?, required: Boolean) = required || (allows ?: hasBlank)

    // Why the empty text won't do, or null
    internal open fun whyNone(): Reason? = if (mayBeEmpty) null else because("required")

    // The parts of its value that the dial goes to
    internal open val partCount: Int get() = how.count(current)

    // What nobody knows is one place
    private val partsThere: Int get() = if (known) partCount else 1

    // So many of its last parts are none of its value, such as an eye
    internal open val besideValue: Int get() = 0

    private val noneRoom: Float get() = if (allows == true && !required && offersNone) theme.noneWide else 0f
    internal val hasNonePlace: Boolean get() = noneRoom > 0 && !isEmpty

    // The dial is there. For what is drawn, and for what it does
    internal val showsNone: Boolean get() = hasNonePlace && focusedStop == partsThere
    internal val onNone: Boolean get() = hasNonePlace && stage?.let { it.focused === this && it.focusedStop == partsThere } == true
    private val noneBox: Box get() = Box(wide - side - noneRoom, head, noneRoom, tall - head)

    // A person says that there is none, in one go: they are done with it, too. The dial is on its first part then, and holds nothing
    private fun takeNone() {
        stage?.go(this, 0, false) {
            (this as? TypingState<*, *>)?.stopTyping()
            startOver()
            takeWhole("")
        }
    }

    // True if a finger was on that place
    internal fun tappedNone(x: Float, y: Float): Boolean {
        if (!hasNonePlace || !noneBox.contains(x, y)) return false
        reach(partsThere)
        return true
    }

    override fun activate(stop: Int) {
        if (onNone) takeNone()
    }

    // A person changed it: calls back
    internal abstract fun told()

    // --- When a person is done with it

    // It has a value of a type, and tells an app when somebody is done
    internal open val ends: Boolean get() = false

    // Calls back. True if there was somebody to call
    internal open fun tellDone(): Boolean = false

    // What was in it when somebody came. Not kept for what doesn't end, as that may be secret
    private val visit = Visit()
    internal var isByPerson = false
        private set

    internal fun sayDone(): Boolean {
        if (!ends) return false
        visit.at(inIt)
        return tellDone()
    }

    override fun cameTo() {
        if (ends) visit.at(inIt)
    }

    // What the app says of the last change may be a no, and that is waited for. Who goes elsewhere is waited with
    override fun goneFrom(): Boolean {
        if (!ends || !usable || !visit.isOther || !isValid) return false
        var told = true
        onceAnswered { told = usable && visit.isOther && isValid && sayDone() }
        return told
    }

    // While a part is held: somebody means it, whether or not it is another value. What won't do stays held, and says why
    override fun enterKey(): Boolean {
        if (!ends || !holding) return super.enterKey()
        if (isHalfTyped) return true.also { refuse(because("incomplete")) }
        if (!isValid) return true
        startOver()
        forgive()
        onceAnswered { if (isValid) sayDone() }
        if (holding) stage?.letGo()
        return true
    }

    // What is typed is seen, and the value is still the one from before
    private val isHalfTyped: Boolean get() = typedSoFar.isNotEmpty() && how.isHalf(goesFrom, dialed, typedSoFar)

    // What it is called without a label, and its id then, which is the same in every language
    internal abstract val what: Word
    internal abstract val plainId: String

    // --- What it says of itself

    internal open val text: String get() = if (hasValue) how.write(current) else ""

    // The same with what nobody knows as something else than none
    private val inIt: String get() = if (known) text else UNKNOWN

    /** Whether it will do as it is. */
    public val isValid: Boolean get() = whyNot() == null

    /** Why it won't do as it is, or null. */
    public open fun whyNot(): Reason? = if (!known) because("not_known") else if (state.there == There.None) whyNone() else how.problem(current)?.let { because(it) }

    /** Why a text isn't a value for it, or null if it is one. */
    public open fun whyNot(text: String): Reason? = if (text.isEmpty()) whyNone() else how.whyNot(text)?.let { because(it) }

    /**
     * Why the text that was just pasted wasn't taken, or null if it was. It is taken whole or not at all. What is in the
     * field is as good as before, so neither [isValid] nor [whyNot] change. It goes away once something else happens in the
     * field.
     */
    public val refused: Reason? get() = turnedAway

    internal fun refuse(why: Reason) {
        turnedAway = why
    }

    internal fun forgive() {
        turnedAway = null
    }

    /** It has to have something in it. While it is empty it isn't valid. */
    public var required: Boolean
        get() = needed
        set(value) {
            if (value == needed) return
            needed = value
            changed()
        }

    override val wantedId: String get() = idOr(options.id, options.label, plainId)
    override val width: Width get() = options.width

    override fun labelOf(options: O): String = options.label

    override val ownName: String get() = label.ifEmpty { word(what) }
    override val saysNow: Boolean get() = true

    override fun accept(last: O?, now: O) {
        val couldHaveNone = canHaveNone
        val was = !mayBeEmpty
        if (last?.required != now.required) required = now.required
        if (last == null || allowOf(last) != allowOf(now)) allowEmpty = allowOf(now)
        if (last == null) {
            made = state
            kept = null
        } else {
            // Of another kind, such as more bytes: it stays if it still makes sense
            val old = partsOf(last, was)
            // What there may be no more doesn't
            fun lasts(value: V) = old.write(value).let { old.hold(it) == null || how.hold(it) != null }
            made = made?.let { (value, there) ->
                when {
                    there == There.Unknown || there == There.None && canHaveNone -> Held(how.start, there)
                    there == There.None -> null
                    how.count(value) == old.count(value) && how.fits(value) && lasts(value) -> Held(value)
                    else -> how.hold(old.kept(value))?.let { Held(it) }
                }
            }
            // The app says the same value as before, and that can't be shown any more. One that is made with it begins with another
            val said = valueOf(now)
            val couldBe = said != null && (said.isEmpty() && couldHaveNone || old.hold(said) != null)
            if (couldBe && said == valueOf(last) && said != valueOf(unsaid) && heldFor(said) == null) made = atFirst
        }
    }

    override fun sayingOf(options: O): Any? = valueOf(options)

    // What it shows for what the app says. Null: it can't show that. A number that stands for none, such as -1 for a prefix, is what it is at first
    internal fun shownFor(options: O): Held<V>? = valueOf(options).let { said -> heldFor(said) ?: if (!said.isNullOrEmpty() && said == valueOf(unsaid)) atFirst else null }

    override fun unsay() {
        if (atFirst != state && !waits { unsay() }) replace(atFirst)
    }

    override fun canShow(options: O): Boolean {
        val said = valueOf(options) ?: return true
        val needed = options.required || !(allowOf(options) ?: hasBlank)
        return said.isEmpty() && (hasBlank || canHaveNone(allowOf(options), options.required)) || partsOf(options, needed).hold(said) != null
    }

    // One that isn't valid is so, too, and says it. What it can't show leaves what it had
    override fun assign(now: O, first: Boolean) {
        val to = shownFor(now) ?: return
        // What it was told is all that an app says. The field may know more, such as which day of the month was wanted
        if (!isSame(to, state)) replace(to)
    }

    override fun save(): Any? = if (!known) UNKNOWN else if (state.there == There.None) "" else how.kept(current)

    override fun restore(saved: Any) {
        kept = saved as? String
    }

    internal open fun replace(to: Held<V>) {
        forgive()
        state = to
        changed()
    }

    internal fun replace(to: V): Unit = replace(Held(to))

    // The same by a person, and not by the app
    internal fun replaceByPerson(to: V) {
        isByPerson = true
        try {
            replace(Held(to))
        } finally {
            isByPerson = false
        }
    }

    override fun changed() {
        super<ComponentState>.changed()
        if (ends) visit.become(inIt, isByPerson)
    }

    // --- From code and from a person

    internal fun put(text: String): Boolean {
        if (whyNot(text) != null) return false
        val to = heldFor(text) ?: return false
        if (to != state) replace(to)
        return true
    }

    private fun putByPerson(text: String): Boolean {
        isByPerson = true
        try {
            return put(text)
        } finally {
            isByPerson = false
        }
    }

    // All at once. False, and nothing changed, if it isn't valid.
    internal open fun take(text: String): Boolean {
        val before = state
        if (!putByPerson(text)) return false
        forgive()
        given = state
        if (state != before) told()
        return true
    }

    // What somebody gave last, all at once. By the time that the app was told there may be something else
    private var given: Held<V>? = null

    // Unless the app put something else there. That is its own, and it hears of none of it
    internal fun ifItStays(then: () -> Unit) {
        val to = given ?: return
        given = null // It may be secret, and isn't kept
        onceAnswered { if (isSame(to, state)) then() }
    }

    // False if that is what it was
    internal fun change(part: Int, steps: Int, place: Int): Boolean = become(how.turned(goesFrom, part, steps, place))

    // What a hand goes on from: what there is, or what one begins with
    internal val goesFrom: V get() = if (hasValue || state.there == There.Value) current else how.begun

    // Somebody says what this part is to be, which was that so far to others. False, and nothing changed, if it can't be that
    internal open fun set(part: Int, to: Int, from: Int): Boolean {
        change(part, to - from, -1)
        return true
    }

    internal fun become(to: V): Boolean {
        forgive()
        val had = state.there == There.Value
        if (had && to == current) return false
        val same = had && how.same(to, current)
        replaceByPerson(to)
        if (!same) told()
        return !same
    }

    // --- What is typed on a real keyboard, and pasted. By then the dial is on it

    override val takesKeys: Boolean get() = true

    // Who types sees where that goes, also without a dial
    override val typedInto: Boolean get() = true

    // The last part was filled
    internal open fun ended() = Unit

    // While a letter does what it does, the dial that comes to another number is still where somebody types
    private var isTyping = false

    private fun goBy(after: Typist.After<V>) {
        isTyping = true
        if (after.said || state.there == There.Value) become(after.value)
        isTyping = false
        typedSoFar = typist.typed
        // There may be fewer parts by now, with the dial beyond them
        val part = after.part.coerceIn(0, max(0, partsThere - 1))
        if (part != stage?.focusedStop) {
            typist.goesOn = true
            stage?.focus(this, part, true)
            typist.goesOn = false
        }
        if (after.ended) onceAnswered { if (known && how.same(after.value, current)) ended() }
    }

    override fun typed(letter: String): Boolean {
        goBy(typist.type(how, goesFrom, dialed, letter))
        return true
    }

    override fun erase(): Boolean {
        if (state.there != There.Value && typist.typed.length <= 1) { // There is nothing to take away
            val part = max(0, dialed - 1)
            startOver()
            if (part != stage?.focusedStop) stage?.focus(this, part, true)
        } else {
            goBy(typist.erase(how, goesFrom, dialed))
        }
        return true
    }

    // Taken whole, or not at all: then it says why
    override fun paste(text: String): Boolean {
        val all = text.trim(::isSpace)
        if (!usable || all.isEmpty()) return false
        startOver()
        if (take(all)) return true
        refuse(whyNot(all) ?: because("not_valid"))
        return false
    }

    override fun stopReached(stop: Int) {
        if (!typist.goesOn) startOver()
    }

    override fun stopShifted(stop: Int) {
        if (!isTyping) stopReached(stop)
    }

    override fun left(): Unit = forgive()

    // --- The dial

    final override val stops: Int get() = partsThere + if (hasNonePlace) 1 else 0

    // How many places its value has, how many come after these, such as an eye, and whether there is one for none after all
    private data class Places(val ofValue: Int, val beside: Int, val hasNone: Boolean)

    private val placesNow: Places get() = (if (known) besideValue else 0).let { Places(partsThere - it, it, hasNonePlace) }

    // As they were when the dial was put on one of them, or looked at last
    private var places: Places? = null

    override fun placedAt(stop: Int) {
        places = placesNow
    }

    // Who is on a part of the value stays on it, or on the last one if there are fewer by now, and never comes to an eye or to the place for none by that: the next press would show or take away what nobody meant. Who is on one of these stays on it, whatever
    // its number is by now, and is on the last part once it is gone. What has names for its places goes by these
    override fun placeNow(stop: Int): Int {
        val now = placesNow
        val was = places ?: now
        places = now
        if (was == now || !offersNone) return stop
        val past = stop - was.ofValue
        return when {
            past < 0 -> min(stop, now.ofValue - 1)
            was.hasNone && past == was.beside -> if (now.hasNone) now.ofValue + now.beside else now.ofValue - 1
            else -> if (past < now.beside) now.ofValue + past else now.ofValue - 1
        }.coerceAtLeast(0)
    }

    override val holds: Boolean get() = !onNone

    override fun holdsAt(stop: Int): Boolean = !(hasNonePlace && stop == partsThere)
    override val upIsMore: Boolean get() = true
    override val marksFocus: Boolean get() = true

    // The part that the dial is on
    internal val dialed: Int
        get() = if (onNone) 0 else (stage?.let { if (it.focused === this) it.focusedStop else 0 } ?: 0).coerceIn(0, max(0, partsThere - 1))

    override fun taken() {
        place = 0
    }

    override fun turned(steps: Int) {
        startOver()
        if (!known) return forgive() // Nobody knows what one step more would be
        val part = dialed
        change(part, steps, if (how.places(current, part) > 0) place else -1)
    }

    override fun nextPart(): Boolean {
        startOver()
        forgive()
        if (!known) return false
        val part = dialed
        if (place + 1 < how.places(current, part)) {
            place++
            return true
        }
        if (!how.goesOn || part + 1 >= partsThere) return false
        stage?.focus(this, part + 1, true)
        return true
    }

    // --- To others

    // The whole of it, or empty
    internal open val whole: String get() = text

    // A part as a number. Others get those with an `end`.
    internal open fun amountOf(part: Int): Amount? = null

    internal open fun partLabel(part: Int): String = word(Word.Part, "${part + 1}")

    internal fun Affordance.asField(): Affordance = copy(required = this@FieldState.required, whyNot = this@FieldState.whyNot())

    // What is in it, for others and for who hears it
    internal open val toldValue: String get() = if (!known) word(Word.NotKnown) else if (isEmpty) word(Word.NotSet) else whole.ifEmpty { word(Word.NotSet) }

    override fun describe(): List<Affordance> = buildList {
        add(about(Kind.Action).copy(label = word(Word.LabelAndValue, called, toldValue)).asField())
        for (i in 0 until partCount) {
            val one = amountOf(i) ?: continue
            if (one.end == null) continue
            add(
                about(Kind.Range).copy(
                    id = id + one.end,
                    label = word(Word.LabelAndPart, called, partLabel(i)),
                    changed = false, // Said of all of it
                    now = "",
                    value = one.value.toFloat(),
                    min = one.min.toFloat(),
                    max = one.max.toFloat(),
                    step = one.step.toFloat(),
                    unknown = !known,
                    says = one.says.takeIf { known && it.isNotEmpty() },
                ),
            )
        }
    }

    override fun perform(id: String, operation: Operation): Outcome {
        if (id == this.id) return performAll(operation)
        val part = (0 until partCount).firstOrNull { amountOf(it)?.end?.let { end -> this.id + end } == id } ?: return Outcome.Unknown
        val one = amountOf(part) ?: return Outcome.Unknown
        when (operation) {
            is Operation.Nudge -> {
                val around = operation.steps % ((one.max - one.min) / one.step + 1) == 0
                if (!known || state.there == There.None && around || !change(part, operation.steps, -1)) return Outcome.NoEffect
            }
            is Operation.Set -> {
                val to = operation.value
                if (operation.option.isNotEmpty() || !(to >= one.min && to <= one.max)) return Outcome.BadArguments
                if (!set(part, to.roundToInt(), one.value)) return Outcome.BadArguments
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }

    internal open fun performAll(operation: Operation): Outcome {
        val text = when (operation) {
            is Operation.Set -> if (operation.option.isEmpty() && !operation.none) return Outcome.BadArguments else operation.option // Nothing was said, and that isn't none
            is Operation.Invoke -> {
                if (operation.option.isEmpty() && !operation.none) {
                    stage?.turnTo(this, dialed)
                    return Outcome.Done
                }
                operation.option
            }
            else -> return Outcome.Unsupported
        }
        return if (takeWhole(text)) Outcome.Done else Outcome.BadArguments
    }

    // Somebody gave all of it at once, so they are done, also if it is so already
    internal open fun takeWhole(text: String): Boolean = take(text).also { if (it) ifItStays { sayDone() } }

    // One number and nothing else is a range itself. To its end and no further, as others see a number and not a wheel.
    internal fun asNumber(value: Int, min: Int, max: Int, now: String = ""): List<Affordance> = listOf(
        about(Kind.Range).copy(
            label = if (now.isEmpty() || !hasValue) called else word(Word.LabelAndValue, called, now),
            value = value.toFloat(),
            min = min.toFloat(),
            max = max.toFloat(),
            unknown = !hasValue, // It has no number then. Whether there is none, or nobody knows, is in its words
            says = if (isEmpty) word(Word.NotSet) else null,
        ).asField(),
    )

    internal fun performNumber(operation: Operation, value: Int, min: Int, max: Int, write: (Int) -> String): Outcome = when (operation) {
        is Operation.Nudge -> {
            val to = (value.toLong() + operation.steps).coerceIn(min.toLong(), max.toLong()).toInt()
            if (hasValue && to != value && take(write(to))) Outcome.Done else Outcome.NoEffect
        }
        is Operation.Set -> {
            val to = if (operation.option.isNotEmpty() || operation.none) {
                operation.option
            } else if (operation.value >= min && operation.value <= max) {
                write(operation.value.roundToInt())
            } else {
                null
            }
            if (to != null && takeWhole(to)) Outcome.Done else Outcome.BadArguments
        }
        else -> Outcome.Unsupported
    }

    // What is drawn as wrong: what was just pasted, or what is in it
    internal val wrong: Reason? get() = refused ?: whyNot()?.takeIf { it.isWrong }

    // Across from the label. What is wrong comes first, then what it is elsewhere, and what is only missing after that
    internal open val across: String
        get() = wrong?.words ?: if (now.isNotEmpty()) nowWords else noneAcross ?: whyNot()?.words ?: note

    // That there is none, where that is a value like any other, and what a press would say now
    internal val noneAcross: String? get() = if (showsNone || allows == true && isEmpty && whyNot() == null) word(Word.None) else null

    // --- A screen reader has all of it as one thing, whose parts can be changed one after the other

    override fun voice(): Voice {
        val count = partCount
        val part = read.coerceIn(0, max(0, count - 1))
        val one = if (known) amountOf(part) else null
        val why = wrong?.words
        val state = listOfNotNull(toldValue, if (one != null && hasValue && count > 1) "${partLabel(part)} ${one.words}" else null, why)
        return Voice(
            called,
            state = joined(state),
            range = one?.let { Affordance("", kind = Kind.Range, value = it.value.toFloat(), min = it.min.toFloat(), max = it.max.toFloat(), step = it.step.toFloat()) },
            enabled = enabled,
            put = one?.let { { to -> set(part, min((to / it.step).roundToInt(), it.max / it.step) * it.step, it.value) } }, // To the nearest that it can be, as a hand on a slider has no number
            write = { text -> (if (text.isEmpty()) take(text) else paste(text)).also { if (it) ifItStays { sayDone() } } }, // All of it at once
            live = refused != null,
            actions = if (one == null || count < 2) {
                emptyList()
            } else {
                listOf((part + 1) % count, (part - 1).mod(count)).distinct().map { next -> partLabel(next) to { read = next } }
            },
        )
    }

    // The place for none is a button of its own
    override fun voices(): List<Voice> = if (!hasNonePlace) emptyList() else {
        listOf(Voice(word(Word.LabelAndPart, called, word(Word.None)), Part.Button, enabled = enabled, press = { reach(partsThere) }, box = { noneBox }))
    }

    // --- How it looks

    internal abstract fun pieces(open: Boolean): List<Piece>

    // The same, or two hyphens for what nobody knows, until somebody types
    private fun shownPieces(open: Boolean): List<Piece> = if (known || typedSoFar.isNotEmpty()) pieces(open) else UNKNOWN_PIECES

    // Across from the label
    internal open val note: String get() = ""

    // There may be one, so it gets its room
    internal open val hasNote: Boolean get() = false

    // Into more than one row
    internal open val breaks: Boolean get() = false

    internal open fun rowOf(part: Int, rows: Int): Int = part * rows / 8

    // Each part has its row, whether or not somebody turns it
    internal open val keepsRows: Boolean get() = false

    // All of them in as many rows as they need
    internal open val wraps: Boolean get() = false

    // It has any number of parts, so not all of them may be in view
    internal open val scrolls: Boolean get() = false

    // Each part has a box of its own
    internal open val boxed: Boolean get() = false

    // Room at the ends of the box, for something beside the parts
    internal open val aside: Float get() = 0f
    internal open val beyond: Float get() = 0f

    internal open fun paintAside(pen: Pen, box: Box, ground: Color) = Unit

    internal open fun paintBeyond(pen: Pen, box: Box, ground: Color) = Unit

    // Something else shows what is in it, such as the text field of the system
    internal open val covered: Boolean get() = false

    // The same for one part of it
    internal open fun covers(part: Int): Boolean = covered

    private val side: Float get() = theme.px(Sizes.fieldPad)
    private val face: Face get() = theme.run { listOf(title, text, small)[size] }

    private fun rowHigh(face: Face) = theme.high(Sizes.fieldRow, face.cap + theme.px(22))

    internal val head: Float
        get() = when {
            label.isEmpty() && !hasNote && !required && now.isEmpty() -> 0f
            else -> theme.high(Sizes.fieldHead, theme.body.cap * 1.8f)
        }

    private fun wide(piece: Piece, face: Face): Float {
        val letters = if (piece.hex) "0123456789abcdef" else "0123456789"
        val room = if (piece.digits > 0) piece.digits * letters.maxOf { face.width("$it") } else 0f
        val pad = if (theme.tiny) (if (piece.pad > 1) 4f else 0f) else 2 * theme.px(piece.pad)
        return max(max(face.width(piece.text), room) + iconWide(piece), piece.least) + pad
    }

    private fun iconWide(piece: Piece): Float {
        if (piece.icon == null) return 0f
        return theme.icon(Size.Small) * 0.8f + if (piece.text.isEmpty()) 0f else theme.wordsGap / 2
    }

    // In the size of most text, as many beside each other as fit
    private fun wrap(room: Float) {
        size = if (theme.tiny) 2 else 1
        rows = 1
        var used = 0f
        for (piece in pieces(false)) {
            val wide = min(wide(piece, face), room)
            if (used > 0 && used + wide > room) {
                rows++
                used = 0f
            }
            used += wide
        }
    }

    // As large as possible in as few rows as possible, but rather two rows than small ones
    private fun fit(room: Float) {
        val tiny = theme.tiny
        val all = pieces(true)
        for (rows in 1..4) {
            for (size in (if (tiny) 2 else 0)..(if (rows == 1 && breaks && !tiny) 1 else 2)) {
                this.rows = rows
                this.size = size
                val wides = FloatArray(rows)
                var row = 0
                for (piece in all) {
                    if (piece.count > 0) row = rowOf(piece.first, rows)
                    wides[row] += wide(piece, face)
                }
                if (wides.max() <= room) return
            }
            if (!breaks) return // As small as it gets
        }
    }

    override fun measure(width: Float?): Extent {
        val t = theme
        val wide = width ?: t.metrics.column.value
        rows = 1
        size = if (t.tiny) 2 else 1
        val room = wide - 2 * side - aside - beyond - noneRoom
        if (wraps) wrap(room) else if (!scrolls) fit(room)
        return Extent(wide, head + max(t.control(Size.Medium), rows * rowHigh(face) + t.px(Sizes.fieldBoxIsRowsAnd)))
    }

    private class Cell(val piece: Piece, val box: Box, val seen: Boolean = true)

    private fun cells(wide: Float = this.wide, tall: Float = this.tall): List<Cell> {
        val face = face
        val left = side + aside
        val room = wide - left - side - beyond - noneRoom
        val high = rowHigh(face)
        val open = held
        val byRow = open || keepsRows
        val pieces = shownPieces(open)
        val wides = pieces.map { min(wide(it, face), if (wraps) room else Float.MAX_VALUE) }
        val all = wides.sum()
        // Open, each part has its row. Shortened, they follow each other.
        val lines = mutableListOf(0f)
        val at = pieces.mapIndexed { i, piece ->
            val next = if (i + 1 < pieces.size && pieces[i + 1].count == 0) wides[i + 1] else 0f
            val starts = if (byRow) rowOf(piece.first, rows) >= lines.size else lines.last() > 0 && lines.last() + wides[i] + next > room
            if (rows > 1 && all > room && piece.count > 0 && starts) lines += 0f
            lines[lines.lastIndex] += wides[i]
            lines.lastIndex
        }
        val top = head + (tall - head - lines.size * high) / 2
        var row = -1
        var x = 0f
        val placed = pieces.mapIndexed { i, piece ->
            if (at[i] != row) {
                row = at[i]
                x = left + max(0f, (room - lines[row]) / 2)
            }
            Cell(piece, Box(x, top + row * high, wides[i], high)).also { x += wides[i] }
        }
        if (!scrolls || all <= room) return placed
        // The part that the dial is on is in view
        val on = if (focusedStop >= 0) placed.lastOrNull { it.piece.has(dialed) } else null
        val by = if (on == null) 0f else (on.box.cx - left - room / 2).coerceIn(0f, all - room)
        return placed.map { cell ->
            val box = cell.box.copy(x = cell.box.x - by, w = if (placed.size == 1) room else cell.box.w)
            Cell(cell.piece, box, box.x >= left - 1 && box.right <= left + room + 1)
        }
    }

    override fun stopBox(stop: Int): Box =
        (if (hasNonePlace && stop == partsThere) noneBox else cells().find { it.piece.has(stop) }?.box)?.inset(0f, if (theme.tiny) 1f else theme.px(3)) ?: Box.None

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(stopBox(stop).h), theme.px(12))

    internal val box: Box get() = Box(0f, head, wide, tall - head)

    internal val beyondBox: Box get() = Box(wide - side - noneRoom - beyond, head, beyond, tall - head)

    // Where one part is in a field of this width, before that was laid out
    internal fun placeOf(part: Int, width: Float): Box =
        measure(width).let { size -> cells(size.w, size.h).find { it.piece.has(part) }?.box ?: Box.None }

    // Where the parts are, for what covers them
    internal fun inside(width: Float): Box =
        measure(width).let { Box(side + aside + theme.px(4), head, it.w - 2 * side - aside - beyond - noneRoom - 2 * theme.px(4), it.h - head) }

    // A finger gets all of a part. The mark leaves room for what is beside it.
    private fun mark(): Box {
        if (showsNone) return stopBox(partsThere)
        val cell = cells().find { it.piece.has(dialed) } ?: return stopBox(dialed) // It isn't one of the parts
        return stopBox(dialed).inset(if (theme.tiny) 0f else theme.px(max(4, cell.piece.pad) - 4), 0f)
    }

    private val around: Drawn
        get() = controlLook(theme, if (theme.skin.oneBit) Variant.Outline else Variant.Soft, Tone.Neutral, Now(), behind).copy(deep = false)

    override fun paintAfter(pen: Pen) {
        if (focusedStop >= 0) pen.focus(mark(), stopRadius(dialed), held)
    }

    internal fun paintHead(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val on = t.on(behind)
        val wrong = wrong != null
        val inset = if (tiny) 0f else t.px(4)
        val space = if (tiny) 2f else t.px(8)
        val icon = if (!wrong) 0f else if (tiny) 9f else t.icon(Size.Small)
        val across = if (tiny && wrong) "" else across
        var end = wide - inset
        if (across.isNotEmpty()) {
            val words = min(t.small.width(across), wide - inset - icon)
            val color = if (wrong) on.words.danger else on.muted
            pen.text(t.small, across, Box(end - words, 0f, words, head), Align.Right, color)
            end -= words + space
        }
        if (wrong) {
            pen.icon(Icons.warning, end - icon / 2, head / 2, icon, on.words.danger)
            end -= icon + space
        }
        val dot = if (changed) t.px(Sizes.formDot) else 0f
        val gap = if (dot > 0) space else 0f
        val words = min(t.body.width(label) + 1, max(0f, end - inset - dot - gap))
        pen.text(t.body, label, Box(inset, 0f, words, head), Align.Left, on.text)
        if (dot > 0) pen.disc(inset + words + gap + dot / 2, head / 2, dot / 2, on.marks.primary)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val wrong = wrong != null
        if (head > 0) paintHead(pen)
        val all = box
        val radius = min(t.controlRadius(all.h), t.px(24))
        val look = around
        val ground = if (look.filled) look.fill else behind
        val on = t.on(ground)
        val thick = if (tiny) 1f else 2 * t.stroke
        if (!boxed) {
            pen.box(all, radius, look)
            if (wrong) pen.frame(all, radius, on.marks.danger, thick)
        }
        if (aside > 0) paintAside(pen, Box(side, head, aside, all.h), ground)
        if (beyond > 0) paintBeyond(pen, beyondBox, ground)
        if (hasNonePlace) pen.none(noneBox, ground)
        val part = if (focusedStop >= 0 && !showsNone) dialed else -1
        for (cell in cells()) {
            if (!cell.seen) continue
            val piece = cell.piece
            if (boxed && piece.count > 0) {
                val one = stopBox(piece.first).inset(if (tiny) 0f else t.px(2), 0f)
                pen.box(one, stopRadius(piece.first), look)
                if (wrong) pen.frame(one, stopRadius(piece.first), on.marks.danger, thick)
            }
            if (covered || piece.count > 0 && covers(piece.first)) continue
            var ink = if (piece.faint || piece.count == 0) on.muted else look.ink
            if (held && part >= 0 && piece.has(part)) {
                val lit = controlLook(t, Variant.Solid, Tone.Primary, Now(), ground).copy(deep = false)
                val mark = mark()
                pen.box(mark, stopRadius(part), lit)
                ink = lit.ink
                if (known && how.places(current, part) > 0) { // Which digit
                    val left = cell.box.x + (cell.box.w - face.width(piece.text)) / 2
                    val from = face.width(piece.text.take(place))
                    val wide = face.width(piece.text.take(place + 1)) - from
                    pen.rect(Box(left + from, mark.bottom - if (tiny) 1f else t.px(6), wide, if (tiny) 1f else t.px(3)), 0f, ink)
                }
            }
            if (piece.icon == null) {
                // What stands close to both sides has less room than it is wide
                val more = if (piece.pad < 0) 2 * t.px(-piece.pad) else 0f
                pen.text(face, piece.text, cell.box.inset(-more, 0f), Align.Center, ink)
                continue
            }
            val icon = t.icon(Size.Small) * 0.8f
            val gap = iconWide(piece) - icon
            val words = min(face.width(piece.text), cell.box.w - icon - gap - if (tiny) 2f else 2 * t.px(8))
            val left = cell.box.cx - (words + gap + icon) / 2
            pen.text(face, piece.text, cell.box.copy(x = left, w = words + 1), Align.Left, ink)
            pen.icon(piece.icon, left + words + gap + icon / 2, cell.box.cy, icon, ink)
        }
    }

    // --- A finger

    // Like a wheel, once it is held: before that, the finger may want to scroll the page
    override fun touch(touch: Touch): Boolean {
        if (touch.phase == Touch.Phase.Down) dragged = 0
        if (touch.phase != Touch.Phase.Drag || !held || dragged == 0 && !touch.along) return false
        val steps = (-touch.dy / max(1f, theme.px(20))).toInt() - dragged
        dragged += steps
        if (steps != 0) turned(steps)
        return true
    }

    override fun tapped(x: Float, y: Float) {
        if (tappedNone(x, y)) return
        val on = (0 until partsThere).firstOrNull { stopBox(it).contains(x, y) }
        if (on == null) {
            stage?.tappedBeside()
            return
        }
        reach(on) {
            val places = how.places(current, on)
            val box = stopBox(on)
            if (known && places > 0) place = ((x - box.x) * places / max(1f, box.w)).toInt().coerceIn(0, places - 1)
        }
    }

    private companion object {
        // No text has this in it
        const val UNKNOWN = "\u0000"
        val UNKNOWN_PIECES = listOf(Piece("--", 0, faint = true))
    }
}

// What isn't part of a text that is pasted, at its ends
internal fun isSpace(letter: Char): Boolean = letter in " \t\r\n"
