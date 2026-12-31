package net.arxenal

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import net.arxenal.math.CardFace
import net.arxenal.math.Decks
import net.arxenal.math.Suit
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

// Which card lies face down is told to nobody: neither in words, nor by an id, nor in what is written down of its options

// --- What a card is called --------------------------------------------------------------------------------------------

// "Queen of hearts", in the language of the app
internal fun Component.cardName(card: String): String {
    val face = Decks.parse(card) ?: return word(Word.CardNone)
    if (face.isJoker) return word(if (face.isRed) Word.CardJokerRed else Word.CardJoker)
    return word(Word.CardName, wordNamed("rank_${face.rankId}").orEmpty(), wordNamed("suit_${face.suit.id}").orEmpty())
}

// Whoever passes a card on that lies face down takes its code away, so without one it is a card all the same. A code that nothing has is a place for one, and so is none on what lies face up
private fun isCard(card: String, faceUp: Boolean): Boolean = Decks.parse(card) != null || card.isEmpty() && !faceUp

// And whether it can be seen
internal fun Component.cardWords(card: String, faceUp: Boolean): String =
    if (!isCard(card, faceUp)) word(Word.CardNone) else if (faceUp) word(Word.CardUp, cardName(card)) else word(Word.CardDown)

// --- How it looks -----------------------------------------------------------------------------------------------------

private fun Theme.cardSize(size: Dp): Extent = (if (size > 0.dp) size.value else px(Sizes.cardWidth)).let { Extent(it, it * 7 / 5) }

private fun Theme.corner(wide: Float): Float = if (tiny) 1f else max(2f, wide * 0.075f)

// In seven rows of seven, for the few pixels of a tiny screen: the red ones are hollow
private val TINY = mapOf(
    Suit.Spades to intArrayOf(0x08, 0x1C, 0x3E, 0x7F, 0x6B, 0x08, 0x1C),
    Suit.Hearts to intArrayOf(0x36, 0x49, 0x41, 0x41, 0x22, 0x14, 0x08),
    Suit.Diamonds to intArrayOf(0x08, 0x14, 0x22, 0x41, 0x22, 0x14, 0x08),
    Suit.Clubs to intArrayOf(0x1C, 0x1C, 0x6B, 0x7F, 0x6B, 0x08, 0x1C),
)

private val HEART = listOf(
    floatArrayOf(0f, 0.5f),
    floatArrayOf(-0.1f, 0.34f, -0.47f, 0.12f, -0.47f, -0.17f),
    floatArrayOf(-0.47f, -0.36f, -0.35f, -0.46f, -0.23f, -0.46f),
    floatArrayOf(-0.12f, -0.46f, -0.03f, -0.38f, 0f, -0.28f),
    floatArrayOf(0.03f, -0.38f, 0.12f, -0.46f, 0.23f, -0.46f),
    floatArrayOf(0.35f, -0.46f, 0.47f, -0.36f, 0.47f, -0.17f),
    floatArrayOf(0.47f, 0.12f, 0.1f, 0.34f, 0f, 0.5f),
)

// A heart on its head, and a foot
private val SPADE = listOf(
    floatArrayOf(0f, -0.5f),
    floatArrayOf(0.1f, -0.34f, 0.46f, -0.1f, 0.46f, 0.15f),
    floatArrayOf(0.46f, 0.32f, 0.34f, 0.39f, 0.23f, 0.39f),
    floatArrayOf(0.15f, 0.39f, 0.08f, 0.36f, 0.04f, 0.3f),
    floatArrayOf(0.05f, 0.39f, 0.1f, 0.46f, 0.18f, 0.5f),
    floatArrayOf(-0.18f, 0.5f),
    floatArrayOf(-0.1f, 0.46f, -0.05f, 0.39f, -0.04f, 0.3f),
    floatArrayOf(-0.08f, 0.36f, -0.15f, 0.39f, -0.23f, 0.39f),
    floatArrayOf(-0.34f, 0.39f, -0.46f, 0.32f, -0.46f, 0.15f),
    floatArrayOf(-0.46f, -0.1f, -0.1f, -0.34f, 0f, -0.5f),
)

private val DIAMOND = listOf(floatArrayOf(0f, -0.52f), floatArrayOf(0.4f, 0f), floatArrayOf(0f, 0.52f), floatArrayOf(-0.4f, 0f))

