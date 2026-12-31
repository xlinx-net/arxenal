package net.arxenal.math

/** Text by its letters. A letter is one code point: an é is one, and so is an emoji. */
public object Letters {
    /** Whether this can be one line of text: no control characters, and no half of a pair. */
    public fun isText(text: String): Boolean =
        text.codePoints().noneMatch { it < 0x20 || it in 0x7F..0x9F || it in 0xD800..0xDFFF }

    /** How many letters there are. */
    public fun count(text: String): Int = text.codePointCount(0, text.length)

    // Where a letter begins. The end if there are fewer.
    private fun place(text: String, index: Int): Int =
        if (index >= count(text)) text.length else text.offsetByCodePoints(0, index.coerceAtLeast(0))

    /** One letter, or empty if there is none at this index. */
    public fun at(text: String, index: Int): String =
        if (index < 0) "" else text.substring(place(text, index), place(text, index + 1))

    /** So many letters from the start. */
    public fun first(text: String, count: Int): String = text.substring(0, place(text, count))

    /** All letters by themselves. */
    public fun all(text: String): List<String> = List(count(text)) { at(text, it) }

    /** With another letter before the one at this index. */
    public fun insert(text: String, index: Int, letter: String): String =
        place(text, index).let { text.substring(0, it) + letter + text.substring(it) }

    /** Without the letter at this index. */
    public fun remove(text: String, index: Int): String =
        if (index < 0) text else text.removeRange(place(text, index), place(text, index + 1))

    /** a to z as capitals. Nothing else changes. */
    public fun upper(text: String): String = text.map { if (it in 'a'..'z') it - 32 else it }.joinToString("")

    /** A to Z as small letters. Nothing else changes. */
    public fun lower(text: String): String = text.map { if (it in 'A'..'Z') it + 32 else it }.joinToString("")

    /** Whether each word of [wanted] is somewhere in the text. a to z are the same in capitals. */
    public fun found(text: String, wanted: String): Boolean {
        val all = upper(text)
        return upper(wanted).split(' ').all { it in all }
    }

    /**
     * The text after so many [steps] on the [wheel] at the letter [index]. The last letter, and the free place after it,
     * can also have nothing in them: that is how a text gets shorter and longer, up to [most] letters.
     */
    public fun turned(text: String, index: Int, steps: Int, wheel: String, most: Int): String {
        val count = count(text)
        val letters = all(wheel)
        val free = index >= count
        if (letters.isEmpty() || steps == 0 || free && count >= most) return text
        val places = letters.size + if (index + 1 >= count) 1 else 0 // Nothing comes after the last one
        // One that the wheel doesn't have is before the first and after the last
        val now = if (free) letters.size else letters.indexOf(at(text, index)).let { if (it < 0 && steps < 0) 0 else it }
        val next = letters.getOrElse((now + steps.rem(places)).mod(places)) { "" }
        return if (free) text + next else insert(remove(text, index), index, next)
    }
}

/** What can be typed, for a keyboard and for the wheel of a dial. */
public enum class KeyLayout(
    /** All letters that it has, in the order of a dial. What is likely at the end is next to nothing. */
    public val wheel: String,
) {
    /** Letters, numbers and signs. */
    Text(LETTERS + ".,-_'\"!?@&()/:;+*=#$%<>[]{}\\|^~` "),

    /** The same with @, point and hyphen in place of the space. */
    Email(LETTERS + "-_+!#$%&'*/=?^`{|}~\"(),:;<>[]\\.@"),

    /** The same with point, hyphen and slash in place of the space. */
    Url(LETTERS + "_~?&=%#+@!$'()*,;\"<>[]{}\\|^`:-/."),

    /** Digits, point and hyphen. */
    Number("0123456789-."),

    /** 0 to 9 and a to f. */
    Hex("0123456789abcdef"),

    /** 0 to 9. */
    Digits("0123456789"),
    ;

    /** It has a page each for letters, numbers and signs. */
    public val hasPages: Boolean get() = this == Text || this == Email || this == Url

    /** Whether it has this letter, on any page. */
    public fun has(letter: String): Boolean = Letters.count(letter) == 1 && letter in wheel
}

private const val LETTERS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"

/** What a [KeyLayout] shows at once. */
public enum class KeyPage {
    Letters,
    Numbers,
    Signs,
    ;

    /** The one that the key for pages goes to. */
    public val next: KeyPage get() = entries[(ordinal + 1) % entries.size]
}

/** How the keys of a [KeyLayout] are arranged. */
public enum class KeyShape {
    /** Ten beside each other, as on a typewriter. */
    Wide,

    /** Seven by the alphabet, for a round screen. */
    Round,

    /** Thirteen by the alphabet, in few rows. */
    Tiny,
}

