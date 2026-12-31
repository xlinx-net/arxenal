package net.arxenal

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.dp
import net.arxenal.math.KeyLayout
import net.arxenal.math.Letters
import net.arxenal.math.Parts
import net.arxenal.math.TagParts
import net.arxenal.math.Units
import net.arxenal.math.turnedBy
import kotlin.math.max
import kotlin.math.min

private val Theme.rowHigh: Float get() = if (tiny) control(Size.Small) else control(Size.Medium) * 0.9f
private val Theme.pickHead: Float get() = high(Sizes.sliderHead, text.cap * 1.8f)

// --- Tree -------------------------------------------------------------------------------------------------------------

/** One row of an [ArxTree]. */
@Immutable
public data class TreeNode(
    /** Its id. Made from the label if left out. */
    val id: String = "",
    /** Its words. */
    val label: String = "",
    /** The id of the one that it is in. Without one it is at the top. One whose parent isn't there is left out, with all that is in it. */
    val parent: String = "",
    /** Drawn before its words. */
    val icon: Icon? = null,
    /** At its end, smaller. */
    val detail: String = "",
)

/**
 * What an app can do with an [ArxTree] after it was made. What is open, what is chosen and where the dial is stay, by the ids, when others
 * come or go.
 */
@Stable
public class ArxTreeState(chosen: String = "") : ComponentState<ArxTreeOptions>(ArxTreeOptions()), ArxValueState {
    // One that is to be seen
    private class Shown(val node: TreeNode, val level: Int, val isBranch: Boolean)

    private var all by mutableStateOf(emptyList<TreeNode>())
    private var opened by mutableStateOf(emptySet<String>())
    private var picked by mutableStateOf(chosen)

    // Each once: one that is in itself, by whatever way, is never reached
    private val rows: List<Shown> by derivedStateOf {
        val inside = all.groupBy(TreeNode::parent)
        buildList {
            fun below(parent: String, level: Int) {
                for (one in inside[parent].orEmpty()) {
                    val isBranch = one.id in inside
                    add(Shown(one, level, isBranch))
                    if (isBranch && one.id in opened) below(one.id, level + 1)
                }
            }
            below("", 0)
        }
    }

    private fun find(id: String): TreeNode? = all.find { it.id == id }

    /** The id of the one that is chosen, or nothing. */
    public val chosen: String get() = picked.takeIf { find(it) != null }.orEmpty()

    /** Whether it is open. */
    public fun isOpen(id: String): Boolean = id in opened

    /** Opens or closes one from code. Doesn't call back. */
    public fun setOpen(id: String, open: Boolean) {
        if (find(id) == null || isOpen(id) == open) return
        opened = if (open) opened + id else opened - id
        changed()
    }

    /** Chooses one from code, or none, and opens what it is in. Doesn't call back. */
    public fun choose(id: String) {
        if (id.isNotEmpty() && find(id) == null) return
        picked = id
        opened = opened + above(id)
        changed()
    }

    // What this one is in
    private fun above(id: String): Set<String> = generateSequence(find(id)) { find(it.parent) }.drop(1).take(all.size).map(TreeNode::id).toSet()

    /** Changes the rows. */
    public fun setNodes(nodes: List<TreeNode>) {
        val before = all
        val ids = unique(nodes.map { it.id.ifEmpty { idOf(it.label) } })
        all = nodes.mapIndexed { i, one -> one.copy(id = ids[i]) }
        // What was chosen and is gone isn't any more. What was said to be before there was anything counts now
        if (before.isNotEmpty() && find(picked) == null) picked = ""
        changed()
    }

    override val name: String get() = "tree"
    override val wantedId: String get() = idOr(options.id, options.label, "tree")
    override val width: Width get() = options.width
    override val ownName: String get() = label.ifEmpty { word(Word.Tree) }

    override fun labelOf(options: ArxTreeOptions): String = options.label

    override fun accept(last: ArxTreeOptions?, now: ArxTreeOptions) {
        if (last?.nodes != now.nodes) setNodes(now.nodes)
        // Only if the app says something else, where it doesn't hear of what a person opened
        if ((last != null || !restored) && last?.open != now.open) {
            shows = emptySet()
            openAll(now)
        }
    }

    // What the one is in that the app chose since it said which are open
    private var shows = emptySet<String>()

    private fun openAll(now: ArxTreeOptions) {
        val to = now.open.toSet() + shows
        if (to == opened) return
        opened = to
        changed()
    }

    override fun sayingOf(options: ArxTreeOptions): Any? = options.chosen

    override fun assign(now: ArxTreeOptions, first: Boolean) {
        if (all.isEmpty() || first) picked = now.chosen else if (now.chosen != chosen) {
            choose(now.chosen)
            shows = above(now.chosen)
        }
        if (saysAll && now.onOpen != null) openAll(now) // It hears of each, so saying nothing of it is a no
    }

    override fun save(): Any? = arrayListOf(picked, ArrayList(opened))

    override fun restore(saved: Any) {
        val (chosen, open) = (saved as? List<*>)?.takeIf { it.size == 2 } ?: return
        picked = chosen as? String ?: return
        opened = (open as? List<*>).orEmpty().filterIsInstance<String>().toSet()
    }

    // --- What a person does

    private fun flip(id: String, open: Boolean) {
        if (isOpen(id) == open) return
        setOpen(id, open)
        shows = shows - id
        options.onOpen?.takeUnless { isGone }?.invoke(id, open)
    }

    private fun pick(id: String) {
        if (id == picked) return
        picked = id
        changed()
        options.onChange?.takeUnless { isGone }?.invoke(id)
    }

    override val stops: Int get() = rows.size