// The foot of a club, which goes up between its leaves
private val FOOT = listOf(
    floatArrayOf(-0.1f, -0.15f),
    floatArrayOf(0.1f, -0.15f),
    floatArrayOf(0.04f, 0.2f),
    floatArrayOf(0.05f, 0.38f, 0.1f, 0.46f, 0.2f, 0.5f),
    floatArrayOf(-0.2f, 0.5f),
    floatArrayOf(-0.1f, 0.46f, -0.05f, 0.38f, -0.04f, 0.2f),
)

// The sign of a suit in a square of `size`, told by its shape alone
internal fun Pen.suit(suit: Suit, cx: Float, cy: Float, size: Float, color: Color) {
    if (theme.tiny) {
        TINY.getValue(suit).forEachIndexed { row, bits ->
            for (column in 0..6) if (bits shr (6 - column) and 1 == 1) rect(Box(cx - 3 + column, cy - 3 + row, 1f, 1f), 0f, color)
        }
        return
    }
    when (suit) {
        Suit.Hearts -> curves(cx, cy, size, HEART, color)
        Suit.Diamonds -> curves(cx, cy, size, DIAMOND, color)
        Suit.Spades -> curves(cx, cy, size, SPADE, color)
        Suit.Clubs -> {
            for ((x, y) in listOf(0f to -0.26f, -0.25f to 0.1f, 0.25f to 0.1f)) disc(cx + x * size, cy + y * size, 0.24f * size, color)
            curves(cx, cy, size, FOOT, color)
        }
    }
}

// Five points, for the corners of a joker
private fun Pen.star(cx: Float, cy: Float, radius: Float, color: Color) = shape(
    (0 until 10).map { i ->
        val far = if (i % 2 == 0) radius else radius * 0.45f
        val angle = i * PI.toFloat() / 5
        cx + sin(angle) * far to cy - cos(angle) * far
    },
    color,
)

// Half of a figure, from the middle of the card up: a head with what it wears. The other half is the same, turned around
private fun Pen.halfFigure(rank: Int, cx: Float, cy: Float, w: Float, h: Float, ink: Color, pale: Color) {
    fun x(share: Float) = cx + share * w
    fun y(share: Float) = cy - share * h
    fun bar(left: Float, low: Float, right: Float, top: Float) = rect(Box(x(left), y(top), (right - left) * w, (top - low) * h), 0f, ink)
    fun corners(vararg at: Float) = shape(at.toList().chunked(2) { (a, b) -> x(a) to y(b) }, ink)
    corners(-0.21f, 0f, 0.21f, 0f, 0.21f, 0.02f, 0.03f, 0.165f, -0.03f, 0.165f, -0.21f, 0.02f) // Shoulders
    disc(x(0f), y(0.145f), 0.09f * w, ink)
    disc(x(0f), y(0.145f), 0.068f * w, pale) // A face
    when (rank) {
        KING -> { // Three points, and a beard
            corners(-0.115f, 0.195f, 0.115f, 0.195f, 0.145f, 0.275f, 0.06f, 0.235f, 0f, 0.295f, -0.06f, 0.235f, -0.145f, 0.275f)
            corners(-0.06f, 0.125f, 0.06f, 0.125f, 0f, 0.075f)
        }
        QUEEN -> { // A row of pearls, and hair at both sides
            bar(-0.1f, 0.195f, 0.1f, 0.215f)
            for (pearl in listOf(-0.09f, -0.045f, 0f, 0.045f, 0.09f)) disc(x(pearl), y(0.24f - abs(pearl) * 0.12f), 0.024f * w, ink)
            for (side in listOf(-0.1f, 0.1f)) {
                disc(x(side), y(0.12f), 0.034f * w, ink)
                disc(x(side * 1.05f), y(0.085f), 0.03f * w, ink)
            }
        }
        else -> { // A flat cap with a feather
            bar(-0.115f, 0.19f, 0.115f, 0.225f)
            corners(0.03f, 0.215f, 0.09f, 0.215f, 0.17f, 0.29f)
            disc(x(-0.09f), y(0.207f), 0.03f * w, ink)
        }
    }
}

private const val JACK = 11
private const val QUEEN = 12
private const val KING = 13

