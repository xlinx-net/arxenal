package net.arxenal.math

/**
 * How a value is made of parts, each of which can be turned by itself: four numbers for an address, one place for each
 * letter of a name. A field is this and nothing else, so what a dial does with it can be tried without a screen.
 *
 * Reasons are ids of `reasons.json` in the catalogue. Null is no reason: the text is a value.
 */
public abstract class Parts<V : Any> {
    /** What it is before anybody gave it a value. */
    public abstract val start: V

    /** What a hand goes on from while there is no value: that is what one step of the dial, or one letter, changes. */
    public open val begun: V get() = start

    /** Reads a value. Null if this isn't one at all, whether or not it would be valid. */
    public abstract fun read(text: String): V?

    /** Writes a value as text. Empty if there is nothing in it. */
    public abstract fun write(value: V): String

    /** Why a text isn't valid. The empty one is `required`, unless there may be none here. */
    public abstract fun whyNot(text: String): String?

    /**
     * What an app says is in it, as far as it can be shown, whether or not it is valid. Null for what can't be shown: that
     * leaves what was there.
     */
    public open fun hold(text: String): V? = read(text)

    /** What an app keeps of a value, so that [hold] gives it back. */
    public open fun kept(value: V): String = write(value)

    /** Whether a value made with other options can stay as it is. */
    public open fun fits(value: V): Boolean = true

    /** Whether two values are the same for whoever is told of a change. */
    public open fun same(a: V, b: V): Boolean = a == b

    /** Why a value that is there won't do as it is, such as after a dial went through it. */
    public open fun problem(value: V): String? = whyNot(write(value))

    /** How many parts there are. */
    public abstract fun count(value: V): Int

    /** How many digits of a part a press goes through, one after the other. 0 if the whole part turns. */
    public open fun places(value: V, part: Int): Int = 0

    /** A press goes on from a part to the next one, and lets go after the last. */
    public open val goesOn: Boolean get() = false

    /** The value after turning a part, or one digit of it if [place] isn't -1. Past its end a part starts over. */
    public abstract fun turned(value: V, part: Int, steps: Int, place: Int = -1): V

    // --- What a real keyboard makes of it: see Typist

    /** The value with a part as [typed] into it so far. Null if the last letter of that doesn't fit after the others. */
    public abstract fun entered(value: V, part: Int, typed: String): V?

    /** Whether what was [typed] into a part so far is a number of it already. Two digits of a year aren't, and until then the value is what it was. */
    public open fun counts(value: V, part: Int, typed: String): Boolean = true

    /** Whether what was [typed] into a part so far is only shown, as no value of all of it can have that yet: a mask, or two digits of a year. Nobody is done with it then. */
    public open fun isHalf(value: V, part: Int, typed: String): Boolean = false

    /** What one letter says on whichever part it is typed, such as a P for the second half of the day. The dial is on the last part then. Null: nothing. */
    public open fun anywhere(value: V, letter: String): V? = null

    /** Nothing more fits after what was typed into a part. */
    public open fun isFull(value: V, part: Int, typed: String): Boolean = LETTERS.none { entered(value, part, typed + it) != null }

    /** Which part a letter between two parts goes on to, or -1 if it is none of those. */
    public open fun after(value: V, part: Int, letter: Char): Int = -1

    /** The part that something typed on this one goes into. */
    public open fun startsAt(value: V, part: Int, letter: String): Int = part

    /** All that was typed, if it only makes sense together, such as `fe80::1`. Otherwise null. */
    public open fun together(text: String): V? = null

    /** The value with nothing in a part, or as little as it can have. */
    public open fun emptied(value: V, part: Int): V = entered(value, part, "0") ?: value

    /** There can be nothing in a part, and that is so. */
    public open fun isBlank(value: V, part: Int): Boolean = false

    private companion object {
        const val LETTERS = "0123456789abcdef."
    }
}

private fun typedHex(typed: String, digits: Int): Int? =
    if (typed.length in 1..digits && typed.all { hexValue(it) >= 0 }) typed.toInt(16) else null

/** Which IPv4 addresses are valid. */
public enum class Ipv4Kind {
    /** All of them. */
    Any,

    /** What one device can have. */
    Host,

    /** Those for private networks. */
    Private,
}

