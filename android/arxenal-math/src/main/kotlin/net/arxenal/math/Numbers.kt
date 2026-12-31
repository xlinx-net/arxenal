package net.arxenal.math

/** [value] after [steps] on a wheel of [count] places from 0 on, however many steps they are. */
public fun turnedBy(value: Int, steps: Int, count: Int): Int = (value + steps.rem(count)).mod(count)

// A digit of a hexadecimal number, or -1
internal fun hexValue(letter: Char): Int = when (letter) {
    in '0'..'9' -> letter - '0'
    in 'a'..'f' -> letter - 'a' + 10
    in 'A'..'F' -> letter - 'A' + 10
    else -> -1
}

internal fun hexText(value: Int, digits: Int): String = value.toString(16).padStart(digits, '0')

// A whole number without signs, spaces or zeros in front, or null
internal fun numberIn(text: String, most: Int): Int? = when {
    text.isEmpty() || text.length > 5 || text.length > 1 && text[0] == '0' -> null
    text.any { it !in '0'..'9' } -> null
    else -> text.toInt().takeIf { it <= most }
}