// A card around its middle, turned by so many degrees. What isn't a card is a place for one. `edge` is a line around it, for one that is picked or that the dial is on
private fun Component.drawCard(pen: Pen, cx: Float, cy: Float, size: Extent, card: String, faceUp: Boolean, degrees: Float = 0f, edge: Color? = null, edgeWidth: Float = 0f) {
    val behind = behind
    val face = Decks.parse(card)
    val letter = if (face == null || face.isJoker) "" else if (face.rank in 2..10) "${face.rank}" else wordNamed("rank_short_${face.rankId}").orEmpty()
    pen.turned(cx, cy, degrees) {
        val t = theme
        val look = t.on(behind).cards
        val box = Box(cx - size.w / 2, cy - size.h / 2, size.w, size.h)
        val radius = t.corner(size.w)
        val line = if (t.tiny) 1f else max(1f, t.px(2))
        if (edge != null) {
            rect(box.inset(-edgeWidth), radius + edgeWidth, edge)
            if (t.skin.oneBit) rect(box.inset(1 - edgeWidth), radius + edgeWidth - 1, Color.Black) // Or white would run into white
        }
        val there = isCard(card, faceUp)
        rect(box, radius, if (there) look.line else look.place)
        rect(box.inset(line), max(0f, radius - line), if (there) look.face else behind)
        if (!there) return@turned
        if (!faceUp) back(box, look) else if (face != null) front(face, letter, box, line, look)
    }
}

// A field in the colour of the skin, with a lattice, the same whichever way it lies
private fun Pen.back(box: Box, look: CardColors) {
    val tiny = theme.tiny
    val inside = box.inset(if (tiny) 2f else 0.07f * box.w)
    rect(inside, 0f, look.back)
    val across = if (tiny) 2 else 4
    val along = if (tiny) 3 else 6
    for (row in 0 until along) for (column in 0 until across) {
        val x = inside.x + (column + 0.5f) / across * inside.w
        val y = inside.y + (row + 0.5f) / along * inside.h
        if (tiny) {
            rect(Box(x - 1, y - 1, 2f, 2f), 0f, look.backMark)
            continue
        }
        val dx = inside.w / across * 0.34f
        val dy = inside.h / along * 0.34f
        shape(listOf(x to y - dy, x + dx to y, x to y + dy, x - dx to y), look.backMark)
    }
}

private fun Pen.front(card: CardFace, letter: String, box: Box, line: Float, look: CardColors) {
    val t = theme
    val ink = if (card.isRed) look.red else look.black
    val (cx, cy) = box.cx to box.cy
    val w = box.w
    val h = box.h
    if (t.tiny) { // A letter and a sign are all that fits
        if (card.isJoker) return icon(Icons.star, cx, cy, 11f, ink)
        text(t.small, letter, Box(box.x + 2, box.y + 2, w - 3, t.small.cap), Align.Left, ink)
        return suit(card.suit, cx + if (letter.length > 1) 0 else 2, box.bottom - 7, 7f, ink)
    }
    // Each half, the right way up for who sits there
    fun both(draw: Pen.() -> Unit) = listOf(0f, 180f).forEach { turned(cx, cy, it, draw) }
    val face = if (w >= t.px(150)) t.text else t.small
    both {
        val x = box.x + Decks.INDEX_X * w
        val y = box.y + Decks.INDEX_Y * h
        if (card.isJoker) return@both star(x, y, 0.1f * w, ink)
        // A small card has small letters, and so has one where a person made all of them larger
        within(face, letter, x, y, 0.25f * w, 0.13f * h, ink)
        suit(card.suit, x, box.y + Decks.INDEX_SUIT * h, 0.145f * w, ink)
    }
    if (card.isJoker) { // A cap with three points and bells
        val s = 0.62f * w
        for (side in listOf(-1, 1)) {
            shape(listOf(cx + side * 0.42f * s to cy + 0.2f * s, cx to cy + 0.2f * s, cx + side * 0.52f * s to cy - 0.22f * s), ink)
            disc(cx + side * 0.52f * s, cy - 0.24f * s, 0.075f * s, ink)
        }
        shape(listOf(cx - 0.24f * s to cy + 0.2f * s, cx + 0.24f * s to cy + 0.2f * s, cx to cy - 0.44f * s), ink.toward(look.face, 0.55f))
        disc(cx, cy - 0.46f * s, 0.075f * s, ink)
        return rect(Box(cx - 0.42f * s, cy + 0.18f * s, 0.84f * s, 0.14f * s), 0f, ink)
    }
    if (card.rank >= JACK) {
        val frame = Box(box.x + (Decks.LEFT - 0.1f) * w, box.y + 0.09f * h, (1 - 2 * (Decks.LEFT - 0.1f)) * w, 0.82f * h)
        frame(frame, 0f, ink, line)
        both {
            suit(card.suit, frame.x + 0.1f * w, frame.y + 0.075f * h, 0.14f * w, ink)
            halfFigure(card.rank, cx, cy, w, h, ink, look.face)
        }
        return rect(Box(frame.x + line, cy - line / 2, frame.w - 2 * line, line), 0f, look.face)
    }
    for (one in Decks.pips(card.rank)) {
        val x = box.x + (Decks.LEFT + one.x * (Decks.RIGHT - Decks.LEFT)) * w
        val y = box.y + (Decks.TOP + one.y * (Decks.LOW - Decks.TOP)) * h
        turned(x, y, if (one.turned) 180f else 0f) { suit(card.suit, x, y, if (card.rank == 1) 0.42f * w else 0.185f * w, ink) }
    }
}