    override fun nameOf(stop: Int): Any? = rows.getOrNull(stop)?.node?.id

    override fun activate(stop: Int) {
        val row = rows.getOrNull(stop) ?: return
        if (row.isBranch) flip(row.node.id, !isOpen(row.node.id)) else pick(row.node.id)
    }

    // --- To others

    private fun openId(node: TreeNode) = "$id-open-${node.id}"

    // What can be picked is a list. What has others in it is a toggle each, so that nobody closes one by accident
    override fun describe(): List<Affordance> {
        val leaves = rows.filter { !it.isBranch }
        val on = rows.getOrNull(focusedStop)
        val list = about(Kind.List).copy(
            items = leaves.map { Item(it.node.id, it.node.label, it.node.id == picked) },
            total = leaves.size,
            focused = if (on == null) -1 else leaves.indexOf(on),
        )
        return listOf(list) + rows.filter { it.isBranch }.map {
            about(Kind.Toggle).copy(
                id = openId(it.node),
                label = word(Word.LabelAndPart, it.node.label, word(Word.PartOpen)),
                on = isOpen(it.node.id),
                changed = false, // The list says so
                now = "",
            )
        }
    }

    override fun perform(id: String, operation: Operation): Outcome {
        if (id != this.id) {
            val row = rows.find { it.isBranch && openId(it.node) == id } ?: return Outcome.Unknown
            return switched(operation, isOpen(row.node.id)) { flip(row.node.id, !isOpen(row.node.id)) }
        }
        val leaves = rows.indices.filter { !rows[it].isBranch }
        val now = leaves.indexOf(focusedStop)
        when (operation) {
            is Operation.Move, is Operation.Focus -> {
                val to = if (operation is Operation.Focus) operation.index else {
                    if (leaves.isEmpty()) return Outcome.NoEffect
                    now.plus((operation as Operation.Move).by, leaves.lastIndex)
                }
                stage?.turnTo(this, leaves.getOrNull(to) ?: return Outcome.BadArguments)
                changed()
            }
            is Operation.Select -> {
                if (leaves.isEmpty()) return Outcome.NoEffect
                val to = if (operation.option.isEmpty()) now else leaves.indexOfFirst { rows[it].node.id == operation.option }
                pick(rows[leaves.getOrNull(to) ?: return Outcome.UnknownOption].node.id)
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }

    override fun voice(): Voice = Voice(called, state = find(chosen)?.label)

    override fun voices(): List<Voice> = rows.mapIndexed { i, row ->
        val node = row.node
        Voice(
            joined(node.label, node.detail),
            if (row.isBranch) Part.Button else Part.RadioButton,
            selected = if (row.isBranch) null else node.id == picked,
            state = if (row.isBranch) word(if (isOpen(node.id)) Word.IsOpen else Word.IsClosed) else null,
            enabled = enabled,
            press = { reach(i) },
            box = { stopBox(i) },
        )
    }

    // --- How it looks

    private val head: Float get() = if (label.isEmpty()) 0f else theme.pickHead

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, max(1f, head + stops * theme.rowHigh))

    override fun stopBox(stop: Int): Box = theme.rowHigh.let { Box(0f, head + stop * it, wide, it) }

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(theme.rowHigh), theme.px(16))

    override fun paint(pen: Pen) {
        val t = theme
        val on = t.on(behind)
        val size = t.icon(Size.Small)
        val pad = if (t.tiny) 1f else t.px(10)
        val step = if (t.tiny) 6f else t.px(26)
        pen.text(t.body, label, Box(0f, 0f, wide, head), Align.Left, on.text)
        rows.forEachIndexed { i, row ->
            val node = row.node
            val box = stopBox(i)
            val chosen = !row.isBranch && node.id == picked
            if (pressed && pressedStop == i) pen.rect(box, stopRadius(i), on.rowPressed)
            var left = pad + min(row.level, DEEPEST) * step
            var right = box.right - pad
            if (row.isBranch) pen.icon(if (isOpen(node.id)) Icons.chevronDown else Icons.chevronRight, left + size / 2, box.cy, size, on.marks.neutral)
            left += size + if (t.tiny) 2f else t.px(8)
            if (node.icon != null && !t.tiny) {
                pen.icon(node.icon, left + size / 2, box.cy, size, if (chosen) on.marks.primary else on.marks.neutral)
                left += size + t.px(10)
            }
            if (chosen) {
                pen.icon(Icons.check, right - size / 2, box.cy, size, on.marks.primary, 1.4f)
                right -= size + t.wordsGap / 2
            }
            if (node.detail.isNotEmpty() && !t.tiny) {
                val room = min(t.small.width(node.detail) + 1, (right - left) / 2)
                pen.text(t.small, node.detail, Box(right - room, box.y, room, box.h), Align.Right, on.muted)
                right -= room + t.wordsGap / 2
            }
            pen.text(t.body, node.label, Box(left, box.y, right - left, box.h), Align.Left, if (chosen) on.words.primary else on.text)
        }
    }

    private companion object {
        // Those that are deeper aren't moved in any further
        const val DEEPEST = 6
    }
}

// --- Transfer list ----------------------------------------------------------------------------------------------------

/** One thing in an [ArxTransferList]. */
@Immutable
public data class TransferItem(
    /** Its id. Made from the label if left out. */
    val id: String = "",
    /** Its words. */
    val label: String = "",
)

