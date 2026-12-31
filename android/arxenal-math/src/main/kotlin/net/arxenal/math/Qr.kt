package net.arxenal.math

import kotlin.math.abs

/** How much of a QR code may be unreadable. */
public enum class QrLevel {
    /** About 7 percent. */
    Low,

    /** About 15 percent. */
    Medium,

    /** About 25 percent. */
    Quartile,

    /** About 30 percent. */
    High,
}

/** A QR code. */
public class QrCode internal constructor(
    /** How large it is, from 1 to 10. */
    public val version: Int,
    /** How many dots at a side, without the four around it that have to stay empty. */
    public val size: Int,
    /** Which of the eight patterns lies over it. */
    public val mask: Int,
    private val dark: BooleanArray,
) {
    /** The dots row by row, 1 for a dark one. */
    public val dots: List<Int> get() = dark.map { if (it) 1 else 0 }

    /** Whether the dot is a dark one. Outside of it none is. */
    public fun at(x: Int, y: Int): Boolean = x in 0 until size && y in 0 until size && dark[y * size + x]
}

/**
 * QR codes, as ISO/IEC 18004 describes them. A text goes in as its bytes in UTF-8, into one of the ten smallest sizes. Left out are the
 * larger ones, what packs digits and capitals closer, and Micro QR codes.
 */
public object Qr {
    /** The largest version, which is 57 dots wide. */
    public const val LARGEST: Int = 10

    // Table 9 of the standard, by level and version: codewords of correction in each block, and how many blocks
    private val BLOCKS = listOf(
        listOf(7 to 1, 10 to 1, 15 to 1, 20 to 1, 26 to 1, 18 to 2, 20 to 2, 24 to 2, 30 to 2, 18 to 4),
        listOf(10 to 1, 16 to 1, 26 to 1, 18 to 2, 24 to 2, 16 to 4, 18 to 4, 22 to 4, 22 to 5, 26 to 5),
        listOf(13 to 1, 22 to 1, 18 to 2, 26 to 2, 18 to 4, 24 to 4, 18 to 6, 22 to 6, 20 to 8, 24 to 8),
        listOf(17 to 1, 28 to 1, 22 to 2, 16 to 4, 22 to 4, 28 to 4, 26 to 5, 26 to 6, 24 to 8, 28 to 8),
    )
    private val CODEWORDS = listOf(26, 44, 70, 100, 134, 172, 196, 242, 292, 346)

    // Where the middles of the small squares are, besides 6
    private val SQUARES = listOf(
        emptyList(), listOf(18), listOf(22), listOf(26), listOf(30), listOf(34), listOf(22, 38), listOf(24, 42), listOf(26, 46), listOf(28, 50),
    )

    private fun blocksOf(version: Int, level: QrLevel) = BLOCKS[level.ordinal][version - 1]

    private fun room(version: Int, level: QrLevel) = blocksOf(version, level).let { (correction, count) -> CODEWORDS[version - 1] - correction * count }

    // Bits for how long it is, after the four that say that these are bytes
    private fun lengthBits(version: Int) = if (version < 10) 8 else 16

    /** How many bytes fit. */
    public fun mostBytes(version: Int, level: QrLevel): Int =
        if (version !in 1..LARGEST) 0 else (room(version, level) * 8 - 4 - lengthBits(version)) / 8

    private fun times(a: Int, b: Int): Int {
        var all = 0
        var by = a
        var rest = b
        while (rest > 0) {
            if (rest and 1 != 0) all = all xor by
            by = by shl 1 xor if (by and 0x80 != 0) 0x11D else 0
            rest = rest shr 1
        }
        return all
    }

    /** What corrects these: Reed and Solomon's codewords, over the field of 0x11D. */
    public fun correction(data: List<Int>, count: Int): List<Int> {
        val generator = IntArray(count)
        generator[count - 1] = 1 // The factor before the highest power is 1, and left out
        var root = 1
        repeat(count) {
            for (j in generator.indices) generator[j] = times(generator[j], root) xor if (j + 1 < count) generator[j + 1] else 0
            root = times(root, 2)
        }
        val rest = IntArray(count)
        for (one in data) {
            val by = one xor rest[0]
            rest.copyInto(rest, 0, 1)
            rest[count - 1] = 0
            for (j in rest.indices) rest[j] = rest[j] xor times(generator[j], by)
        }
        return rest.toList()
    }