// --- One card ---------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxPlayingCard] after it was made. Which one lies face down is told to nobody but who calls this. */
@Stable
public class ArxPlayingCardState : ComponentState<ArxPlayingCardOptions>(ArxPlayingCardOptions()), ArxReads {
    private var shown by mutableStateOf("")
    private var up by mutableStateOf(true)

    /** Which one it is, for the app. */
    public val card: String get() = shown

    /** Whether it can be seen. */
    public val faceUp: Boolean get() = up

    /** Another one, or turned over. */
    public fun setCard(card: String, faceUp: Boolean) {
        if (card == shown && faceUp == up) return
        shown = card
        up = faceUp
        changed()
    }

    override val name: String get() = "playing_card"
    override val wantedId: String get() = idOr(options.id, options.label, "card")
    override val stops: Int get() = if (options.onPress != null) 1 else 0

    override fun labelOf(options: ArxPlayingCardOptions): String = options.label

    override fun accept(last: ArxPlayingCardOptions?, now: ArxPlayingCardOptions) {
        if (last?.card != now.card || last.faceUp != now.faceUp) setCard(now.card, now.faceUp)
    }

    override fun activate(stop: Int) {
        options.onPress?.takeUnless { isGone }?.invoke()
    }

    /** Its name, or only that it lies face down, in words. */
    override val reads: String get() = cardWords(shown, up).let { if (label.isEmpty()) it else word(Word.LabelAndValue, label, it) }

    override fun describe(): List<Affordance> = if (stops > 0) listOf(about(Kind.Action).copy(label = reads)) else emptyList()

    override fun perform(id: String, operation: Operation): Outcome = pressed(operation) { activate(0) }

    override fun voice(): Voice = if (stops > 0) voiceOf(describe().single()) else Voice(reads)

    override fun measure(width: Float?): Extent = theme.cardSize(options.size)

    override fun stopRadius(stop: Int): Float = theme.corner(wide)

    override fun paint(pen: Pen): Unit = drawCard(pen, wide / 2, tall / 2, theme.cardSize(options.size), shown, up)
}

// --- What somebody holds ----------------------------------------------------------------------------------------------

/** One card in an [ArxCardHand]. */
@Immutable
public data class HandCard(
    /**
     * Its id, which others see, also while it lies face down: give it one that doesn't say which card it is. Left out: `card-1` and so on, which says nothing about it, and which it keeps while the
     * same card is there. Those that lie face down, or did before, all get new ones as soon as they lie in another order, as an id that went along would say where each
     * of them is. Whoever gives ids has to do that as well.
     */
    val id: String = "",
    /** Which one: `QH`, `10S`, `JOKER` or `JOKER-RED`. */
    val card: String = "",
    /** It can be seen. */
    val faceUp: Boolean = true,
) {
    // This may be logged
    override fun toString(): String = "HandCard(id=$id, card=${if (faceUp) card else "face down"})"
}

/**
 * What an app can do with an [ArxCardHand] after it was made. No card moves by itself: a press asks, and what is in the hand is what the app says. A card is known by its id and never by its place, so a
 * late request for one that was played reaches no other.
 */
@Stable
public class ArxCardHandState(picked: List<String> = emptyList()) : ComponentState<ArxCardHandOptions>(ArxCardHandOptions()), ArxReads {
    // Where a card lies, and how far it is turned
    private class Lies(val x: Float, val y: Float, val degrees: Float)

