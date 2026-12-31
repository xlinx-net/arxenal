package net.arxenal.a2ui

// The patterns of A2UI's `regex`: whether one is found in a text. It goes through the text once with all that could still match, and never back, so no pattern of an agent
// can take long. How many steps there are at each letter still adds up, so that has an end as well: Room. That is why this isn't Regex, which on top of that isn't the same on Android as elsewhere

internal class BadPattern(message: String) : Exception(message)

private const val NO_END = Int.MAX_VALUE

/**
 * What there is for one pattern: how many steps it may have once its counts are written out, with all that looks ahead in it, and how much may be done with them. That is counted alike on all platforms, to the last one ("Patterns" in the README of the
 * catalogue's `a2ui`): one for each step that is laid, one for each that is come to at a place in the text, and for each letter that is looked at there as many as are written in it. One that can't be read or is too long takes nothing.
 */
internal class Room(steps: Int = A2uiLimits().patternSteps, var work: Int = A2uiLimits().patternWork) {
    /** One is for its end. */
    var steps: Int = steps - 1
        private set

    fun lay() {
        if (--steps < 0) throw BadPattern("Too long once it is written out")
    }

    /** One that takes more than there is has taken what there was. */
    fun spend(much: Int) {
        work -= much
        if (work >= 0) return
        work = 0
        throw BadPattern("It would take too long")
    }
}

internal fun interface Letter {
    fun has(code: Int): Boolean

    /** How many are written in it: of a class in brackets each letter, each range and each like `\d`. Any other is one. */
    val parts: Int get() = 1
}

private fun between(from: Int, to: Int) = Letter { it in from..to }

private fun not(one: Letter) = Letter { !one.has(it) }

private val digit = between('0'.code, '9'.code)
private val word = Letter { it in '0'.code..'9'.code || it in 'A'.code..'Z'.code || it in 'a'.code..'z'.code || it == '_'.code }
private val lineEnd = Letter { it == 10 || it == 13 || it == 0x2028 || it == 0x2029 }

internal fun isSpace(code: Int): Boolean =
    code in 9..13 || code in 0x2000..0x200A || code == 0x20 || code == 0xA0 || code == 0x1680 || code == 0x2028 || code == 0x2029 || code == 0x202F || code == 0x205F || code == 0x3000 || code == 0xFEFF

private val classes = mapOf('d' to digit, 'D' to not(digit), 'w' to word, 'W' to not(word), 's' to Letter(::isSpace), 'S' to not(Letter(::isSpace))).mapKeys { it.key.code }
private val controls = mapOf('t' to 9, 'n' to 10, 'v' to 11, 'f' to 12, 'r' to 13).mapKeys { it.key.code }
private const val SYNTAX = "^$\\.*+?()[]{}|/"

private enum class At { Start, End, Edge, Inside }

private sealed interface Node {
    class One(val letter: Letter) : Node

    class All(val of: List<Node>) : Node

    class Either(val of: List<Node>) : Node

    class Times(val of: Node, val least: Int, val most: Int) : Node

    class Place(val at: At) : Node

    class Ahead(val of: Node, val not: Boolean) : Node
}

private class PatternReader(pattern: String, private val most: Int) {
    private val all = codePoints(pattern)
    private var at = 0

    private val now: Int get() = all.getOrElse(at) { -1 }

    private fun take(what: String): Boolean {
        val fits = what.indices.all { all.getOrElse(at + it) { -1 } == what[it].code }
        if (fits) at += what.length
        return fits
    }

    private fun next(): Int = if (at < all.size) all[at++] else throw BadPattern("It ends too early")

    fun read(): Node = either(false).also { if (at < all.size) throw BadPattern("A bracket too many") }

    private fun either(ahead: Boolean): Node {
        val of = mutableListOf(row(ahead))
        while (take("|")) of += row(ahead)
        return of.singleOrNull() ?: Node.Either(of)
    }

    private fun row(ahead: Boolean): Node {
        val of = mutableListOf<Node>()
        while (at < all.size && now != '|'.code && now != ')'.code) of += item(ahead)
        return Node.All(of)
    }

    private fun item(ahead: Boolean): Node {
        val one = single(ahead)
        val (least, most) = count() ?: return one
        if (one is Node.Place || one is Node.Ahead) throw BadPattern("Nothing to count")
        take("?") // Whether it takes few or many only matters for what was matched, and nobody asks that
        return Node.Times(one, least, most)
    }