    // What is left after dividing by a polynomial, behind the value itself
    private fun withRest(value: Int, bits: Int, by: Int): Int {
        var rest = value
        repeat(bits) { rest = rest shl 1 xor if (rest shr (bits - 1) and 1 != 0) by else 0 }
        return value shl bits or (rest and ((1 shl bits) - 1))
    }

    /** The 15 bits that say the level and the pattern. */
    public fun formatBits(level: QrLevel, mask: Int): Int {
        val name = listOf(1, 0, 3, 2)[level.ordinal] // In the standard's order
        return withRest(name shl 3 or mask, 10, 0x537) xor 0x5412
    }

    /** The 18 bits that say the version, from 7 on. */
    public fun versionBits(version: Int): Int = withRest(version, 12, 0x1F25)

    /**
     * Makes one, or null if the text is too long. It is the smallest that it fits into, unless [version] asks for one. The pattern is
     * the one that the rules of the standard find best, unless [mask] asks for one: the lowest number of equal ones.
     */
    public fun encode(text: String, level: QrLevel = QrLevel.Medium, version: Int = 0, mask: Int = -1): QrCode? {
        val bytes = text.encodeToByteArray()
        val fits = (if (version > 0) version..version else 1..LARGEST).firstOrNull { it <= LARGEST && bytes.size <= mostBytes(it, level) }
        if (fits == null || mask > 7) return null
        val drawing = Drawing(fits, level)
        drawing.fill(woven(dataOf(bytes, fits, level), fits, level))
        val best = if (mask >= 0) mask else (0..7).minBy { which ->
            drawing.format(which)
            drawing.mask(which)
            drawing.hardness().also { drawing.mask(which) }
        }
        drawing.format(best)
        drawing.mask(best)
        return QrCode(fits, drawing.size, best, drawing.dark)
    }

    // Four bits that say that these are bytes, how many, the bytes, and what fills it up
    private fun dataOf(bytes: ByteArray, version: Int, level: QrLevel): List<Int> {
        val all = IntArray(room(version, level))
        var at = 0
        fun put(value: Int, bits: Int) {
            for (i in bits - 1 downTo 0) {
                all[at / 8] = all[at / 8] or (value shr i and 1 shl 7 - at % 8)
                at++
            }
        }
        put(4, 4)
        put(bytes.size, lengthBits(version))
        for (one in bytes) put(one.toInt() and 255, 8)
        at = minOf(at + 4, all.size * 8)
        val from = (at + 7) / 8
        for (i in from until all.size) all[i] = if ((i - from) % 2 == 0) 0xEC else 0x11
        return all.toList()
    }

    // In blocks, each with its correction, and then the first of each, the second of each, and so on
    private fun woven(data: List<Int>, version: Int, level: QrLevel): List<Int> {
        val (correction, count) = blocksOf(version, level)
        val longer = data.size % count
        var from = 0
        val parts = List(count) { i -> // The longer ones come last
            val length = data.size / count + if (i >= count - longer) 1 else 0
            data.subList(from, from + length).also { from += length }
        }
        return listOf(parts, parts.map { correction(it, correction) }).flatMap { each ->
            each.last().indices.flatMap { i -> each.mapNotNull { it.getOrNull(i) } }
        }
    }

    private class Drawing(version: Int, private val level: QrLevel) {
        val size = 17 + 4 * version
        val dark = BooleanArray(size * size)
        private val fixed = BooleanArray(size * size)