    private var all by mutableStateOf(emptyList<HandCard>())
    private var chosen by mutableStateOf(picked)
    private var turnedAway by mutableStateOf<Reason?>(null)

    // Those that got their id here, and how many did
    private var own = emptySet<String>()
    private var count by mutableIntStateOf(0)

    // The ids of the cards from before the activity was made again, in their order
    private var kept: List<String>? = null

    /** What it has, from left to right. */
    public val cards: List<HandCard> get() = all

    /** The ids of those that are picked, from left to right. */
    public val picked: List<String> get() = chosen

    /** Why what a person just did came to nothing: as many as can be are picked already. Null if it didn't. */
    public val refused: Reason? get() = turnedAway

    /** Others. The dial stays on its card, by the id, and those that are gone aren't picked any more. */
    public fun setCards(cards: List<HandCard>) {
        all = named(cards)
        chosen = fitting(chosen)
        changed()
    }

    /** Picks these and no others. Doesn't call back. */
    public fun pick(ids: List<String>) {
        val to = if (begun) fitting(ids) else ids
        if (to == chosen) return
        chosen = to
        changed()
    }

    // Those that there are, from left to right, and no more than can be
    private fun fitting(ids: List<String>) = all.map { it.id }.filter { it in ids }.let { if (options.most > 0) it.take(options.most) else it }

    // One that nobody named is the same as before if that card was there, so that the others keep their ids when one is played. Those that lie face down, or did before, keep theirs only as long as they lie
    // in the order that they had: after a shuffle an id that went along would say where each of them is
    private fun named(cards: List<HandCard>): List<HandCard> {
        val before = all
        val taken = cards.mapTo(HashSet()) { it.id }
        val same = cards.map { one ->
            if (one.id.isNotEmpty()) return@map -1
            before.indices.firstOrNull { before[it].id in own && before[it].id !in taken && before[it].card == one.card }?.also { taken += before[it].id } ?: -1
        }
        fun hidden(i: Int) = same[i] >= 0 && !(cards[i].faceUp && before[same[i]].faceUp)
        val inOrder = cards.indices.filter(::hidden).zipWithNext().all { (a, b) -> same[a] < same[b] }
        val restored = kept?.takeIf { it.size == cards.size }
        val mine = HashSet<String>()
        val ids = cards.mapIndexed { i, one ->
            if (one.id.isNotEmpty()) return@mapIndexed one.id
            var id = if (same[i] >= 0 && (inOrder || !hidden(i))) before[same[i]].id else restored?.get(i)?.takeIf { it !in taken }.orEmpty()
            while (id.isEmpty()) id = "card-${++count}".takeIf { it !in taken }.orEmpty()
            taken += id
            mine += id
            id
        }
        own = mine
        kept = null
        return unique(ids).mapIndexed { i, id -> cards[i].copy(id = id) }
    }

    override val name: String get() = "card_hand"
    override val wantedId: String get() = idOr(options.id, options.label, "hand")
    override val width: Width get() = options.width
    override val ownName: String get() = label.ifEmpty { word(Word.Hand) }
    override val isTogether: Boolean get() = options.picks
    override val idEnds: List<String> get() = if (options.picks) listOf(PUT_BACK) else emptyList()
    override val stops: Int get() = all.size

    // The card itself is raised, and has a line around it
    override val marksFocus: Boolean get() = true

    override fun nameOf(stop: Int): Any? = all.getOrNull(stop)?.id

    override fun labelOf(options: ArxCardHandOptions): String = options.label

    override fun accept(last: ArxCardHandOptions?, now: ArxCardHandOptions) {
        if (last?.cards != now.cards) setCards(now.cards)
        if (last != null && last.most != now.most) pick(chosen)
    }

    override fun sayingOf(options: ArxCardHandOptions): Any? = options.picked

    override fun assign(now: ArxCardHandOptions, first: Boolean): Unit = pick(now.picked)

    // Which cards there are the app says again
    override fun save(): Any? = arrayListOf(ArrayList(all.map { if (it.id in own) it.id else "" }), ArrayList(chosen), count)

    override fun restore(saved: Any) {
        val (ids, picked, count) = (saved as? List<*>)?.takeIf { it.size == 3 } ?: return
        kept = (ids as? List<*>)?.filterIsInstance<String>()
        chosen = (picked as? List<*>)?.filterIsInstance<String>().orEmpty()
        this.count = count as? Int ?: 0
    }