/** What an app can do with an [ArxTransferList] after it was made. The dial goes with the item that a person moves. */
@Stable
public class ArxTransferListState(chosen: List<String> = emptyList()) :
    ComponentState<ArxTransferListOptions>(ArxTransferListOptions()), ArxValueState {
    private var all by mutableStateOf(emptyList<TransferItem>())
    private var picked by mutableStateOf(chosen)
    private var turnedAway by mutableStateOf<Reason?>(null)

    /** The ids of those in the second list, in its order. */
    public val chosen: List<String> get() = picked.distinct().filter { id -> all.any { it.id == id } }

    /** That no more fit, or null once something else happened here. */
    public val refused: Reason? get() = turnedAway

    /** Chooses from code. What isn't an item is left out. Doesn't call back. */
    public fun setChosen(ids: List<String>) {
        if (ids == picked) return
        picked = ids.toList()
        forgive()
        changed()
    }

    /** Changes the items. Those that are chosen and still there stay chosen. */
    public fun setItems(items: List<TransferItem>) {
        val before = all
        val ids = unique(items.map { it.id.ifEmpty { idOf(it.label) } })
        all = items.mapIndexed { i, one -> one.copy(id = ids[i]) }
        if (before.isNotEmpty()) picked = chosen
        changed()
    }

    // The first list and then the second
    private val order: List<TransferItem>
        get() = chosen.let { ids -> all.filter { it.id !in ids } + ids.mapNotNull { id -> all.find { it.id == id } } }

    private val available: Int get() = all.size - chosen.size
    private val isFull: Boolean get() = options.most > 0 && chosen.size >= options.most

    override val name: String get() = "transfer_list"
    override val wantedId: String get() = idOr(options.id, options.label, "transfer")
    override val idEnds: List<String> get() = listOf(AVAILABLE, CHOSEN)
    override val width: Width get() = options.width

    override fun labelOf(options: ArxTransferListOptions): String = options.label

    override fun accept(last: ArxTransferListOptions?, now: ArxTransferListOptions) {
        if (last?.items != now.items) setItems(now.items)
    }

    override fun sayingOf(options: ArxTransferListOptions): Any? = options.chosen

    override fun assign(now: ArxTransferListOptions, first: Boolean): Unit = if (now.chosen == chosen) Unit else setChosen(now.chosen)

    override fun save(): Any? = ArrayList(picked)

    override fun restore(saved: Any) {
        picked = (saved as? List<*>)?.filterIsInstance<String>() ?: return
    }

    private fun forgive() {
        turnedAway = null
    }

    override fun left(): Unit = forgive()

    override fun stopReached(stop: Int): Unit = forgive()

    // What a person did
    private fun move(id: String) {
        val ids = chosen
        if (id !in ids && isFull) {
            turnedAway = because("too_many")
            return
        }
        setChosen(if (id in ids) ids - id else ids + id)
        options.onChange?.takeUnless { isGone }?.invoke(chosen)
    }

    override val stops: Int get() = all.size

    override fun nameOf(stop: Int): Any? = order.getOrNull(stop)?.id

    override fun activate(stop: Int) {
        order.getOrNull(stop)?.let { move(it.id) }
    }

    // --- To others: two lists. Selecting an item of one moves it to the other, and it isn't in the first one then

    private fun sideOf(second: Boolean): String =
        (if (second) options.chosenLabel else options.availableLabel).ifEmpty { word(if (second) Word.Chosen else Word.Available) }

    private fun rangeOf(second: Boolean): IntRange = if (second) available until all.size else 0 until available

    override fun describe(): List<Affordance> = listOf(false, true).map { second ->
        val range = rangeOf(second)
        val some = order.slice(range)
        about(Kind.List).copy(
            id = id + if (second) CHOSEN else AVAILABLE,
            label = if (label.isEmpty()) sideOf(second) else word(Word.LabelAndPart, label, sideOf(second)),
            items = some.map { Item(it.id, it.label) },
            total = some.size,
            focused = if (focusedStop in range) focusedStop - range.first else -1,
            changed = second && unsent, // What is chosen is the value
            now = if (second) elsewhere else "",
        )
    }

    override fun perform(id: String, operation: Operation): Outcome {
        val second = id.endsWith(CHOSEN)
        val range = rangeOf(second)
        val count = range.count()
        val now = if (focusedStop in range) focusedStop - range.first else -1
        when (operation) {
            is Operation.Move, is Operation.Focus -> {
                val to = if (operation is Operation.Focus) operation.index else {
                    if (count == 0) return Outcome.NoEffect
                    now.plus((operation as Operation.Move).by, count - 1)
                }
                if (to !in 0 until count) return Outcome.BadArguments
                stage?.turnTo(this, range.first + to)
                changed()
            }
            is Operation.Select -> {
                if (count == 0) return Outcome.NoEffect
                val some = order.slice(range)
                val one = (if (operation.option.isEmpty()) some.getOrNull(now) else some.find { it.id == operation.option }) ?: return Outcome.UnknownOption
                if (!second && isFull) return Outcome.NoEffect
                move(one.id)
            }
            else -> return Outcome.Unsupported
        }
        return Outcome.Done
    }

    override fun voice(): Voice? = if (label.isEmpty() && refused == null) null else Voice(label, state = refused?.words, live = refused != null)

    override fun voices(): List<Voice> = order.mapIndexed { i, one ->
        Voice(one.label, Part.Button, state = sideOf(i >= available), enabled = enabled, press = { reach(i) }, box = { stopBox(i) })
    }

    // --- How it looks

    private val head: Float get() = theme.pickHead

    // One with nothing in it has room for the words that say so
    override fun measure(width: Float?): Extent = Extent(
        width ?: theme.metrics.column.value,
        2 * head + (max(1, available) + max(1, all.size - available)) * theme.rowHigh + theme.metrics.gap,
    )

    private fun top(second: Boolean): Float = if (second) head + max(1, available) * theme.rowHigh + theme.metrics.gap else 0f

    override fun stopBox(stop: Int): Box {
        val second = stop >= available
        return Box(0f, top(second) + head + (stop - if (second) available else 0) * theme.rowHigh, wide, theme.rowHigh)
    }

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(theme.rowHigh), theme.px(16))

    override fun paint(pen: Pen) {
        val t = theme
        val on = t.on(behind)
        val size = t.icon(Size.Small)
        val pad = if (t.tiny) 1f else t.px(10)
        for (second in listOf(false, true)) {
            val count = rangeOf(second).count()
            val top = top(second)
            val why = refused.takeIf { second }
            val right = why?.words ?: if (second && options.most > 0) word(Word.DigitsOf, "$count", "${options.most}") else "$count"
            val room = t.small.width(right) + 1
            pen.text(t.small, right, Box(wide - room, top, room, head), Align.Right, if (why != null) on.words.danger else on.muted)
            pen.text(t.body, sideOf(second), Box(0f, top, wide - room - t.metrics.gap, head), Align.Left, on.text)
            if (!t.tiny) pen.rect(Box(0f, top + head - 1, wide, 1f), 0f, on.dividingLine)
            if (count == 0) pen.text(t.small, word(Word.None), Box(pad, top + head, wide - 2 * pad, t.rowHigh), Align.Left, on.muted)
        }
        order.forEachIndexed { i, one ->
            val second = i >= available
            val box = stopBox(i)
            if (pressed && pressedStop == i) pen.rect(box, stopRadius(i), on.rowPressed)
            val color = if (second) on.marks.neutral else if (isFull) on.noFurther else on.marks.primary
            pen.icon(if (second) Icons.minus else Icons.plus, box.right - pad - size / 2, box.cy, size, color, 1.3f)
            pen.text(t.body, one.label, Box(pad, box.y, box.w - 3 * pad - size, box.h), Align.Left, on.text)
        }
    }

    private companion object {
        const val AVAILABLE = "-available"
        const val CHOSEN = "-chosen"
    }
}