        init {
            for (i in 0 until size) { // The two lines that count the dots
                fix(6, i, i % 2 == 0)
                fix(i, 6, i % 2 == 0)
            }
            for ((x, y) in listOf(3 to 3, size - 4 to 3, 3 to size - 4)) square(x, y, 4) { it != 2 && it != 4 }
            val all = listOf(6) + SQUARES[version - 1]
            val last = size - 7
            for (x in all) {
                for (y in all) {
                    val corner = x == 6 && y == 6 || x == 6 && y == last || x == last && y == 6
                    if (!corner && all.size > 1) square(x, y, 2) { it != 1 }
                }
            }
            format(0) // Its place, for now
            if (version >= 7) for (i in 0 until 18) {
                val lit = versionBits(version) shr i and 1 != 0
                fix(size - 11 + i % 3, i / 3, lit)
                fix(i / 3, size - 11 + i % 3, lit)
            }
        }

        private fun square(x: Int, y: Int, reach: Int, lit: (Int) -> Boolean) {
            for (dy in -reach..reach) for (dx in -reach..reach) fix(x + dx, y + dy, lit(maxOf(abs(dx), abs(dy))))
        }

        private fun fix(x: Int, y: Int, lit: Boolean) {
            if (x !in 0 until size || y !in 0 until size) return
            dark[y * size + x] = lit
            fixed[y * size + x] = true
        }

        fun format(mask: Int) {
            val bits = formatBits(level, mask)
            for (i in 0 until 15) {
                val lit = bits shr i and 1 != 0
                fix(8, if (i < 6) i else if (i < 8) i + 1 else size - 15 + i, lit)
                fix(if (i < 8) size - 1 - i else if (i < 9) 7 else 14 - i, 8, lit)
            }
            fix(8, size - 8, true)
        }

        // In columns of two from the right, up and down, around all that is fixed
        fun fill(codewords: List<Int>) {
            var at = 0
            var right = size - 1
            while (right >= 1) {
                if (right == 6) right--
                for (step in 0 until size) {
                    val y = if ((right + 1) and 2 != 0) step else size - 1 - step
                    for (x in right downTo right - 1) {
                        val place = y * size + x
                        if (fixed[place]) continue
                        dark[place] = at < codewords.size * 8 && codewords[at / 8] shr (7 - at % 8) and 1 != 0
                        at++
                    }
                }
                right -= 2
            }
        }

        // Twice is as before
        fun mask(which: Int) {
            for (y in 0 until size) {
                for (x in 0 until size) {
                    val turned = when (which) {
                        0 -> (x + y) % 2 == 0
                        1 -> y % 2 == 0
                        2 -> x % 3 == 0
                        3 -> (x + y) % 3 == 0
                        4 -> (x / 3 + y / 2) % 2 == 0
                        5 -> x * y % 2 + x * y % 3 == 0
                        6 -> (x * y % 2 + x * y % 3) % 2 == 0
                        else -> ((x + y) % 2 + x * y % 3) % 2 == 0
                    }
                    val place = y * size + x
                    if (turned && !fixed[place]) dark[place] = !dark[place]
                }
            }
        }

        // The standard's four rules for what is hard to read
        fun hardness(): Int {
            var all = 0
            for (i in 0 until size) {
                all += alongLine { dark[i * size + it] }
                all += alongLine { dark[it * size + i] }
            }
            for (y in 0 until size - 1) {
                for (x in 0 until size - 1) {
                    val place = y * size + x
                    val here = dark[place]
                    if (here == dark[place + 1] && here == dark[place + size] && here == dark[place + size + 1]) all += 3
                }
            }
            val count = size * size
            return all + 10 * (abs(dark.count { it } * 20 - count * 10) / count) // Each five percent away from half
        }

        private inline fun alongLine(at: (Int) -> Boolean): Int {
            var all = 0
            var run = 0
            for (j in 0 until size) { // Five or more alike
                run = if (j > 0 && at(j) == at(j - 1)) run + 1 else 1
                all += if (run == 5) 3 else if (run > 5) 1 else 0
            }
            for (j in 0..size - 7) { // What looks like one of the large squares, with four light ones beside it. Outside all is light
                if ((0..6).any { at(j + it) != SQUARE[it] }) continue
                if ((1..4).none { j - it >= 0 && at(j - it) }) all += 40
                if ((1..4).none { j + 6 + it < size && at(j + 6 + it) }) all += 40
            }
            return all
        }
    }

    private val SQUARE = booleanArrayOf(true, false, true, true, true, false, true)
}