    private fun count(): Pair<Int, Int>? {
        if (take("*")) return 0 to NO_END
        if (take("+")) return 1 to NO_END
        if (take("?")) return 0 to 1
        if (!take("{")) return null
        val least = number()
        val most = if (take(",")) (if (now == '}'.code) NO_END else number()) else least
        if (!take("}") || most < least) throw BadPattern("A count that isn't one")
        return least to most
    }

    private fun number(): Int {
        val digits = buildString { while (digit.has(now)) append(next().toChar()) }
        if (digits.isEmpty()) throw BadPattern("A count that isn't one")
        return digits.toIntOrNull()?.takeIf { it <= most } ?: throw BadPattern("Too long once it is written out")
    }

    private fun single(ahead: Boolean): Node = when (val letter = next()) {
        '.'.code -> Node.One(not(lineEnd))
        '^'.code -> Node.Place(At.Start)
        '$'.code -> Node.Place(At.End)
        '['.code -> Node.One(letters())
        '('.code -> group(ahead)
        '\\'.code -> if (take("b")) Node.Place(At.Edge) else if (take("B")) Node.Place(At.Inside) else Node.One(escaped(false).first)
        '*'.code, '+'.code, '?'.code, '{'.code, '}'.code, ']'.code -> throw BadPattern("${letter.toChar()} stands alone")
        else -> Node.One(between(letter, letter))
    }

    private fun group(ahead: Boolean): Node {
        val not = take("?!")
        val looks = not || take("?=")
        if (looks && ahead) throw BadPattern("One look ahead in another")
        if (!looks && !take("?:") && now == '?'.code) throw BadPattern("A group of another kind")
        val of = either(ahead || looks)
        if (!take(")")) throw BadPattern("A bracket too few")
        return if (looks) Node.Ahead(of, not) else of
    }

    // After a backslash. With its code where it is one letter
    private fun escaped(inClass: Boolean): Pair<Letter, Int?> {
        val letter = next()
        classes[letter]?.let { return it to null }
        val code = codeOf(letter, inClass)
        return between(code, code) to code
    }

    private fun codeOf(letter: Int, inClass: Boolean): Int = when {
        letter in controls -> controls.getValue(letter)
        letter == '0'.code && !digit.has(now) -> 0
        letter == 'x'.code -> hex(buildString { repeat(2) { appendCodePoint(next()) } })
        letter == 'u'.code && take("{") -> hex(buildString { while (now != '}'.code) appendCodePoint(next()) }.also { next() })
        letter == 'u'.code -> hex(buildString { repeat(4) { appendCodePoint(next()) } })
        inClass && letter == 'b'.code -> 8
        letter < 128 && letter.toChar() in SYNTAX || inClass && letter == '-'.code -> letter
        else -> throw BadPattern("This letter needs no backslash")
    }

    private fun hex(digits: String): Int {
        if (digits.isEmpty() || digits.any { it !in '0'..'9' && it !in 'a'..'f' && it !in 'A'..'F' }) throw BadPattern("No such letter")
        val code = digits.trimStart('0').ifEmpty { "0" }
        return code.takeIf { it.length <= 6 }?.toInt(16)?.takeIf { it <= Character.MAX_CODE_POINT } ?: throw BadPattern("No such letter")
    }

    private fun letters(): Letter {
        val none = take("^")
        val some = mutableListOf<Letter>()
        fun one(): Pair<Letter, Int?> = next().let { if (it == '\\'.code) escaped(true) else between(it, it) to it }
        while (!take("]")) {
            val (has, from) = one()
            if (now == '-'.code && all.getOrElse(at + 1) { -1 } != ']'.code) {
                next()
                val to = one().second
                if (from == null || to == null || to < from) throw BadPattern("A range that isn't one")
                some += between(from, to)
            } else {
                some += has
            }
        }
        return object : Letter {
            override fun has(code: Int) = some.any { it.has(code) } != none

            override val parts = some.size
        }
    }
}

// The steps through a text for a pattern. `back`: from its end to its beginning. They are laid first, all of them, and only then gone through: one that is too long has taken nothing
private class Steps(node: Node, private val letters: IntArray, private val back: Boolean, private val room: Room) {
    private sealed interface Step {
        data object Done : Step

        class Take(val letter: Letter, val to: Int) : Step

        class Both(val one: Int, var other: Int) : Step

        class If(val isSo: (Int) -> Boolean, val to: Int) : Step
    }