// --- Tags -------------------------------------------------------------------------------------------------------------

/**
 * What an app can do with an [ArxTagField] after it was made. A press on a tag takes it away, and one on the last place brings a keyboard
 * for another. A keyboard that is really there types into that place, and a comma or a press adds what was typed.
 */
@Stable
public class ArxTagFieldState(tags: List<String> = emptyList()) :
    TypingState<ArxTagFieldOptions, List<String>>(ArxTagFieldOptions(), tags.joinToString()) {
    private val rule: TagParts get() = how as TagParts

    // What is being typed, which isn't a tag yet
    private var typedWord by mutableStateOf("")

    /** The same as a text, with commas between them. */
    public override val text: String get() = super.text

    /** All of them. */
    public val tags: List<String> get() = current

    /** Sets them from code. False, and nothing changed, if they won't do. Doesn't call back. */
    public fun setTags(tags: List<String>): Boolean {
        if (rule.whyNot(tags) != null || tags.isEmpty() && required) return false
        if (tags != current || !known) replace(tags.toList())
        return true
    }

    override val name: String get() = "tag_field"
    override val what: Word get() = Word.Tags
    override val plainId: String get() = "tags"
    override val idEnds: List<String> get() = listOf(ADD, REMOVE, TAGS)

    override val hasBlank: Boolean get() = true
    override val isBlank: Boolean get() = current.isEmpty()

    // Each tag has a place that takes it away
    override val offersNone: Boolean get() = false

    override fun partsOf(options: ArxTagFieldOptions, needed: Boolean): Parts<List<String>> = TagParts(options.most, options.maxLength, needed)

    override fun valueOf(options: ArxTagFieldOptions): String = options.tags.joinToString()

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(tags)
    }

    private val ids: List<String> get() = unique(tags.map(::idOf))

    // The place for another one
    private val free: Int get() = tags.size

    override fun nameOf(stop: Int): Any? = if (stop == free) FREE else ids.getOrNull(stop)

    // --- What a person does

    // False, and refused, if they won't do
    private fun put(to: List<String>): Boolean {
        val why = rule.whyNot(to)
        if (why != null) {
            refuse(because(why))
            return false
        }
        if (to == current && known) return true
        replace(to) // Also the last one of a field that has to have one: it goes all the same, and the field says so
        told()
        return true
    }

    private fun addWord(): Boolean {
        if (!put(tags + typedWord.trim(' '))) return false
        typedWord = ""
        return true
    }

    private fun takeAway(index: Int): Boolean = put(tags.filterIndexed { i, _ -> i != index })

    override val holds: Boolean get() = false

    override fun activate(stop: Int) {
        when {
            stop < free -> takeAway(stop)
            typedWord.isNotEmpty() -> if (addWord()) stage?.focus(this, free)
            options.most > 0 && free >= options.most -> refuse(because("too_many"))
            else -> open(0, free)
        }
    }

    override val writing: Boolean get() = typedWord.isNotEmpty() && !edits

    override fun finishWriting(): Unit = activate(free)

    override fun typed(letter: String): Boolean {
        forgive()
        stage?.focus(this, free)
        if (letter == ",") {
            if (typedWord.isNotBlank() && addWord()) stage?.focus(this, free)
        } else if (Letters.isText(letter)) {
            typedWord += letter
        }
        return true
    }

    override fun erase(): Boolean {
        forgive()
        if (typedWord.isNotEmpty()) {
            typedWord = Letters.remove(typedWord, Letters.count(typedWord) - 1)
        } else if (tags.isNotEmpty()) {
            takeAway(tags.lastIndex)
            stage?.focus(this, free)
        }
        return true
    }

    // All of them are added, or none
    override fun paste(text: String): Boolean {
        val all = text.trim(::isSpace)
        return usable && all.isNotEmpty() && put(tags + rule.split(all))
    }

    override fun tapped(x: Float, y: Float) {
        if (!usable) return
        val stop = (0 until stops).firstOrNull { stopBox(it).contains(x, y) } ?: return stage?.tappedBeside() ?: Unit
        stage?.go(this, stop, false) { activate(stop) }
    }

    // --- A keyboard on the screen

    override val layout: KeyLayout get() = KeyLayout.Text
    override val draft: String get() = typedWord

    // Only the last place is one that somebody types into
    override val covered: Boolean get() = false

    override fun covers(part: Int): Boolean = edits && part == free

    override fun contentBox(width: Float): Box? =
        if (edits) placeOf(free, width).inset(if (theme.tiny) 2f else theme.px(16), 0f) else null

    private fun whyNotThis(one: String): String? = if (one.isBlank()) null else rule.whyNot(tags + one.trim(' '))

    // A comma ends it, but not one that won't do: then it says why
    override fun cleaned(text: String): String {
        val fine = text.filterNot(Char::isISOControl)
        val why = if (',' in fine) whyNotThis(fine.substringBefore(',')) else null
        if (why != null) refuse(because(why))
        return if (why != null || fine.substringBefore(',').isBlank()) fine.filter { it != ',' } else fine
    }

    override fun hasRoomFor(text: String): Boolean = Letters.count(text.substringBefore(',')) <= rule.longest

    override fun edit(text: String) {
        forgive()
        typedWord = text.substringBefore(',')
        if (',' in text && addWord()) typedWord = text.substringAfter(',').filter { it != ',' }.trimStart()
    }

    override fun pasted(before: String, at: Int, more: String): String? = if (paste(more)) before else null

    // A word that the keyboard completed is one that somebody writes
    override fun given(before: String, at: Int, more: String): String? {
        if (',' in more) return pasted(before, at, more)
        return (before.substring(0, at) + more + before.substring(at)).takeIf { Letters.isText(it) && hasRoomFor(it) }
    }

    override val into: Typing = object : Typing {
        override val typed: String get() = typedWord
        override val typedNote: String get() = whyNotThis(typedWord)?.let { because(it).words }.orEmpty()
        override val typedFine: Boolean get() = whyNotThis(typedWord) == null

        override fun takeKey(key: String, caret: Int): Int {
            val at = caret.coerceIn(0, Letters.count(typedWord))
            return when {
                key == ArxKeyboardState.DELETE -> {
                    if (at == 0) return 0
                    typedWord = Letters.remove(typedWord, at - 1)
                    at - 1
                }
                key == "," || Letters.count(typedWord) >= rule.longest -> at
                else -> {
                    typedWord = Letters.insert(typedWord, at, key)
                    at + 1
                }
            }
        }

        override fun takeTyped(text: String): Boolean {
            if (whyNotThis(text) != null) return false
            typedWord = text
            return true
        }

        override fun takeDone() {
            if (typedWord.isNotBlank()) addWord() else typedWord = ""
        }
    }

    // --- To others: all of them at once, and one more or one less

    private fun part(kind: Kind, end: String, word: Word) = about(kind).copy(
        id = id + end,
        label = word(Word.LabelAndPart, called, word(word)),
        changed = false, // The first says so
        now = "",
    )

    override fun describe(): List<Affordance> = super.describe() + part(Kind.Action, ADD, Word.PartAdd) + if (tags.isEmpty()) emptyList() else {
        val all = ids
        listOf(
            part(Kind.Action, REMOVE, Word.PartRemove).copy(chooseFrom = id + TAGS),
            part(Kind.List, TAGS, Word.PartTags).copy(items = tags.mapIndexed { i, one -> Item(all[i], one) }, total = tags.size),
        )
    }

    override fun perform(id: String, operation: Operation): Outcome {
        if (id == this.id) {
            if (operation != Operation.Invoke()) return super.perform(id, operation)
            stage?.turnTo(this, free)
            return Outcome.Done
        }
        if (operation !is Operation.Invoke || id == this.id + TAGS) return Outcome.Unsupported
        if (id == this.id + ADD) { // One, and nothing that would be two
            val to = tags + operation.option.trim(' ')
            return if (rule.whyNot(to) == null && put(to)) Outcome.Done else Outcome.BadArguments
        }
        if (operation.option.isEmpty()) return Outcome.BadArguments
        val index = ids.indexOf(operation.option)
        if (index < 0) return Outcome.UnknownOption
        takeAway(index)
        return Outcome.Done
    }

    override fun voice(): Voice = Voice(
        called,
        state = joined(toldValue, wrong?.words.orEmpty()),
        enabled = enabled,
        live = refused != null,
        write = ::take,
    )

    override fun voices(): List<Voice> = tags.mapIndexed { i, one ->
        Voice(joined(one, word(Word.PartRemove)), Part.Button, enabled = enabled, press = { reach(i) }, box = { stopBox(i) })
    } + Voice(word(Word.Add), Part.Button, state = typedWord.ifEmpty { null }, enabled = enabled, press = { reach(free) }, box = { stopBox(free) })

    // --- How it looks

    override fun pieces(open: Boolean): List<Piece> {
        val last = if (typedWord.isEmpty()) {
            Piece(if (tags.isEmpty()) word(Word.Add) else "", free, faint = true, pad = PAD, icon = Icons.plus)
        } else {
            Piece(typedWord + "_", free, pad = PAD)
        }
        return tags.mapIndexed { i, one -> Piece(one, i, pad = PAD, icon = Icons.cross) } +
            if (edits) last.copy(least = theme.px(160)) else last
    }

    override val note: String get() = if (options.most > 0) word(Word.DigitsOf, "${tags.size}", "${options.most}") else ""
    override val hasNote: Boolean get() = true
    override val boxed: Boolean get() = true
    override val wraps: Boolean get() = true
    override val marksFocus: Boolean get() = false

    override fun paintAfter(pen: Pen): Unit = Unit

    override fun stopBox(stop: Int): Box =
        super.stopBox(stop).let { if (it.w <= 0) it else it.inset(if (theme.tiny) 0f else theme.px(4), if (theme.tiny) 0f else theme.px(1)) }

    override fun stopRadius(stop: Int): Float = theme.controlRadius(stopBox(stop).h)

    private companion object {
        const val ADD = "-add"
        const val REMOVE = "-remove"
        const val TAGS = "-tags"

        // No tag has this id
        const val FREE = " "
        const val PAD = 19
    }
}

