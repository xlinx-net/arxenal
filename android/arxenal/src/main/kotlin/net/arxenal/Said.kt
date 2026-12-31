package net.arxenal

import net.arxenal.math.WordsFor
import kotlin.math.max

// Android has expressions of its own: unlike on a JVM, a brace that closes has to be escaped there, too
private val PLACE = Regex("""\{(\w+)\}""")

// In English, for where there are no resources, such as in a test. What is put in may have braces of its own.
internal fun Word.inEnglish(with: List<String>): String =
    PLACE.replace(if (one != null && with.getOrNull(counts) == "1") one else english) { place ->
        with.getOrElse(values.indexOf(place.groupValues[1])) { place.value }
    }

// Which form of a plural a number takes, as far as an Int can say it. Those that are larger keep their last digits, which some
// languages go by, and a power of two is one of the many.
internal fun quantityOf(number: String): Int {
    val whole = number.toLongOrNull() ?: return FOR_MANY
    return if (whole <= Int.MAX_VALUE) whole.toInt() else MANY + (whole % MANY).toInt()
}

private const val MANY = 1_000_000

// Parts of one thing that are read out after each other. Those that are empty are left out
internal fun Component.joined(parts: List<String>): String =
    parts.filter(String::isNotEmpty).reduceOrNull { before, after -> word(Word.Joined, before, after) }.orEmpty()

internal fun Component.joined(vararg parts: String): String = joined(parts.asList())

// The same for what are sentences of their own. One may end with a mark
internal fun Component.sentences(parts: List<String>): String = parts.filter(String::isNotEmpty).reduceOrNull { before, after ->
    word(if (before.last() in MARKS) Word.SentencesAfterAMark else Word.Sentences, before, after)
}.orEmpty()

internal fun Component.sentences(vararg parts: String): String = sentences(parts.asList())

private const val MARKS = ".!?:"

/** A component that can say in words what it shows. */
public sealed interface ArxReads {
    /** What it shows in words, for who doesn't see it. A screen reader says this. */
    public val reads: String
}

// What it says while nobody knows its value
internal val Component.notKnown: String get() = word(Word.NotKnown).let { if (label.isEmpty()) it else word(Word.LabelAndValue, label, it) }

// What says the words before a component is on a stage
private val nowhere by lazy { Stage() }

internal fun Component.word(word: Word, vararg with: String): String = (stage ?: nowhere).word(word, *with)

// Why something won't do. Without words of its own it has those of its id
internal fun Component.because(id: String, words: String = ""): Reason = (stage ?: nowhere).because(id, words)

/** What the options of everything that a person sets to a value have. */
public interface ArxValueOptions {
    /** What it is set to wasn't sent yet. An app says this, the component doesn't find out. */
    public val changed: Boolean

    /** What it is elsewhere by now, in words, if that is something else than when the person began. */
    public val now: String
}

/** What a form says about something that a person sets to a value. */
public sealed interface ArxValueState {
    /** What it is set to wasn't sent yet: it has a dot. An app says this, and takes it back. */
    public var changed: Boolean
        get() = (this as Component).unsent
        set(value) = (this as Component).say(value, elsewhere)

    /**
     * What it is elsewhere by now, in words, if that is something else than when the person began. It is said beside or
     * below it, and what it is set to stays.
     */
    public var now: String
        get() = (this as Component).elsewhere
        set(value) = (this as Component).say(unsent, value)
}

// The app's own words for a value (189 to 191). Null: it has none at all, and the kit writes its number. Empty: it has some, and none for this value, as after a hand has moved it. Then nothing is written, and who
// hears it is told that it isn't known. Words for a value beyond an end are those of the end, as that is what a component makes of it
internal fun ((Float) -> String)?.own(value: Float, min: Float, max: Float): String? =
    if (this is WordsFor) within(min, max(min, max), value) else this?.invoke(value)