    // --- What a person does

    // From a person, or another program: false if it is so already, or if there are as many as can be
    private fun put(id: String, picked: Boolean): Boolean {
        if (id in chosen == picked) return false
        val others = if (picked && options.most == 1) emptyList() else chosen // One goes for the other
        if (picked && options.most > 0 && others.size >= options.most) {
            turnedAway = because("too_many")
            return false
        }
        turnedAway = null
        pick(if (picked) others + id else others - id)
        if (!isGone) options.onPick?.invoke(chosen)
        return true
    }

    override fun activate(stop: Int) {
        val id = all.getOrNull(stop)?.id ?: return
        if (options.picks) put(id, id !in chosen) else if (!isGone) options.onPlay?.invoke(id)
    }

    override fun tapped(x: Float, y: Float) {
        val on = cardUnder(x, y)
        if (on >= 0) reach(on) else if (usable) stage?.tappedBeside()
    }

    override val isTouched: Boolean get() = true

    override fun takesTouch(x: Float, y: Float): Boolean = true

    // --- To others

    override fun describe(): List<Affordance> {
        val list = about(Kind.List).copy(
            label = called,
            items = all.map { Item(it.id, cardWords(it.card, it.faceUp), it.id in chosen) },
            total = all.size,
            focused = stage?.takeIf { it.focused === this }?.focusedStop?.takeIf { it in all.indices } ?: -1,
        )
        if (!options.picks) return listOf(list)
        val back = about(Kind.Action).copy(id = id + PUT_BACK, label = word(Word.LabelAndPart, called, word(Word.PartPutBack)))
        return listOf(list, back.copy(enabled = back.enabled && chosen.isNotEmpty()))
    }