// --- Combo box --------------------------------------------------------------------------------------------------------

/**
 * What an app can do with an [ArxComboBox] after it was made. It is a select with a field over its list, which shows only what has that text
 * in it. Being done with the text picks the row that is left, if it is one.
 */
@Stable
public class ArxComboBoxState(chosen: Int = -1) : SelectingState<ArxComboBoxOptions>(ArxComboBoxOptions(), chosen) {
    override val name: String get() = "combo_box"
    override val wantedId: String get() = options.id
    override val width: Width get() = options.width
    override val mark: Icon get() = Icons.search

    override fun labelOf(options: ArxComboBoxOptions): String = options.label

    override fun givenOf(options: ArxComboBoxOptions): Given = options.run { Given(choices, chosen, hint, onChange) }

    override fun chooser(options: ArxChooserOptions): ArxChooserState {
        lateinit var made: ArxChooserState
        made = ArxChooserState(options) { list ->
            val column = theme.metrics.column.value
            ArxSearchFieldOptions(
                id = "$id-find",
                placeholder = label.ifEmpty { null }, // What it is for, as there is no title
                list = list,
                width = Width.of((if (theme.tiny) column else min(column, theme.px(270))).dp),
                onDone = { made.pickTheOnlyOne() },
            )
        }
        return made
    }
}