/** The parts of an IPv4 address. [Address.empty] ones count from 0.0.0.0. */
public class Ipv4Parts(
    private val kind: Ipv4Kind = Ipv4Kind.Any,
    private val prefix: Int = -1,
    private val allowEmpty: Boolean = false,
    private val required: Boolean = false,
) : Parts<Ipv4Parts.Address>() {
    /** An address, or none. */
    public data class Address(val number: Long, val empty: Boolean = false)

    /** It can have no address in it. */
    public val canBeEmpty: Boolean get() = allowEmpty || required

    override val start: Address get() = Address(0, canBeEmpty)

    override fun read(text: String): Address? =
        if (text.isEmpty()) Address(0, true).takeIf { canBeEmpty } else Net.parseV4(text)?.let { Address(it) }

    // What can't be empty shows nothing but zeros then
    override fun hold(text: String): Address? = if (text.isEmpty()) Address(0, canBeEmpty) else read(text)

    override fun write(value: Address): String = if (value.empty) "" else Net.v4Text(value.number)

    override fun whyNot(text: String): String? = when {
        text.isEmpty() -> if (required || !allowEmpty) "required" else null
        else -> Net.parseV4(text).let { if (it == null) "not_ipv4" else wrongKind(it) }
    }

    private fun wrongKind(address: Long): String? = when (kind) {
        Ipv4Kind.Any -> null
        Ipv4Kind.Private -> if (Net.isPrivate(address)) null else "not_private"
        Ipv4Kind.Host -> when {
            Net.isHost(address, prefix) -> null
            !Net.isHost(address) -> "not_for_a_device"
            address == address and Net.maskOf(prefix) -> "network_itself"
            else -> "broadcast"
        }
    }

    override fun count(value: Address): Int = 4

    override fun turned(value: Address, part: Int, steps: Int, place: Int): Address =
        Address(byteTurned(value.number, part, steps))

    override fun entered(value: Address, part: Int, typed: String): Address? =
        numberIn(typed, 255)?.let { Address(withByte(value.number, part, it)) }

    override fun after(value: Address, part: Int, letter: Char): Int = if (letter in "., ") part + 1 else -1
}

private fun withByte(address: Long, part: Int, byte: Int): Long {
    val shift = 24 - 8 * part
    return address and (255L shl shift).inv() or (byte.toLong() shl shift)
}

private fun byteTurned(address: Long, part: Int, steps: Int): Long =
    withByte(address, part, turnedBy(Net.byteOf(address, part), steps, 256))

// One hexadecimal digit of a number, or all of it
private fun hexTurned(value: Int, digits: Int, steps: Int, place: Int): Int {
    if (place < 0) return turnedBy(value, steps, 1 shl 4 * digits)
    val shift = 4 * (digits - 1 - place)
    return value and (15 shl shift).inv() or (turnedBy(value shr shift and 15, steps, 16) shl shift)
}

private fun List<Int>.with(index: Int, value: Int) = mapIndexed { i, one -> if (i == index) value else one }

/** The eight groups of an IPv6 address. */
public class Ipv6Parts(private val byDigit: Boolean = true) : Parts<List<Int>>() {
    override val start: List<Int> = List(8) { 0 }

    override fun read(text: String): List<Int>? = Net.parseV6(text)

    override fun write(value: List<Int>): String = Net.v6Text(value)

    override fun whyNot(text: String): String? = if (text.isEmpty()) "required" else if (Net.parseV6(text) == null) "not_ipv6" else null

    override fun count(value: List<Int>): Int = 8

    override fun places(value: List<Int>, part: Int): Int = if (byDigit) 4 else 0

    override fun turned(value: List<Int>, part: Int, steps: Int, place: Int): List<Int> =
        value.with(part, hexTurned(value[part], 4, steps, place))

    override fun entered(value: List<Int>, part: Int, typed: String): List<Int>? = typedHex(typed, 4)?.let { value.with(part, it) }

    override fun after(value: List<Int>, part: Int, letter: Char): Int = if (letter in ": ") part + 1 else -1

    override fun together(text: String): List<Int>? = if ("::" in text) read(text) else null
}

/** The length of a prefix. */
public class PrefixParts(private val family: Family = Family.V4) : Parts<Int>() {
    override val start: Int get() = if (family == Family.V4) 24 else 64

    override fun read(text: String): Int? = Net.parsePrefix(text, family)

    override fun write(value: Int): String = "$value"

    override fun whyNot(text: String): String? = if (text.isEmpty()) "required" else if (read(text) == null) "not_a_prefix" else null

    override fun count(value: Int): Int = 1

    override fun turned(value: Int, part: Int, steps: Int, place: Int): Int =
        turnedBy(value, steps, Net.longest(family) + 1)

    override fun entered(value: Int, part: Int, typed: String): Int? = numberIn(typed, Net.longest(family))

