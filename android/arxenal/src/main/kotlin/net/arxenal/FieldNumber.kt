package net.arxenal

import androidx.compose.runtime.Immutable

/**
 * What is in a field whose value is a number: that number, or [None], where the field may be empty, or [Unknown], as nobody knows it. Those two aren't the same, and neither is 0. An app that has always a number and never says `allowEmpty`
 * writes that number itself: there is a composable for it.
 */
@Immutable
public class FieldNumber private constructor(
    /** The number, or null if there is none and if nobody knows it. */
    public val number: Int?,
    // As others write it: null is unknown, and the empty text is none
    internal val text: String?,
) {
    /** A number. */
    public constructor(number: Int) : this(number, "$number")

    /** There is none, and that is known. */
    public val isNone: Boolean get() = number == null && text != null

    /** Whether somebody knows it. None is known. */
    public val isKnown: Boolean get() = text != null

    override fun equals(other: Any?): Boolean = other is FieldNumber && other.text == text

    override fun hashCode(): Int = text.hashCode()

    override fun toString(): String = when {
        !isKnown -> "unknown"
        isNone -> "none"
        else -> "$number"
    }

    public companion object {
        /** There is none. */
        public val None: FieldNumber = FieldNumber(null, "")

        /** Nobody knows it. */
        public val Unknown: FieldNumber = FieldNumber(null, null)
    }
}