// --- Stepper ----------------------------------------------------------------------------------------------------------

/** A unit that an [ArxStepper] can show. */
@Immutable
public data class StepperUnit(
    /** Written after the number, such as °F. */
    val label: String = "",
    /** Its id. Made from the label if left out. */
    val id: String = "",
    /** One of these is so many of the first unit. */
    val factor: Float = 1f,
    /** None of these is so much of the first unit: °F has -17.77778 beside °C. */
    val offset: Float = 0f,
    /** How far a step goes in this one. 0 is as far as that of the component. */
    val step: Float = 0f,
)

/**
 * What an app can do with an [ArxStepper] after it was made. Its value is always in the first unit. Another unit is another way to show it,
 * and leaves it as it is.
 */
@Stable
public class ArxStepperState(value: Float? = 0f) : ComponentState<ArxStepperOptions>(ArxStepperOptions()), ArxValueState, ArxReads {
    private var at by mutableFloatStateOf(value?.takeIf(Float::isFinite) ?: 0f)
    private var isKnown by mutableStateOf(value != null && value.isFinite())
    private var must by mutableStateOf(false)
    private var units by mutableStateOf(emptyList<StepperUnit>())
    private var which by mutableIntStateOf(0)

    // The dial sets the unit, and not the number
    private var onUnit by mutableStateOf(false)
    private var kept: String? = null

    /** The value in the first unit. The lowest one while nobody knows it. */
    public val value: Float get() = at

    /** Whether somebody knows the value. */
    public val known: Boolean get() = isKnown

    /** Nobody knows the value any more. Its unit stays. Doesn't call back. */
    public fun setUnknown() {
        at = options.min
        if (!isKnown) return
        isKnown = false
        changed()
    }

    /** As with a slider: see [ArxRangeOptions.mustReach]. Setting it is so until the options say something else. */
    public var mustReach: Boolean
        get() = must
        set(value) {
            if (value == must) return
            must = value
            changed()
        }

    /** That nobody knows the value. Otherwise nothing, as the system says the value itself. */
    override val reads: String get() = if (known) "" else notKnown

    /** The value in the unit that is shown. */
    public val shown: Float get() = Units.fromBase(at, inUse.factor, inUse.offset)

    /** The id of the unit that is shown, or nothing if it has none. */
    public val unit: String get() = units.getOrNull(which)?.id.orEmpty()

    private val inUse: StepperUnit get() = units.getOrNull(which) ?: PLAIN
    private val step: Float get() = if (inUse.step > 0) inUse.step else if (options.step > 0) options.step else 1f

    private fun inside(value: Float) = if (begun) max(options.min, min(value, max(options.min, options.max))) else value

    /** Sets the value from code, in the first unit. Doesn't call back. */
    public fun setValue(value: Float) {
        val to = inside(value)
        if (to == at && isKnown || !to.isFinite()) return
        at = to
        isKnown = true
        changed()
    }

    /** Shows another unit. False if there is none with this id. Doesn't call back. */
    public fun setUnit(id: String): Boolean {
        val to = units.indexOfFirst { it.id == id }
        if (to < 0) return false
        if (to != which) {
            which = to
            changed()
        }
        return true
    }

    override val name: String get() = "stepper"
    override val wantedId: String get() = options.id
    override val idEnds: List<String> get() = listOf(UNIT)
    override val width: Width get() = options.width

    override fun meant(options: ArxStepperOptions): ArxStepperOptions = options.run { copy(min = min.or(0f), max = max.or(100f), step = step.or(1f)) }

    override fun labelOf(options: ArxStepperOptions): String = options.label