    override fun after(value: Int, part: Int, letter: Char): Int = if (letter == '/') 0 else -1
}

/** One of the 33 subnet masks. Its value is the length of the prefix that it stands for. */
public class MaskParts : Parts<Int>() {
    override val start: Int get() = 24

    override fun read(text: String): Int? = Net.parseV4(text)?.let(Net::prefixOf)

    override fun write(value: Int): String = Net.v4Text(Net.maskOf(value))

    override fun whyNot(text: String): String? = if (text.isEmpty()) "required" else if (read(text) == null) "not_a_mask" else null

    override fun count(value: Int): Int = 1

    override fun turned(value: Int, part: Int, steps: Int, place: Int): Int = turnedBy(value, steps, 33)

    // It is one once all of it is typed, and stays what it was until then
    override fun entered(value: Int, part: Int, typed: String): Int? =
        if (typed.length <= LONGEST && typed.all { it in '0'..'9' || it == '.' }) read(typed) ?: value else null

    override fun counts(value: Int, part: Int, typed: String): Boolean = read(typed) != null

    override fun isHalf(value: Int, part: Int, typed: String): Boolean = typed.isNotEmpty() && read(typed) == null

    override fun emptied(value: Int, part: Int): Int = value

    private companion object {
        const val LONGEST = "255.255.255.255".length
    }
}

/** An address of either family with its prefix, which is the last part. */
public class CidrParts(private val byDigit: Boolean = true) : Parts<Cidr>() {
    override val start: Cidr get() = Cidr(Family.V4, v4 = 0xC0A80100, prefix = 24)

    override fun read(text: String): Cidr? = Net.parseCidr(text)

    override fun write(value: Cidr): String = Net.cidrText(value)

    override fun whyNot(text: String): String? = if (text.isEmpty()) "required" else if (read(text) == null) "not_a_network" else null

    override fun count(value: Cidr): Int = if (value.family == Family.V6) 9 else 5

    override fun places(value: Cidr, part: Int): Int = if (byDigit && value.family == Family.V6 && part < 8) 4 else 0

    override fun turned(value: Cidr, part: Int, steps: Int, place: Int): Cidr = when {
        part == count(value) - 1 -> value.copy(prefix = turnedBy(value.prefix, steps, Net.longest(value.family) + 1))
        value.family == Family.V6 -> value.copy(v6 = value.v6.with(part, hexTurned(value.v6[part], 4, steps, place)))
        else -> value.copy(v4 = byteTurned(value.v4, part, steps))
    }

    override fun entered(value: Cidr, part: Int, typed: String): Cidr? = when {
        part == count(value) - 1 -> numberIn(typed, Net.longest(value.family))?.let { value.copy(prefix = it) }
        value.family == Family.V6 -> typedHex(typed, 4)?.let { value.copy(v6 = value.v6.with(part, it)) }
        else -> numberIn(typed, 255)?.let { value.copy(v4 = withByte(value.v4, part, it)) }
    }

    override fun after(value: Cidr, part: Int, letter: Char): Int = when (letter) {
        '/' -> count(value) - 1
        in if (value.family == Family.V6) ": " else "., " -> part + 1
        else -> -1
    }

    // Also one of the other family
    override fun together(text: String): Cidr? = if ('/' in text) read(text) else null
}

/** The five digits of a port. Turning goes through those that give a valid one, and leaves the others alone. */
public class PortParts(private val allowZero: Boolean = false) : Parts<Int>() {
    /** The lowest port that is valid. */
    public val lowest: Int get() = if (allowZero) 0 else 1

    override val start: Int get() = 80

    override fun read(text: String): Int? = Net.parsePort(text, allowZero)

    override fun write(value: Int): String = "$value"

    override fun whyNot(text: String): String? = if (text.isEmpty()) "required" else if (read(text) == null) "not_a_port" else null

    override fun count(value: Int): Int = 5

    override fun turned(value: Int, part: Int, steps: Int, place: Int): Int {
        val unit = listOf(10000, 1000, 100, 10, 1)[part]
        val rest = value - value / unit % 10 * unit
        val fine = (0..9).map { rest + it * unit }.filter { it in lowest..65535 }
        return fine[turnedBy(fine.indexOf(value), steps, fine.size)]
    }

    // It is typed from its first digit on, wherever the dial is, and gets longer from there
    override fun startsAt(value: Int, part: Int, letter: String): Int = if (read(letter) != null) count(value) - 1 else part

    override fun entered(value: Int, part: Int, typed: String): Int? = read(typed)