/** One key. */
public data class KeyCap(
    /** What it does. */
    val does: Does,
    /** What it types. */
    val text: String = "",
    /** How wide it is, in keys. */
    val width: Float = 1f,
) {
    /** What a key does. */
    public enum class Does { Type, Shift, Delete, Page, Done }

    /** What it is called in data: its letter, or what it does. */
    public fun id(shifted: Boolean = false): String = when {
        does != Does.Type -> does.name.lowercase()
        text == " " -> "space"
        else -> if (shifted) Letters.upper(text) else text
    }
}

/** The keys of each layout, shape and page. */
public object Keys {
    private fun types(letters: String) = letters.map { KeyCap(KeyCap.Does.Type, "$it") }

    private fun ends(letters: String, shift: Boolean, width: Float) =
        (if (shift) listOf(KeyCap(KeyCap.Does.Shift, width = width)) else emptyList()) + types(letters) +
            KeyCap(KeyCap.Does.Delete, width = width)

    /** How many fit beside each other. */
    public fun across(layout: KeyLayout, shape: KeyShape): Int = when {
        shape == KeyShape.Tiny -> 13
        layout == KeyLayout.Hex -> 4
        !layout.hasPages -> 3
        shape == KeyShape.Round -> 7
        else -> 10
    }

    // What isn't a letter, a number or a sign
    private fun low(layout: KeyLayout, page: KeyPage, shape: KeyShape): List<KeyCap> {
        val tiny = shape == KeyShape.Tiny
        val wide = shape == KeyShape.Wide
        if (!layout.hasPages) {
            val each = if (tiny) 3f else 1.4f
            return listOf(KeyCap(KeyCap.Does.Delete, width = each), KeyCap(KeyCap.Does.Done, width = each))
        }
        return buildList {
            if (tiny && page == KeyPage.Letters) add(KeyCap(KeyCap.Does.Shift, width = 1.4f))
            if (tiny) add(KeyCap(KeyCap.Does.Delete, width = 1.4f))
            add(KeyCap(KeyCap.Does.Page, width = if (tiny) 3.2f else 1.4f))
            when (layout) {
                KeyLayout.Email -> addAll(types("@.-"))
                KeyLayout.Url -> addAll(types(".-/"))
                else -> add(KeyCap(KeyCap.Does.Type, " ", if (wide) 6.4f else if (tiny) 3.6f else 2.2f))
            }
            add(KeyCap(KeyCap.Does.Done, width = if (tiny) 2.4f else if (wide) 2f else 1.4f))
        }
    }

    // The low row has these on every page, so the others don't have them again
    private fun List<KeyCap>.but(low: List<KeyCap>) = filter { key -> key.does != KeyCap.Does.Type || low.none { it.text == key.text } }

    /** The rows of keys, from the top. They are as many on each page, and the last one is for what isn't a letter. */
    public fun of(layout: KeyLayout, page: KeyPage, shape: KeyShape): List<List<KeyCap>> {
        val tiny = shape == KeyShape.Tiny
        val round = shape == KeyShape.Round
        val rows = when {
            layout == KeyLayout.Digits -> if (tiny) rows("12345", "67890") else rows("123", "456", "789", "0")
            layout == KeyLayout.Number -> if (tiny) rows("123456", "7890.-") else rows("123", "456", "789", ".0-")
            layout == KeyLayout.Hex -> if (tiny) rows("01234567", "89abcdef") else rows("0123", "4567", "89ab", "cdef")
            page == KeyPage.Letters -> when {
                tiny -> rows("abcdefghijklm", "nopqrstuvwxyz")
                round -> rows("abcdefg", "hijklmn", "opqrstu") + listOf(ends("vwxyz", true, 1f))
                else -> rows("qwertyuiop", "asdfghjkl") + listOf(ends("zxcvbnm", true, 1.5f))
            }
            page == KeyPage.Numbers -> when {
                tiny -> rows("1234567890-/:", ";()&@\".,?!'*+")
                round -> rows("1234567", "890-/:;", "()&@\".,") + listOf(ends("?!'*+=", false, 1f))
                else -> rows("1234567890", "-/:;()&@\"") + listOf(ends(".,?!'*+=", false, 1.5f))
            }
            tiny -> rows("#$%^_[]{}\\", "<>|~`=")
            round -> rows("#$%^_", "[]{}\\", "<>|~`") + listOf(ends("", false, 1.5f))
            else -> rows("#$%^_[]{}\\", "<>|~`") + listOf(ends("", false, 1.5f))
        }
        val low = low(layout, page, shape)
        return rows.map { it.but(low) } + listOf(low)
    }

    private fun rows(vararg letters: String) = letters.map(::types)
}