    override fun accept(last: ArxStepperOptions?, now: ArxStepperOptions) {
        if (last?.units != now.units) {
            val shows = kept ?: unit
            kept = null
            val ids = unique(now.units.map { it.id.ifEmpty { idOf(it.label) } })
            units = now.units.mapIndexed { i, one -> one.copy(id = ids[i]) }
            which = max(0, ids.indexOf(shows))
        }
        if ((last != null || !restored) && last?.unit != now.unit) setUnit(now.unit.ifEmpty { units.firstOrNull()?.id.orEmpty() })
        if (last?.mustReach != now.mustReach) mustReach = now.mustReach
        at = if (isKnown) inside(at) else now.min
    }

    override fun sayingOf(options: ArxStepperOptions): Any? = options.value

    // Without a unit the app says nothing about it, and the one that a person took stays
    override fun assign(now: ArxStepperOptions, first: Boolean) {
        val to = now.value
        if (to == null || first && !to.isFinite()) setUnknown() else setValue(to) // Later what isn't a number changes nothing
        if (now.unit.isNotEmpty()) setUnit(now.unit)
    }

    override fun save(): Any? = arrayListOf(if (isKnown) at else NOBODY, unit)

    override fun restore(saved: Any) {
        val (value, unit) = (saved as? List<*>)?.takeIf { it.size == 2 } ?: return
        isKnown = value != NOBODY
        at = if (isKnown) value as? Float ?: return else at
        kept = unit as? String
    }

    // --- What a person does

    private fun put(shown: Float): Boolean {
        val before = at.takeIf { isKnown }
        setValue(Units.toBase(shown, inUse.factor, inUse.offset))
        if (at.takeIf { isKnown } == before) return false
        options.onChange?.takeUnless { isGone }?.invoke(at, unit)
        return true
    }

    // Nothing says what one step more than what nobody knows would be
    private fun nudge(steps: Int): Boolean = steps != 0 && isKnown && put(Units.stepped(shown, step, steps))

    private fun show(index: Int) {
        if (index == which) return
        which = index
        changed()
        options.onChange?.takeUnless { isGone }?.invoke(at.takeIf { isKnown }, unit)
    }

    override val stops: Int get() = 1
    override val holds: Boolean get() = true
    override val upIsMore: Boolean get() = true

    override fun taken() {
        onUnit = false
    }

    override fun turned(steps: Int) {
        if (onUnit && units.size > 1) show(turnedBy(which, steps, units.size)) else nudge(steps)
    }

    override fun nextPart(): Boolean {
        if (onUnit || units.size < 2) return false
        onUnit = true
        return true
    }

    // --- To others

    override fun describe(): List<Affordance> {
        val ends = listOf(options.min, options.max).map { Units.fromBase(it, inUse.factor, inUse.offset) }
        val number = about(Kind.Range).copy(
            value = Units.stepped(shown, step / 1000, 0),
            min = ends.min(), // One unit may count the other way
            max = ends.max(),
            step = step,
            unit = inUse.label,
            unknown = !isKnown,
            mustReach = must,
        )
        if (units.size < 2) return listOf(number)
        val list = about(Kind.List).copy(
            id = id + UNIT,
            label = if (label.isEmpty()) word(Word.Unit) else word(Word.LabelAndPart, label, word(Word.PartUnit)),
            changed = false, // It is only how the value is shown
            now = "",
            items = units.mapIndexed { i, one -> Item(one.id, one.label, i == which) },
            total = units.size,
            focused = which,
        ).asChoice()
        return listOf(number, list)
    }

    override fun perform(id: String, operation: Operation): Outcome {
        if (id == this.id) {
            when (operation) {
                is Operation.Nudge -> if (!nudge(operation.steps)) return Outcome.NoEffect
                is Operation.Set -> {
                    if (operation.option.isNotEmpty() || !operation.value.isFinite()) return Outcome.BadArguments
                    put(Units.stepped(Units.stepped(operation.value, step, 0), step / 1000, 0))
                }
                else -> return Outcome.Unsupported
            }
            return Outcome.Done
        }
        val to = when (operation) {
            is Operation.Move -> which.plus(operation.by, units.lastIndex)
            is Operation.Focus -> operation.index
            is Operation.Select -> {
                val index = if (operation.option.isEmpty()) which else units.indexOfFirst { it.id == operation.option }
                if (index < 0) return Outcome.UnknownOption
                index
            }
            else -> return Outcome.Unsupported
        }
        if (to !in units.indices) return Outcome.BadArguments
        show(to)
        return Outcome.Done
    }

    private val words: String get() = if (isKnown) numberText(shown, step) else UNKNOWN

    override fun voice(): Voice = Voice(
        label,
        range = describe().first(),
        state = if (isKnown) numberText(shown, step, inUse.label) else word(Word.NotKnown),
        enabled = enabled,
        put = { put(Units.stepped(it, step, 0)) },
    )

    override fun voices(): List<Voice> = if (units.size < 2) emptyList() else listOf(
        Voice(
            word(Word.Unit),
            Part.Button,
            state = inUse.label,
            enabled = enabled,
            press = { show((which + 1) % units.size) },
            box = { middle().second },
        ),
    )

    // --- How it looks

    private val head: Float get() = if (label.isEmpty()) 0f else theme.pickHead

    private val unitWide: Float
        get() = (units.maxOfOrNull { theme.body.width(it.label) } ?: 0f).let { if (it > 0) it + if (theme.tiny) 4f else theme.px(24) else 0f }

    override fun measure(width: Float?): Extent {
        val t = theme
        val natural = min(2 * t.control(Size.Medium) + unitWide + if (t.tiny) 30f else t.px(110), t.metrics.column.value)
        return Extent(width ?: natural, head + t.control(Size.Medium))
    }