    override fun emptied(value: Int, part: Int): Int = lowest
}

/** The six bytes of a MAC address. */
public class MacParts(private val separator: String = ":") : Parts<List<Int>>() {
    override val start: List<Int> = List(6) { 0 }

    override fun read(text: String): List<Int>? = Net.parseMac(text)

    override fun write(value: List<Int>): String = Octets.text(value, separator)

    override fun whyNot(text: String): String? = if (text.isEmpty()) "required" else if (read(text) == null) "not_a_mac" else null

    override fun count(value: List<Int>): Int = 6

    override fun turned(value: List<Int>, part: Int, steps: Int, place: Int): List<Int> =
        value.with(part, hexTurned(value[part], 2, steps, -1))

    override fun entered(value: List<Int>, part: Int, typed: String): List<Int>? = typedHex(typed, 2)?.let { value.with(part, it) }

    override fun after(value: List<Int>, part: Int, letter: Char): Int = if (letter in ":- ") part + 1 else -1
}

/** The hexadecimal digits of a colour, six or with [alpha] eight. */
public class ColourParts(private val alpha: Boolean = false) : Parts<Long>() {
    override val start: Long get() = 0xFF

    override fun read(text: String): Long? = Colour.parse(text)?.takeIf { (_, form) -> alpha || !form.hasAlpha }?.first

    override fun write(value: Long): String = if (alpha) Colour.rgbaText(value) else Colour.rgbText(Colour.rgbOf(value))

    override fun whyNot(text: String): String? =
        if (text.isEmpty()) "required" else if (Colour.parse(text) == null) "not_a_color" else if (read(text) == null) "no_alpha_here" else null

    override fun count(value: Long): Int = if (alpha) 8 else 6

    private fun with(value: Long, part: Int, digit: Int): Long {
        val shift = 28 - 4 * part
        return value and (15L shl shift).inv() or (digit.toLong() shl shift)
    }

    override fun turned(value: Long, part: Int, steps: Int, place: Int): Long =
        with(value, part, turnedBy((value shr (28 - 4 * part) and 15).toInt(), steps, 16))

    // Each digit that is typed takes the place of the one that is there
    override fun entered(value: Long, part: Int, typed: String): Long? =
        hexValue(typed.last()).let { if (it < 0) null else with(value, part, it) }

    override fun isFull(value: Long, part: Int, typed: String): Boolean = true

    override fun after(value: Long, part: Int, letter: Char): Int = if (letter == '#') 0 else -1
}

/** Always as many bytes, from 1 to 32, as hexadecimal digits. */
public class ByteParts(
    bytes: Int = 4,
    private val separator: String = "",
    private val group: Int = 1,
    private val byDigit: Boolean = true,
) : Parts<List<Int>>() {
    /** How many bytes. */
    public val bytes: Int = bytes.coerceIn(1, 32)

    override val start: List<Int> = List(this.bytes) { 0 }

    override fun read(text: String): List<Int>? = Octets.parse(text, bytes)

    override fun write(value: List<Int>): String = Octets.text(value, separator, group)

    override fun whyNot(text: String): String? = when {
        text.isEmpty() -> "required"
        read(text) != null -> null
        text.any { !Octets.isDigit(it) && it !in ":- " } -> "not_hex"
        text.count(Octets::isDigit) == 2 * bytes -> "wrong_separators"
        else -> "wrong_length"
    }

    override fun count(value: List<Int>): Int = bytes

    override fun places(value: List<Int>, part: Int): Int = if (byDigit) 2 else 0

    override fun turned(value: List<Int>, part: Int, steps: Int, place: Int): List<Int> =
        value.with(part, hexTurned(value[part], 2, steps, place))

    override fun entered(value: List<Int>, part: Int, typed: String): List<Int>? = typedHex(typed, 2)?.let { value.with(part, it) }

    override fun after(value: List<Int>, part: Int, letter: Char): Int = if (letter in ":- ") part + 1 else -1
}

