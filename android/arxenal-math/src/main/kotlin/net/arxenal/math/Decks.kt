package net.arxenal.math

/** The four suits, in the order of a new deck. */
public enum class Suit(
    /** What it is in data. */
    public val id: String,
) {
    /** Black. */
    Spades("spades"),

    /** Red. */
    Hearts("hearts"),

    /** Red. */
    Diamonds("diamonds"),

    /** Black. */
    Clubs("clubs"),
}

/** Which playing card it is. */
public data class CardFace(
    /** Its suit. Of a joker only the colour of it counts. */
    val suit: Suit = Suit.Spades,
    /** From 1, the ace, to 13, the king. 0 is a joker. */
    val rank: Int = 1,
) {
    /** Whether it is one. */
    val isJoker: Boolean get() = rank == 0

    /** Hearts, diamonds, and the red joker. */
    val isRed: Boolean get() = suit == Suit.Hearts || suit == Suit.Diamonds

    /** Short, and the same in every language: `QH`, `10S`, `JOKER` for a black one and `JOKER-RED`. */
    val code: String get() = if (isJoker) (if (isRed) "JOKER-RED" else "JOKER") else RANKS[rank.coerceIn(1, 13)] + suit.name[0]

    /** The id of its rank: `ace`, `2` to `10`, `jack`, `queen`, `king` or `joker`. */
    val rankId: String get() = RANK_IDS[rank.coerceIn(0, 13)]

    private companion object {
        val RANKS = listOf("", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K")
        val RANK_IDS = listOf("joker", "ace", "2", "3", "4", "5", "6", "7", "8", "9", "10", "jack", "queen", "king")
    }
}

/** Playing cards without a screen: which there are, their order, a shuffle that is the same each time for the same seed, and where the signs of each lie. */
public object Decks {
    private val byCode = (deck() + CardFace(Suit.Spades, 0) + CardFace(Suit.Hearts, 0)).associateBy { it.code }

    /** The card with this code, in capitals or small letters. Null for anything else. */
    public fun parse(code: String): CardFace? = byCode[String(CharArray(code.length) { i -> code[i].let { if (it in 'a'..'z') it - 32 else it } })]

    /** Spades, hearts, diamonds and clubs, each from the ace to the king, and then the jokers, black and red by turns. So many copies of all of it, one after the other. */
    public fun deck(jokers: Int = 0, copies: Int = 1): List<CardFace> = (1..copies.coerceIn(1, 100)).flatMap {
        Suit.entries.flatMap { suit -> (1..13).map { CardFace(suit, it) } } + (0 until jokers.coerceIn(0, 100)).map { CardFace(if (it % 2 == 1) Suit.Hearts else Suit.Spades, 0) }
    }

    /**
     * Numbers from a seed: xorshift with 32 bits, by G. Marsaglia, 2003. The same on every platform. They are for a game among friends, and not for money: 32 bits give
     * 4294967296 orders, and a deck has far more.
     */
    public class Dice(seed: UInt) {
        private var now = if (seed == 0u) IN_PLACE_OF_0 else seed

        /** From 1 to 4294967295. */
        public fun next(): UInt {
            now = now xor (now shl 13)
            now = now xor (now shr 17)
            now = now xor (now shl 5)
            return now
        }

        /** From 0 to [count] - 1, each as likely. What is beyond the last whole number of times is thrown again. */
        public fun below(count: Int): Int {
            if (count <= 1) return 0
            val many = count.toUInt()
            val end = UInt.MAX_VALUE - UInt.MAX_VALUE % many
            var one = next() - 1u
            while (one >= end) one = next() - 1u
            return (one % many).toInt()
        }

        public companion object {
            /** What a seed of 0 is, as nothing would ever come of that. */
            public const val IN_PLACE_OF_0: UInt = 2463534242u
        }
    }

    /** Which place each comes from: Fisher and Yates' way, from the last on. The caller hands in the seed, and no clock does. */
    public fun shuffled(count: Int, seed: UInt): List<Int> {
        val all = (0 until count).toMutableList()
        val dice = Dice(seed)
        for (i in count - 1 downTo 1) {
            val other = dice.below(i + 1)
            all[i] = all[other].also { all[other] = all[i] }
        }
        return all
    }

    /** The same with what is shuffled. */
    public fun <T> shuffle(cards: List<T>, seed: UInt): List<T> = shuffled(cards.size, seed).map(cards::get)

    /** A sign on a card, in shares of the part that has them: to the right and down. Those of the lower half are upside down. */
    public data class Pip(val x: Float, val y: Float, val turned: Boolean)

    /** Where the signs lie from the ace to 10, from the top on: as on every deck of the English pattern. None for others. */
    public fun pips(rank: Int): List<Pip> {
        fun both(vararg at: Float) = at.flatMap { listOf(0f to it, 1f to it) }
        fun middle(vararg at: Float) = at.map { 0.5f to it }
        val all = when (rank) {
            1 -> middle(0.5f)
            2 -> middle(0f, 1f)
            3 -> middle(0f, 0.5f, 1f)
            4 -> both(0f, 1f)
            5 -> both(0f, 1f) + middle(0.5f)
            6 -> both(0f, 0.5f, 1f)
            7 -> both(0f, 0.5f, 1f) + middle(0.25f)
            8 -> both(0f, 0.5f, 1f) + middle(0.25f, 0.75f)
            9 -> both(0f, THIRD, 2 * THIRD, 1f) + middle(0.5f)
            10 -> both(0f, THIRD, 2 * THIRD, 1f) + middle(THIRD / 2, 1 - THIRD / 2)
            else -> emptyList()
        }
        return all.map { (x, y) -> Pip(x, y, y > 0.501f) }.sortedWith(compareBy(Pip::y, Pip::x))
    }

    private const val THIRD = 1f / 3

    // --- Where they are on a card, in shares of its width and its height

    /** The middle of the left column of signs. */
    public const val LEFT: Float = 0.34f

    /** Of the right one. */
    public const val RIGHT: Float = 0.66f

    /** The middle of the uppermost signs. */
    public const val TOP: Float = 0.17f

    /** Of the lowest. */
    public const val LOW: Float = 0.83f

    /** The letter at the upper corner. The lower one is the same, turned around. */
    public const val INDEX_X: Float = 0.13f

    /** How far down it is. */
    public const val INDEX_Y: Float = 0.12f

    /** The sign below it. */
    public const val INDEX_SUIT: Float = 0.24f
}