    override fun stopBox(stop: Int): Box = Box(0f, head, wide, tall - head)

    override fun stopRadius(stop: Int): Float = min(theme.controlRadius(tall - head), theme.px(32))

    // The number and its unit, which stand in the middle together
    private fun middle(): Pair<Box, Box> {
        val box = stopBox(0)
        val unit = unitWide
        val number = min(theme.title.width(words) + 1, box.w - 2 * box.h - unit)
        val from = box.x + (box.w - number - unit) / 2
        val gap = if (theme.tiny) 2f else theme.px(6)
        val high = if (theme.tiny) box.h - 2 else theme.px(38)
        return Box(from, box.y, number, box.h) to Box(from + number + gap, box.cy - high / 2, max(0f, unit - gap), high)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val box = stopBox(0)
        if (head > 0) pen.text(t.body, label, Box(if (t.tiny) 0f else t.px(4), 0f, wide, head), Align.Left, t.on(behind).text)
        val look = controlLook(t, if (t.skin.oneBit) Variant.Outline else Variant.Soft, Tone.Neutral, Now(), behind).copy(deep = false)
        pen.box(box, stopRadius(0), look)
        val ground = if (look.filled) look.fill else behind
        val on = t.on(ground)
        for (more in listOf(false, true)) {
            val can = isKnown && if (more) at < options.max else at > options.min
            val x = if (more) box.right - box.h / 2 else box.x + box.h / 2
            pen.icon(if (more) Icons.plus else Icons.minus, x, box.cy, t.icon(Size.Small), if (can) on.marks.primary else on.noFurther, 1.4f)
        }
        val (number, place) = middle()
        pen.text(t.title, words, number, Align.Center, if (held && !onUnit) on.words.primary else look.ink)
        if (place.w <= 0) return
        var ink = on.muted
        if (held && onUnit) {
            val lit = controlLook(t, Variant.Solid, Tone.Primary, Now(), ground).copy(deep = false, shines = false)
            pen.box(place, t.controlRadius(place.h), lit)
            ink = lit.ink
        } else if (units.size > 1 && !t.tiny) { // It can be changed
            pen.frame(place, t.controlRadius(place.h), on.outlineFaintest, max(1f, t.px(2)))
        }
        pen.text(t.body, inUse.label, place, Align.Center, ink)
    }

    override fun tapped(x: Float, y: Float) {
        if (!usable) return
        val box = stopBox(0)
        if (!box.contains(x, y)) return stage?.tappedBeside() ?: Unit
        reach(0) {
            val unit = middle().second
            when {
                x < box.x + box.h -> nudge(-1)
                x >= box.right - box.h -> nudge(1)
                units.size > 1 && x >= unit.x && x < unit.right -> show((which + 1) % units.size)
            }
        }
    }

    private companion object {
        const val UNIT = "-unit"
        val PLAIN = StepperUnit()
    }
}

// --- PIN pad ----------------------------------------------------------------------------------------------------------

/**
 * What an app can do with an [ArxPinPad] after it was made. Nothing gives away what is entered, nor how much of it: neither the documents of
 * others, nor the saved state, nor a screen reader. It counts wrong tries and no time: only the app unlocks it.
 */
@Stable
public class ArxPinPadState : PadState<ArxPinPadOptions>(ArxPinPadOptions()) {
    private var wrongOnes by mutableIntStateOf(0)
    private val tries: Int get() = max(0, options.tries)

    /** Whether there are no tries left. */
    public val isLocked: Boolean get() = tries in 1..wrongOnes

    /** How many tries there are, or -1 for any number. */
    public val triesLeft: Int get() = if (tries > 0) max(0, tries - wrongOnes) else -1

    /** Says that the code was wrong: it starts over, and one try is gone. */
    override fun wrong() {
        if (isLocked) return
        if (tries > 0) wrongOnes++
        super.wrong()
        changed()
        if (isLocked) options.onLocked?.takeUnless { isGone }?.invoke()
    }

    /** Says that the code was right. All tries are there again. */
    public fun right() {
        wrongOnes = 0
        clear()
        changed()
    }

    /** The same, for when it is locked. */
    public fun unlock(): Unit = right()

    override val name: String get() = "pin_pad"
    override val wantedId: String get() = idOr(options.id, options.label, "pin")
    override val digits: Int get() = options.digits.coerceIn(1, 12)
    override val ownName: String get() = label.ifEmpty { word(Word.Pin) }

    override fun labelOf(options: ArxPinPadOptions): String = options.label

    override fun told(all: String) {
        options.onDone?.takeUnless { isGone }?.invoke(all)
    }

    // Only how many tries were wrong
    override fun save(): Any? = wrongOnes

    override fun restore(saved: Any) {
        wrongOnes = saved as? Int ?: return
    }

    override val says: String
        get() = if (isLocked) because("locked").words else if (wrongOnes > 0 && tries > 0) word(Word.TriesLeft, "$triesLeft") else ""

    override fun activate(stop: Int) {
        if (!isLocked) super.activate(stop)
    }

    // Going from key to key would say how much is entered
    override val tellsStop: Boolean get() = false

    override fun describe(): List<Affordance> = listOf(
        about(Kind.Action).let { if (isLocked && it.enabled) it.copy(enabled = false, whyDisabled = because("locked").words) else it },
    )

    // Others can lead somebody to it, and that is all
    override fun perform(id: String, operation: Operation): Outcome = pressed(operation) { stage?.turnTo(this) }

    override fun voice(): Voice = Voice(called, state = says.ifEmpty { null }, live = wrongOnes > 0, enabled = enabled && !isLocked)
}