    private val steps = mutableListOf<Step>(Step.Done)
    private val looked = HashMap<Node, Steps>()

    // Where what looks ahead would match, for each place: see find()
    private var found = BooleanArray(0)
    private val start = lay(node, 0)

    private fun add(step: Step): Int {
        room.lay()
        steps += step
        return steps.lastIndex
    }

    // Lays it before the step `to`, and gives where it begins
    private fun lay(node: Node, to: Int): Int = when (node) {
        is Node.One -> add(Step.Take(node.letter, to))
        is Node.All -> (if (back) node.of else node.of.asReversed()).fold(to) { after, one -> lay(one, after) }
        is Node.Either -> node.of.map { lay(it, to) }.reduce { a, b -> add(Step.Both(a, b)) }
        is Node.Times -> {
            var after = to
            if (node.most == NO_END) {
                val loop = Step.Both(to, to)
                after = add(loop)
                loop.other = lay(node.of, after)
            } else {
                for (i in node.least until node.most) {
                    val before = room.steps
                    val first = lay(node.of, after)
                    if (room.steps == before) break
                    after = add(Step.Both(first, to))
                }
            }
            for (i in 0 until node.least) {
                val before = room.steps
                after = lay(node.of, after)
                if (room.steps == before) break // Nothing, however often: a count in a count in a count of it would take forever
            }
            after
        }
        is Node.Place -> add(Step.If({ isAt(node.at, it) }, to))
        // Where in the text it would match, found once for all places by going back from the end
        is Node.Ahead -> {
            val ahead = looked.getOrPut(node) { Steps(node.of, letters, true, room) }
            add(Step.If({ ahead.found[it] != node.not }, to))
        }
    }

    private fun isAt(what: At, place: Int): Boolean {
        fun isWord(at: Int) = at in letters.indices && word.has(letters[at])
        return when (what) {
            At.Start -> place == 0
            At.End -> place == letters.size
            At.Edge -> isWord(place - 1) != isWord(place)
            At.Inside -> isWord(place - 1) == isWord(place)
        }
    }

    // All places that can be come to if it begins anywhere
    private fun find() {
        found = BooleanArray(letters.size + 1)
        go { found[it] = true; false }
    }

    fun isThere(): Boolean {
        looked.values.forEach { it.find() } // Nothing looks ahead in these
        var found = false
        go { found = true; true }
        return found
    }

    // `came`: there, and whether that is enough. By then all that is come to at that place was, and no letter was looked at there
    private inline fun go(came: (Int) -> Boolean) {
        val seen = IntArray(steps.size) { -1 } // At which letter each was last
        val open = IntArray(2 * steps.size + 2)
        var now = IntArray(steps.size)
        var next = IntArray(steps.size)
        val takes = IntArray(steps.size)
        val comes = IntArray(steps.size) { -1 }
        var many = 0
        for (i in 0..letters.size) {
            val place = if (back) letters.size - i else i
            val letter = letters.getOrElse(if (back) place - 1 else place) { -1 }
            var left = 0
            open[left++] = start
            var from = 0
            var taking = 0
            var done = false
            while (left > 0 || from < many) {
                val at = if (left > 0) open[--left] else now[from++]
                if (seen[at] == i) continue
                seen[at] = i
                room.spend(1)
                when (val step = steps[at]) {
                    Step.Done -> done = true
                    is Step.Both -> {
                        open[left++] = step.one
                        open[left++] = step.other
                    }
                    is Step.If -> if (step.isSo(place)) open[left++] = step.to
                    is Step.Take -> takes[taking++] = at
                }
            }
            if (done && came(place)) return
            if (i == letters.size) return
            var more = 0
            for (k in 0 until taking) {
                val step = steps[takes[k]] as Step.Take
                room.spend(step.letter.parts) // Whether or not it fits, and also if another one that leads there did
                if (comes[step.to] != i && step.letter.has(letter)) {
                    comes[step.to] = i
                    next[more++] = step.to
                }
            }
            many = more
            now = next.also { next = now }
        }
    }
}

/** Whether [pattern] is found anywhere in [text]. Throws [BadPattern] if it isn't one, or if there is no [room] for it. */
internal fun isFound(pattern: String, text: String, room: Room = Room()): Boolean {
    val before = room.steps
    val steps = Steps(PatternReader(pattern, before + 1).read(), codePoints(text), false, room)
    room.spend(before - room.steps)
    return steps.isThere()
}