    override fun perform(id: String, operation: Operation): Outcome {
        if (id != this.id) { // To put one back
            val wanted = (operation as? Operation.Invoke ?: return Outcome.Unsupported).option
            if (wanted.isEmpty()) return Outcome.BadArguments
            if (all.none { it.id == wanted }) return Outcome.UnknownOption
            return if (put(wanted, false)) Outcome.Done else Outcome.NoEffect
        }
        val now = stage?.takeIf { it.focused === this }?.focusedStop ?: -1
        when (operation) {
            is Operation.Focus -> if (operation.index in all.indices) stage?.turnTo(this, operation.index) else return Outcome.BadArguments
            is Operation.Move -> {
                val to = now.plus(operation.by, all.lastIndex)
                if (all.isEmpty() || to == now) return Outcome.NoEffect
                stage?.turnTo(this, to)
            }
            is Operation.Select -> {
                if (all.isEmpty()) return Outcome.NoEffect
                val at = if (operation.option.isEmpty()) now else all.indexOfFirst { it.id == operation.option }
                val one = all.getOrNull(at) ?: return Outcome.UnknownOption
                if (!options.picks) activate(at) else if (one.id !in chosen && !put(one.id, true)) return Outcome.NoEffect // Picking it twice is picking it
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }

    /** Those that can be seen, and how many can't, in words. */
    override val reads: String
        get() {
            val seen = all.filter { it.faceUp }.map { joined(cardName(it.card), if (it.id in chosen) word(Word.CardPicked) else "") }
            val down = all.count { !it.faceUp }
            val says = seen + if (down > 0) listOf(word(Word.CardsDown, "$down")) else emptyList()
            return word(Word.LabelAndValue, called, if (says.isEmpty()) word(Word.Cards, "0") else sentences(says))
        }

    override fun voice(): Voice = Voice(called, state = refused?.words ?: word(Word.Cards, "${all.size}"), live = refused != null)

    override fun voices(): List<Voice> = all.mapIndexed { i, one ->
        Voice(
            cardWords(one.card, one.faceUp),
            Part.Button,
            selected = if (options.picks) one.id in chosen else null,
            enabled = enabled,
            press = { reach(i) },
            key = one.id,
            box = { stopBox(i) },
        )
    }

    // --- How it looks

    private val head: Float get() = if (label.isEmpty()) 0f else theme.titleHigh

    // For those that stand out
    private val room: Float get() = if (theme.tiny) 6f else theme.px(26)
    private val fans: Boolean get() = options.fan && !theme.tiny

    private fun radians(degrees: Float) = degrees * PI.toFloat() / 180

    private fun lies(index: Int): Lies {
        val t = theme
        val card = t.cardSize(options.size)
        val gaps = max(0, all.size - 1)
        val at = index - gaps / 2f
        val up = (if (all[index].id in chosen) room / 2 else 0f) + if (focusedStop == index) room / 2 else 0f
        val y = head + room + card.h / 2
        if (!fans) { // Beside each other, or over each other as far as that takes
            val each = if (gaps == 0) 0f else min(card.w + if (t.tiny) 2f else t.px(8), (wide - card.w) / gaps)
            return Lies(wide / 2 + at * each, y - up, 0f)
        }
        val far = FAR * card.h
        val most = 2 * asin(((wide - card.w * 1.25f) / 2 / far).coerceIn(0f, 1f)) * 180 / PI.toFloat() // So that the outer ones are whole
        val degrees = if (gaps == 0) 0f else at * min(FAN_EACH, min(FAN, most) / gaps)
        return Lies(wide / 2 + sin(radians(degrees)) * (far + up), y + far - cos(radians(degrees)) * (far + up), degrees)
    }

    // Each lies over the one before
    private fun cardUnder(x: Float, y: Float): Int {
        val card = theme.cardSize(options.size)
        return all.indices.lastOrNull { i ->
            val one = lies(i)
            val turned = radians(one.degrees)
            val dx = x - one.x
            val dy = y - one.y
            abs(dx * cos(turned) + dy * sin(turned)) <= card.w / 2 && abs(dy * cos(turned) - dx * sin(turned)) <= card.h / 2
        } ?: -1
    }

    override val letsThrough: Boolean get() = options.letsThrough

    // All cards, turned as they lie. Each goes around in the same way, so that where they lie over each other is no hole
    override fun drawn(density: Float): Path {
        val card = theme.cardSize(options.size)
        return Path().apply {
            for (i in all.indices) {
                val one = lies(i)
                val turned = radians(one.degrees)
                for ((x, y) in listOf(-1f to -1f, 1f to -1f, 1f to 1f, -1f to 1f)) {
                    val dx = x * card.w / 2
                    val dy = y * card.h / 2
                    val toX = (one.x + dx * cos(turned) - dy * sin(turned)) * density
                    val toY = (one.y + dx * sin(turned) + dy * cos(turned)) * density
                    if (x < 0 && y < 0) moveTo(toX, toY) else lineTo(toX, toY)
                }
                close()
            }
        }
    }

    // What can be seen of it: from its left edge to that of the next one
    override fun stopBox(stop: Int): Box {
        if (stop !in all.indices) return Box.None
        val card = theme.cardSize(options.size)
        val one = lies(stop)
        val seen = if (stop < all.lastIndex) (lies(stop + 1).x - one.x).coerceIn(1f, card.w) else card.w
        return Box(one.x - card.w / 2, one.y - card.h / 2, seen, card.h)
    }

    override fun measure(width: Float?): Extent {
        val t = theme
        val card = t.cardSize(options.size)
        // The outer ones hang lower, and their corners lower still
        val turned = if (fans) radians(FAN / 2) else 0f
        val lower = FAR * card.h * (1 - cos(turned)) + card.w / 2 * sin(turned)
        return Extent(width ?: t.metrics.column.value, head + room + card.h + lower + if (t.tiny) 1f else t.px(6))
    }

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val on = t.on(behind)
        val here = all.getOrNull(focusedStop)
        if (head > 0) {
            val refused = refused
            val says = when {
                refused != null -> refused.words
                here == null -> word(Word.Cards, "${all.size}")
                here.faceUp -> cardName(here.card)
                else -> cardWords(here.card, false)
            }
            pen.title(label, says, wide, behind)
        }
        val size = t.cardSize(options.size)
        val picked = t.markOf(Tone.Primary, behind)
        all.forEachIndexed { i, one ->
            val at = lies(i)
            if (one === here) {
                drawCard(pen, at.x, at.y, size, one.card, one.faceUp, at.degrees, if (t.skin.oneBit) Color.White else on.focus, if (tiny) 2f else t.px(5))
            } else {
                val thick = if (one.id !in chosen) 0f else if (tiny) 1f else t.px(4)
                drawCard(pen, at.x, at.y, size, one.card, one.faceUp, at.degrees, picked.takeIf { thick > 0 }, thick)
            }
        }
        if (all.isEmpty()) drawCard(pen, wide / 2, head + room + size.h / 2, size, "", true)
    }

    private companion object {
        const val PUT_BACK = "-put-back"

        // Degrees, of all of it at most, and from one to the next
        const val FAN = 44f
        const val FAN_EACH = 9f

        // From the middle of a card to the point around which they are turned, in heights of a card
        const val FAR = 2.1f
    }
}

// --- Cards on top of each other ---------------------------------------------------------------------------------------

/** What an app can do with an [ArxCardPile] after it was made. What is on top of one that lies face down is told to nobody. */
@Stable
public class ArxCardPileState : ComponentState<ArxCardPileOptions>(ArxCardPileOptions()), ArxReads {
    private var many by mutableIntStateOf(0)
    private var top by mutableStateOf("")
    private var up by mutableStateOf(false)