/** The boxes of a code. A space is an empty one, and what is written is empty until all are full. */
public class CodeParts(
    digits: Int = 6,
    private val letters: Boolean = false,
    private val required: Boolean = false,
) : Parts<String>() {
    /** How many boxes. */
    public val digits: Int = digits.coerceIn(1, 12)

    /** What a box can have in it. */
    public val wheel: String = "0123456789" + if (letters) "ABCDEFGHIJKLMNOPQRSTUVWXYZ" else ""

    override val start: String = " ".repeat(this.digits)

    override val goesOn: Boolean get() = true

    /** A code as it is kept: in capitals. */
    public fun normal(text: String): String = if (letters) Letters.upper(text) else text

    /** Whether there is something in all boxes. */
    public fun isFull(value: String): Boolean = ' ' !in value

    override fun read(text: String): String? = if (text.isEmpty()) start else normal(text).takeIf { whyNot(text) == null }

    override fun write(value: String): String = if (isFull(value)) value else ""

    /** What is in the boxes: a hyphen for an empty one that others come after, and nothing for those at the end. */
    override fun kept(value: String): String = value.trimEnd().replace(' ', EMPTY)

    // Half a code is one, too. More than there are boxes, or what none of them can have, isn't.
    override fun hold(text: String): String? {
        val boxes = normal(text)
        return if (boxes.length > digits || boxes.any { it != EMPTY && it !in wheel }) null else boxes.replace(EMPTY, ' ').padEnd(digits)
    }

    override fun fits(value: String): Boolean = value.all { it == ' ' || it in wheel }

    override fun whyNot(text: String): String? = normal(text).let { code ->
        when {
            code.length > digits || code.any { it !in wheel } -> "not_a_code"
            code.isEmpty() -> if (required) "required" else null
            code.length < digits -> "incomplete"
            else -> null
        }
    }

    override fun count(value: String): Int = digits

    // This is about what is in the boxes, which isn't what is written
    override fun problem(value: String): String? =
        if (isFull(value)) null else if (value.isNotBlank()) "incomplete" else if (required) "required" else null

    override fun turned(value: String, part: Int, steps: Int, place: Int): String {
        val all = "$wheel "
        return value.replaceRange(part, part + 1, "${all[turnedBy(all.indexOf(value[part]), steps, all.length)]}")
    }

    // Each that is typed takes the place of the one that is there
    override fun entered(value: String, part: Int, typed: String): String? {
        val letter = normal(typed).last()
        return if (letter in wheel) value.replaceRange(part, part + 1, "$letter") else null
    }

    override fun isFull(value: String, part: Int, typed: String): Boolean = true

    override fun emptied(value: String, part: Int): String = value.replaceRange(part, part + 1, " ")

    override fun isBlank(value: String, part: Int): Boolean = value[part] == ' '

    private companion object {
        const val EMPTY = '-'
    }
}

/** The letters of a text, and the free place after the last one. */
public open class LetterParts(
    most: Int = 0,
    private val wheel: String = KeyLayout.Text.wheel,
    private val required: Boolean = false,
    // It can be said to be done, so the free place stays when no more fits
    private val finishes: Boolean = true,
) : Parts<String>() {
    /** How many letters there may be. */
    public val most: Int = if (most > 0) most else 255

    override val start: String get() = ""

    /** A text as it is kept. */
    public open fun normal(text: String): String = text

    // One that isn't valid is kept, and says so. What isn't text at all is left out.
    override fun read(text: String): String? = if (Letters.isText(text)) Letters.first(normal(text), most) else null

    // What isn't text shows as nothing
    override fun hold(text: String): String = read(text).orEmpty()

    override fun write(value: String): String = value

    override fun whyNot(text: String): String? = when {
        text.isEmpty() && required -> "required"
        !Letters.isText(text) -> "not_text"
        Letters.count(text) > most -> "too_long"
        else -> null
    }

    override fun count(value: String): Int = minOf(Letters.count(value) + 1, most + if (finishes) 1 else 0)

    override fun turned(value: String, part: Int, steps: Int, place: Int): String =
        Letters.turned(value, part, steps, wheel, most)

    // Into a text, letters are typed beside each other: there is no part that has several
    override fun entered(value: String, part: Int, typed: String): String? = null

    /** The text with another one in it, before the letter at this place. */
    public fun inserted(value: String, place: Int, text: String): String =
        normal(if (Letters.isText(text)) Letters.insert(value, place, text) else text)
}

/** The letters of a host's name or address. */
public class HostParts(private val allowEmpty: Boolean = false, private val required: Boolean = false) :
    LetterParts(LONGEST, WHEEL, finishes = false) {
    override fun normal(text: String): String = Letters.lower(text)

    override fun whyNot(text: String): String? = when {
        text.isEmpty() -> if (required || !allowEmpty) "required" else null
        Net.hostKind(text) == HostKind.None -> "not_a_host"
        else -> null
    }

    private companion object {
        const val LONGEST = 253
        const val WHEEL = "abcdefghijklmnopqrstuvwxyz0123456789-.:"
    }
}
