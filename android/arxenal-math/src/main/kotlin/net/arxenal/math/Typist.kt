package net.arxenal.math

/**
 * What a real keyboard makes of a value of [Parts]. It goes from part to part by itself: when nothing more fits into one, at
 * what stands between two, and at a letter that only makes sense in the next one. It remembers what was typed since the
 * dial came, and gives back what to do; the value and the part that the dial is on are with whoever asks.
 */
public class Typist {
    // What was typed into this part since the dial came to it, and all of it, whatever the parts made of that
    private var run = ""
    private var all = ""

    // There is nothing in this part to take away any more
    private var cleared = false

    /** What was typed into the part that the dial is on since it came there. */
    public val typed: String get() = run

    /** Somebody follows what this said, so a dial that comes to another part doesn't begin anew. */
    public var goesOn: Boolean = false

    /** What to do. */
    public data class After<V : Any>(
        /** What the value is now. */
        val value: V,
        /** The part that the dial is on, which is held. */
        val part: Int,
        /** The last part was filled. */
        val ended: Boolean = false,
        /** Something was said about the value, also if it is what it was before. So one that had none has this one now. */
        val said: Boolean = false,
    )

    /** The dial came to a part, or something else was done with the value. */
    public fun begin() {
        run = ""
        all = ""
        cleared = false
    }

    /** One letter. */
    public fun <V : Any> type(parts: Parts<V>, value: V, part: Int, letter: String): After<V> {
        all += letter
        (parts.together(all) ?: parts.anywhere(value, letter))?.let { return goTo(it, parts.count(it) - 1, true) }
        return into(parts, value, part, letter)
    }

    private fun <V : Any> goTo(value: V, part: Int, said: Boolean = false): After<V> {
        run = ""
        cleared = false
        return After(value, part, said = said)
    }

    private fun <V : Any> into(parts: Parts<V>, value: V, from: Int, letter: String): After<V> {
        val part = if (run.isEmpty()) parts.startsAt(value, from, letter) else from
        val last = parts.count(value) - 1
        val to = parts.after(value, part, letter.first())
        if (to >= 0) {
            // Right after a part that was full by itself, what stands behind it was passed already
            return if (run.isEmpty() && to == part + 1) After(value, part) else goTo(value, minOf(to, last))
        }
        val now = parts.entered(value, part, run + letter)
        if (now == null) { // Perhaps it is for the next one
            return if (run.isEmpty() || part >= last) After(value, part) else goTo(value, part + 1).let { into(parts, value, it.part, letter) }
        }
        run += letter
        cleared = false
        val said = parts.counts(value, part, run)
        return when {
            !parts.isFull(now, part, run) -> After(now, part, said = said)
            part < last -> goTo(now, part + 1, said)
            else -> After(now, part, ended = true, said = said)
        }
    }

    /** Backspace: takes away the last letter that was typed here, or else empties the part, or else goes to the one before. */
    public fun <V : Any> erase(parts: Parts<V>, value: V, part: Int): After<V> {
        all = ""
        if (run.length > 1) {
            run = run.dropLast(1)
            return After(parts.entered(value, part, run) ?: value, part, said = parts.counts(value, part, run))
        }
        if (part > 0 && parts.isBlank(value, part)) { // There is nothing here to see that goes away
            return goTo(parts.emptied(value, part - 1), part - 1, true).also { cleared = true }
        }
        if (!cleared) {
            run = ""
            cleared = true
            return After(parts.emptied(value, part), part, said = true)
        }
        return if (part > 0) goTo(value, part - 1) else After(value, part)
    }
}