    /** How many there are. */
    public val count: Int get() = many

    /** All of it. */
    public fun set(count: Int, top: String, faceUp: Boolean) {
        many = max(0, count)
        this.top = top
        up = faceUp
        changed()
    }

    override val name: String get() = "card_pile"
    override val wantedId: String get() = idOr(options.id, options.label, "pile")
    override val stops: Int get() = if (options.onPress != null) 1 else 0
    override val ownName: String get() = label.ifEmpty { word(Word.Pile) }

    override fun labelOf(options: ArxCardPileOptions): String = options.label

    override fun accept(last: ArxCardPileOptions?, now: ArxCardPileOptions) {
        if (last?.count != now.count || last.top != now.top || last.faceUp != now.faceUp) set(now.count, now.top, now.faceUp)
    }

    override fun activate(stop: Int) {
        options.onPress?.takeUnless { isGone }?.invoke()
    }

    // The one on top can be seen
    private val shows: Boolean get() = up && Decks.parse(top) != null

    /** How many there are, and which one is on top if that can be seen, in words. */
    override val reads: String
        get() {
            val says = if (many == 0) word(Word.PileEmpty) else joined(word(Word.Cards, "$many"), if (shows) word(Word.CardOnTop, cardName(top)) else word(Word.PileDown))
            return word(Word.LabelAndValue, called, says)
        }

    override fun describe(): List<Affordance> = if (stops > 0) listOf(about(Kind.Action).copy(label = reads)) else emptyList()

    override fun perform(id: String, operation: Operation): Outcome = pressed(operation) { activate(0) }

    override fun voice(): Voice = if (stops > 0) voiceOf(describe().single()) else Voice(reads)

    // --- How it looks

    // More of them stand higher, up to a few edges
    private val each: Float get() = if (theme.tiny) 1f else theme.px(3)
    private val edges: Int get() = if (many > 20) 3 else if (many > 5) 2 else if (many > 1) 1 else 0

    override fun measure(width: Float?): Extent {
        val t = theme
        val card = t.cardSize(options.size)
        val below = if (label.isEmpty() && !options.showsCount) 0f else t.small.cap + if (t.tiny) 2f else t.px(14)
        return Extent(card.w + 3 * each, card.h + 3 * each + below)
    }

    override fun stopBox(stop: Int): Box {
        val card = theme.cardSize(options.size)
        val deep = edges * each
        return Box((wide - card.w - 3 * each) / 2, 3 * each - deep, card.w + deep, card.h + deep)
    }

    override fun stopRadius(stop: Int): Float = theme.corner(theme.cardSize(options.size).w)

    override fun paint(pen: Pen) {
        val t = theme
        val card = t.cardSize(options.size)
        val x = (wide - card.w - 3 * each) / 2 + card.w / 2
        val y = 3 * each + card.h / 2
        for (by in edges downTo 1) drawCard(pen, x + by * each, y - by * each, card, ANY, false) // Those below look out at the top right
        drawCard(pen, x, y, card, if (many == 0) "" else if (shows) top else ANY, shows || many == 0) // An empty one is a place, and no card that nobody knows
        val number = if (options.showsCount) "$many" else ""
        val words = if (label.isEmpty() || t.tiny) number.ifEmpty { label } else if (number.isEmpty()) label else word(Word.NameAndValue, label, number)
        pen.text(t.small, words, Box(0f, tall - t.small.cap - 1, wide, t.small.cap), Align.Center, t.on(behind).muted)
    }

    private companion object {
        // From behind they are all the same
        const val ANY = "AS"
    }
}
