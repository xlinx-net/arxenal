package net.arxenal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.unit.Dp
import kotlin.math.max
import kotlin.math.min

// --- Badge ------------------------------------------------------------------------------------------------------------

/** What an [ArxBadge] is made from. */
@Immutable
public data class ArxBadgeOptions(
    /** Its words. Without them it is a dot. */
    val text: String = "",
    /** Its colour. */
    val tone: Tone = Tone.Primary,
    /** How strongly it is drawn. */
    val variant: Variant = Variant.Solid,
)

internal fun Theme.badgeSize(text: String): Extent {
    if (text.isEmpty()) return (if (tiny) 5f else px(16)).let { Extent(it, it) }
    val high = small.cap + if (tiny) 4f else px(16)
    return Extent(max(high, small.width(text) + if (tiny) 6f else px(20)), high)
}

// Without words it is a dot
internal fun Pen.badge(box: Box, badge: ArxBadgeOptions, behind: Color) {
    if (badge.text.isEmpty()) return disc(box.cx, box.cy, box.w / 2 - 1, theme.on(behind).marks[badge.tone])
    val look = controlLook(theme, badge.variant, badge.tone, Now(), behind).copy(deep = false, shines = false)
    box(box, theme.controlRadius(box.h), look)
    text(theme.small, badge.text, box, Align.Center, look.ink)
}

/** What an app can do with an [ArxBadge] after it was made. */
@Stable
public class ArxBadgeState : ComponentState<ArxBadgeOptions>(ArxBadgeOptions()) {
    private var words by mutableStateOf("")

    override val name: String get() = "badge"
    override val wantedId: String get() = "badge"

    override fun accept(last: ArxBadgeOptions?, now: ArxBadgeOptions) {
        if (last?.text != now.text) words = now.text
    }

    /** Changes the words. Empty makes it a dot. */
    public fun setText(text: String) {
        words = text
    }

    override fun voice(): Voice? = if (words.isEmpty()) null else Voice(words)

    override fun measure(width: Float?): Extent = theme.badgeSize(words)

    override fun paint(pen: Pen): Unit = pen.badge(bounds, options.copy(text = words), behind)
}

/** A word or two in a small pill, or a dot. [ArxBadgeOptions] says what each option does. */
@Composable
public fun ArxBadge(
    text: String,
    modifier: Modifier = Modifier,
    tone: Tone = Tone.Primary,
    variant: Variant = Variant.Solid,
    state: ArxBadgeState = remember { ArxBadgeState() },
) {
    Place(state, ArxBadgeOptions(text, tone, variant), modifier)
}

// --- Avatar -----------------------------------------------------------------------------------------------------------

/** What an [ArxAvatar] is made from. */
@Immutable
public data class ArxAvatarOptions(
    /** Its initials are drawn if there is no picture and no icon. */
    val name: String = "",
    /** Drawn if there is no picture. */
    val icon: Icon? = null,
    /** Drawn before anything else. */
    val picture: Painter? = null,
    /** How large it is. */
    val size: Size = Size.Medium,
    /** The colour of the icon or the initials, and of what is behind them. */
    val tone: Tone = Tone.Primary,
    /** Adds a dot, such as for someone who is home. */
    val dot: Boolean = false,
)

// For rows and empty states too
internal fun Pen.avatar(box: Box, name: String, icon: Icon?, picture: Painter?, tone: Tone, dot: Boolean, behind: Color) {
    val t = theme
    val circle = t.skin.controlRound >= 60
    val radius = if (circle) CIRCLE else t.controlRadius(box.h)
    if (picture != null) {
        picture(picture, box, radius)
    } else {
        val look = t.on(behind).avatars[tone.ordinal].drawn(t).copy(deep = false)
        val ink = look.ink
        box(box, radius, look)
        if (icon != null) {
            icon(icon, box.cx, box.cy, box.h * 0.55f, ink)
        } else {
            val face = if (box.h > t.px(76)) t.title else if (box.h > t.px(56)) t.text else t.small
            text(face, initials(name), box, Align.Center, ink)
        }
    }
    if (dot) {
        val size = max(2f, box.h / 9)
        val at = if (circle) box.h * 0.85f else box.h - size
        disc(box.x + at, box.y + at, size + max(1f, t.px(3)), behind)
        disc(box.x + at, box.y + at, size, t.on(behind).marks.success)
    }
}

/** What an app can do with an [ArxAvatar] after it was made. */
@Stable
public class ArxAvatarState : ComponentState<ArxAvatarOptions>(ArxAvatarOptions()) {
    private var painter by mutableStateOf<Painter?>(null)
    private var marked by mutableStateOf(false)

    override val name: String get() = "avatar"
    override val wantedId: String get() = "avatar"

    override fun labelOf(options: ArxAvatarOptions): String = options.name

    override fun accept(last: ArxAvatarOptions?, now: ArxAvatarOptions) {
        if (last?.picture != now.picture) painter = now.picture
        if (last?.dot != now.dot) marked = now.dot
    }

    /** Changes the picture, or takes it away. */
    public fun setPicture(picture: Painter?) {
        painter = picture
    }

    /** Shows or hides the dot. */
    public fun setDot(dot: Boolean) {
        marked = dot
    }

    override fun voice(): Voice? = if (label.isEmpty()) null else Voice(label, Part.Image)

    override fun measure(width: Float?): Extent = theme.control(options.size).let { Extent(it, it) }

    override fun paint(pen: Pen): Unit = pen.avatar(bounds, label, options.icon, painter, options.tone, marked, behind)
}

/** Someone or something as a picture, an icon or initials. [ArxAvatarOptions] says what each option does. */
@Composable
public fun ArxAvatar(
    name: String,
    modifier: Modifier = Modifier,
    icon: Icon? = null,
    picture: Painter? = null,
    size: Size = Size.Medium,
    tone: Tone = Tone.Primary,
    dot: Boolean = false,
    state: ArxAvatarState = remember { ArxAvatarState() },
) {
    Place(state, ArxAvatarOptions(name, icon, picture, size, tone, dot), modifier)
}

// --- Card -------------------------------------------------------------------------------------------------------------

/** What an [ArxCard] is made from. */
@Immutable
public data class ArxCardOptions(
    /** Drawn at the top. */
    val title: String = "",
    /** Drawn below the title. */
    val text: String = "",
    /** Drawn before the title. */
    val icon: Icon? = null,
    /** Its id for others. Made from the title if left out. */
    val id: String = "",
    /** Between what is in it. The gap of the skin if left out. */
    val gap: Dp = Dp.Unspecified,
    /** What is in it goes up to its edges, such as rows. */
    val flush: Boolean = false,
    /** Makes the whole card a button. */
    val onPress: (() -> Unit)? = null,
)

/** What an app can do with an [ArxCard] after it was made. */
@Stable
public class ArxCardState : ComponentState<ArxCardOptions>(ArxCardOptions()) {
    private var words by mutableStateOf("")
    private var lines = emptyList<String>()
    internal var filled by mutableStateOf(false)

    // For what puts something in a card of its own width
    internal var fixed: Width = Width.Fill

    override val name: String get() = "card"
    override val wantedId: String get() = idOr(options.id, options.title, "card")
    override val ownName: String get() = label.ifEmpty { if (options.id.isEmpty()) word(Word.Card) else "" }
    override val width: Width get() = fixed
    override val stops: Int get() = if (options.onPress != null) 1 else 0
    override val ground: Color get() = cardLook(theme, theme.colors.background.color).fill

    override fun labelOf(options: ArxCardOptions): String = options.title

    override fun accept(last: ArxCardOptions?, now: ArxCardOptions) {
        if (last?.text != now.text) words = now.text
    }

    @Composable
    override fun Present(
        options: ArxCardOptions,
        modifier: Modifier,
        reach: Reach,
        values: Values,
        content: (@Composable () -> Unit)?,
    ) {
        filled = content != null
        val inside: (@Composable () -> Unit)? = content?.let { { Stack(options.gap.orTheme(), content = it) } }
        super.Present(options, modifier, reach, values, inside)
    }

    /** Changes the text. */
    public fun setText(text: String) {
        words = text
    }

    private fun head(width: Float): Float {
        val t = theme
        val icon = if (options.icon != null) t.icon(Size.Medium) + t.wordsGap else 0f
        lines = t.small.wrap(words, width - 2 * t.metrics.pad - icon, MESSAGE_LINES)
        val title = if (options.title.isEmpty()) 0f else t.body.cap
        val below = if (lines.isEmpty()) 0f else (if (title > 0) t.wordsGap else 0f) + t.small.height(lines.size)
        return if (options.icon != null) max(title + below, t.icon(Size.Medium)) else title + below
    }

    override fun contentBox(width: Float): Box {
        val t = theme
        val pad = t.metrics.pad
        val head = head(width)
        val sides = if (options.flush) 0f else pad
        val top = when {
            head > 0 -> head + pad + if (options.flush) pad / 2 else t.wordsGap
            options.flush -> 0f
            else -> pad
        }
        return Box(sides, top, width - 2 * sides, 0f)
    }

    override fun measure(width: Float?): Extent {
        val t = theme
        val pad = t.metrics.pad
        val wide = width ?: t.metrics.column.value
        val head = head(wide)
        val high = if (filled) {
            contentBox(wide).y + contentTall + if (options.flush) 0f else pad
        } else {
            if (head > 0) head + 2 * pad else 0f
        }
        return Extent(wide, max(high, 2 * pad) + t.edge)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val plain = cardLook(t, t.colors.background.color)
        val look = if (options.onPress != null && pressed) {
            plain.copy(
                fill = t.on(t.colors.background.color).cardPressed,
                pushed = t.skin.surface == Surface.Chunky,
            )
        } else {
            plain
        }
        val box = pen.box(bounds, t.cardRadius, look)
        val pad = t.metrics.pad
        var left = box.x + pad
        var top = box.y + pad
        val size = t.icon(Size.Medium)
        options.icon?.let {
            val room = if (options.title.isEmpty() || lines.isEmpty()) box.h else t.body.cap + 2 * pad
            val cy = if (filled) top + max(size, t.body.cap) / 2 else box.y + room / 2
            pen.icon(it, left + size / 2, cy, size, t.on(look.fill).marks.primary)
            left += size + t.wordsGap
        }
        val room = box.right - pad - left
        if (options.title.isNotEmpty()) {
            val high = if (options.icon != null && lines.isEmpty()) max(size, t.body.cap) else t.body.cap
            pen.text(t.body, label, Box(left, top, room, high), Align.Left, look.ink)
            top += high + t.wordsGap
        }
        pen.lines(t.small, lines, Box(left, top, room, box.h), Align.Left, t.on(look.fill).muted)
    }

    override fun activate(stop: Int) {
        options.onPress?.takeUnless { isGone }?.invoke()
    }

    override fun describe(): List<Affordance> =
        if (options.onPress != null) listOf(about(Kind.Action)) else emptyList()

    override fun voice(): Voice? {
        val said = sentences(options.title, words)
        return super.voice()?.copy(label = said.ifEmpty { called }) ?: if (said.isEmpty()) null else Voice(said)
    }

    override fun perform(id: String, operation: Operation): Outcome = pressed(operation) { activate(0) }
}

/** A surface with a title, and whatever is put in it. [ArxCardOptions] says what each option does. */
@Composable
public fun ArxCard(
    modifier: Modifier = Modifier,
    title: String = "",
    text: String = "",
    icon: Icon? = null,
    id: String = "",
    gap: Dp = Dp.Unspecified,
    flush: Boolean = false,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    onPress: (() -> Unit)? = null,
    state: ArxCardState = remember { ArxCardState() },
    content: (@Composable () -> Unit)? = null,
) {
    state.Present(ArxCardOptions(title, text, icon, id, gap, flush, onPress), modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Said, content)
}

// --- Row --------------------------------------------------------------------------------------------------------------

/** What is at the end of an [ArxRow]. */
public enum class Trailing { None, Chevron, Switch, Check }

/** What an [ArxRow] is made from. */
@Immutable
public data class ArxRowOptions(
    /** What it is called, on the screen and to others. */
    val label: String = "",
    /** Below the label. */
    val detail: String = "",
    /** At the end. */
    val value: String = "",
    /** Its id for others. Made from the label if left out. */
    val id: String = "",
    /** Drawn before the label. */
    val icon: Icon? = null,
    /** A name whose initials are drawn before the label, in place of an icon. */
    val avatar: String = "",
    /** The colour of the icon or the initials. Danger also colours the label. */
    val tone: Tone = Tone.Neutral,
    /** What is at its end. */
    val trailing: Trailing = Trailing.None,
    /** For a switch and a check: whether it is on. */
    val on: Boolean = false,
    /** Called when it is pressed. Not with a switch or a check. */
    val onPress: (() -> Unit)? = null,
    /** For a switch and a check: called when a person switched it. */
    val onChange: ((Boolean) -> Unit)? = null,
    override val changed: Boolean = false,
    override val now: String = "",
) : ArxValueOptions

private val Theme.rowPad: Float get() = if (tiny) 2f else px(18)

/** What an app can do with an [ArxRow] after it was made. */
@Stable
public class ArxRowState(on: Boolean = false) : ComponentState<ArxRowOptions>(ArxRowOptions()), ArxValueState {
    private var lit by mutableStateOf(on)
    private var end by mutableStateOf("")
    private var below by mutableStateOf("")
    private var name0 = emptyList<String>()

    // The value, where it has no room beside the name and is below it, and then what is said below both
    private var value = emptyList<String>()
    private var lines = emptyList<String>()
    private val sway = Tween(this, 0f)

    /** Whether it is on. */
    public val on: Boolean get() = lit

    override val name: String get() = "row"
    override val wantedId: String get() = options.id
    override val width: Width get() = Width.Fill
    private val switches: Boolean get() = options.trailing == Trailing.Switch || options.trailing == Trailing.Check
    override val stops: Int get() = if (switches || options.onPress != null) 1 else 0

    override fun labelOf(options: ArxRowOptions): String = options.label

    override fun accept(last: ArxRowOptions?, now: ArxRowOptions) {
        if (last?.value != now.value) end = now.value
        if (last?.detail != now.detail) below = now.detail
    }

    override fun sayingOf(options: ArxRowOptions): Any? = options.on

    override fun assign(now: ArxRowOptions, first: Boolean): Unit = setOn(now.on)

    override fun begin(): Unit = sway.jump(if (on) 1f else 0f)

    override fun save(): Any? = on

    override fun restore(saved: Any) {
        lit = saved as? Boolean ?: return
    }

    /** Changes what is at the end. */
    public fun setValue(value: String) {
        end = value
    }

    /** Changes what is below the label. */
    public fun setDetail(detail: String) {
        below = detail
    }

    /** Switches it from code. Doesn't call back. */
    public fun setOn(on: Boolean) {
        if (on == lit) return
        lit = on
        sway.go(if (on) 1f else 0f, theme.quick)
        changed()
    }

    override fun activate(stop: Int) {
        if (switches) {
            setOn(!on)
            options.onChange?.takeUnless { isGone }?.invoke(on)
        } else {
            options.onPress?.takeUnless { isGone }?.invoke()
        }
    }

    private val nameHigh: Float get() = theme.body.height(max(1, name0.size))
    private val between: Float get() = if (theme.tiny) 3f else theme.px(12)
    private val beside: Float get() = if (end.isEmpty()) 0f else theme.small.width(end) + 1 + theme.wordsGap

    private fun words(): Float = nameHigh + listOf(value, lines).filter { it.isNotEmpty() }.fold(0f) { all, it -> all + between + theme.small.height(it.size) }

    override fun measure(width: Float?): Extent {
        val t = theme
        val wide = width ?: t.metrics.column.value
        var room = wide - 2 * t.rowPad
        if (options.icon != null || options.avatar.isNotEmpty()) {
            room -= (if (options.avatar.isEmpty()) t.icon(Size.Medium) else t.control(Size.Small)) + t.wordsGap
        }
        if (options.trailing != Trailing.None) {
            room -= (if (options.trailing == Trailing.Switch) t.switchSize.w else t.icon(Size.Small)) + t.wordsGap
        }
        // The value beside the name, or all of it below that where the two don't fit. So the name gives way, and nothing of a value is lost
        room = max(1f, room)
        val isBelow = end.isNotEmpty() && t.body.width(label) + beside > room
        value = if (isBelow) t.small.wrap(end, room, VALUE_LINES, true) else emptyList()
        if (!isBelow) room = max(1f, room - beside)
        name0 = t.body.wrap(label, room, NAME_LINES)
        lines = if (t.tiny) emptyList() else t.small.wrap(below, room, DETAIL_LINES)
        return Extent(wide, max(t.control(Size.Medium) + if (t.tiny) 0f else t.px(4), words() + 2 * t.px(18)))
    }

    override fun stopRadius(stop: Int): Float = min(theme.cardRadius, theme.controlRadius(tall))

    override fun paint(pen: Pen) {
        val t = theme
        val colors = t.colors
        val under = behind
        val pad = t.rowPad
        val gap = t.wordsGap
        if (stops > 0 && pressed) {
            pen.rect(bounds, stopRadius(0), t.on(under).rowPressed)
        }
        var left = pad
        var right = wide - pad
        val icon = options.icon
        if (options.avatar.isNotEmpty()) {
            val size = t.control(Size.Small)
            val box = Box(left, (tall - size) / 2, size, size)
            pen.avatar(box, options.avatar, null, null, options.tone, false, under)
            left += size + gap
        } else if (icon != null) {
            val size = t.icon(Size.Medium)
            pen.icon(icon, left + size / 2, tall / 2, size, t.on(under).marks[options.tone])
            left += size + gap
        }
        when (options.trailing) {
            Trailing.None -> Unit
            Trailing.Switch -> {
                val size = t.switchSize
                pen.switch(Box(right - size.w, (tall - size.h) / 2, size.w, size.h), sway.now, pressed)
                right -= size.w + gap
            }
            Trailing.Check, Trailing.Chevron -> {
                val size = t.icon(Size.Small)
                if (options.trailing == Trailing.Chevron) {
                    pen.icon(Icons.chevronRight, right - size / 2, tall / 2, size, t.on(under).marks.neutral)
                } else if (on) {
                    pen.icon(Icons.check, right - size / 2, tall / 2, size, t.on(under).marks.primary, 1.4f)
                }
                right -= size + gap / 2
            }
        }
        val ink = if (options.tone == Tone.Danger) t.on(under).words.danger else colors.background.on
        val quiet = t.on(under).muted
        var top = (tall - words()) / 2
        var until = right
        if (end.isNotEmpty() && value.isEmpty()) {
            val room = t.small.width(end) + 1
            pen.text(t.small, end, Box(right - room, 0f, room, tall), Align.Right, quiet)
            until -= room + gap
        }
        pen.lines(t.body, name0, Box(left, top, until - left, tall), Align.Left, ink)
        top += nameHigh
        for (some in listOf(value, lines)) {
            if (some.isEmpty()) continue
            pen.lines(t.small, some, Box(left, top + between, until - left, tall), Align.Left, quiet)
            top += between + t.small.height(some.size)
        }
        // The line to the row below, unless the focus is there
        if (next is ArxRowState && !t.tiny && focusedStop < 0) {
            pen.rect(Box(left, tall - 1, wide - pad - left, 1f), 0f, t.on(under).dividingLine)
        }
    }

    override fun describe(): List<Affordance> = when {
        switches -> listOf(about(Kind.Toggle).copy(on = on))
        options.onPress != null -> listOf(about(Kind.Action))
        else -> emptyList()
    }

    override fun voice(): Voice {
        val all = joined(label, below, end)
        val one = super.voice() ?: return Voice(all)
        val part = if (options.trailing == Trailing.Check) Part.Checkbox else one.part
        return one.copy(label = all, part = part)
    }

    override fun perform(id: String, operation: Operation): Outcome =
        if (switches) switched(operation, on) { activate(0) } else pressed(operation) { activate(0) }
}

/**
 * One line of a list: something before, a label with a detail, something after. [ArxRowOptions] says what each option
 * does. What is given as [on], for a switch or a check at its end, is so: if the app doesn't take over a change that
 * it is told, that is undone.
 */
@Composable
public fun ArxRow(
    label: String,
    on: Boolean,
    modifier: Modifier = Modifier,
    detail: String = "",
    value: String = "",
    id: String = "",
    icon: Icon? = null,
    avatar: String = "",
    tone: Tone = Tone.Neutral,
    trailing: Trailing = Trailing.None,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    state: ArxRowState = remember { ArxRowState() },
    onPress: (() -> Unit)? = null,
    onChange: ((Boolean) -> Unit)? = null,
) {
    val options = ArxRowOptions(label, detail, value, id, icon, avatar, tone, trailing, on, onPress, onChange, changed, now)
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/**
 * The same with a value of its own. The [state] has it, knows where it starts, and keeps it when the activity is made
 * again.
 */
@Composable
public fun ArxRow(
    label: String,
    modifier: Modifier = Modifier,
    detail: String = "",
    value: String = "",
    id: String = "",
    icon: Icon? = null,
    avatar: String = "",
    tone: Tone = Tone.Neutral,
    trailing: Trailing = Trailing.None,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    changed: Boolean = false,
    now: String = "",
    state: ArxRowState = rememberArxRowState(),
    onPress: (() -> Unit)? = null,
    onChange: ((Boolean) -> Unit)? = null,
) {
    val options = ArxRowOptions(
        label = label,
        detail = detail,
        value = value,
        id = id,
        icon = icon,
        avatar = avatar,
        tone = tone,
        trailing = trailing,
        onPress = onPress,
        onChange = onChange,
        changed = changed,
        now = now,
    )
    Place(state, options, modifier, Reach(enabled, hidden, whyDisabled, learning), Values.Own)
}

/** The state of an [ArxRow] that has a value of its own. It is kept when the activity is made again. */
@Composable
public fun rememberArxRowState(on: Boolean = false): ArxRowState =
    rememberState({ ArxRowState() }) { ArxRowState(on) }

// --- Section and divider ----------------------------------------------------------------------------------------------

/** What an [ArxSection] is made from. */
@Immutable
public data class ArxSectionOptions(
    /** The heading. */
    val label: String,
    /** Drawn at the other end. */
    val value: String = "",
)

/** What an app can do with an [ArxSection] after it was made. */
@Stable
public class ArxSectionState : ComponentState<ArxSectionOptions>(ArxSectionOptions("")) {
    private var end by mutableStateOf("")

    override val name: String get() = "section"
    override val wantedId: String get() = "section"
    override val width: Width get() = Width.Fill

    override fun labelOf(options: ArxSectionOptions): String = options.label

    override fun accept(last: ArxSectionOptions?, now: ArxSectionOptions) {
        if (last?.value != now.value) end = now.value
    }

    /** Changes what is at the other end. */
    public fun setValue(value: String) {
        end = value
    }

    override fun voice(): Voice = Voice(joined(label, end), heading = true)

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, theme.small.cap + if (theme.tiny) 4f else theme.px(26))

    override fun paint(pen: Pen) {
        val t = theme
        val ink = t.on(behind).muted
        val pad = t.rowPad
        val top = tall - t.small.cap - if (t.tiny) 1f else t.px(6)
        val room = t.small.width(end)
        val words = wide - 2 * pad - room - if (room > 0) t.wordsGap else 0f
        pen.text(t.small, t.caps(label), Box(pad, top, words, t.small.cap), Align.Left, ink)
        pen.text(t.small, end, Box(wide - pad - room, top, room, t.small.cap), Align.Left, ink)
    }
}

/** A small heading over a group, such as rows. [ArxSectionOptions] says what each option does. */
@Composable
public fun ArxSection(
    label: String,
    modifier: Modifier = Modifier,
    value: String = "",
    state: ArxSectionState = remember { ArxSectionState() },
) {
    Place(state, ArxSectionOptions(label, value), modifier)
}

/** What an [ArxDivider] is made from. */
@Immutable
public data class ArxDividerOptions(
    /** Drawn in the middle of the line. */
    val label: String = "",
)

/** What an app can do with an [ArxDivider] after it was made. */
@Stable
public class ArxDividerState : ComponentState<ArxDividerOptions>(ArxDividerOptions()) {
    override val name: String get() = "divider"
    override val wantedId: String get() = "divider"
    override val width: Width get() = Width.Fill

    override fun labelOf(options: ArxDividerOptions): String = options.label

    override fun voice(): Voice? = if (label.isEmpty()) null else Voice(label)

    override fun measure(width: Float?): Extent {
        val t = theme
        val high = if (t.tiny) 5f else if (label.isEmpty()) t.px(10) else t.small.cap + t.px(12)
        return Extent(width ?: t.metrics.column.value, high)
    }

    override fun paint(pen: Pen) {
        val t = theme
        val color = t.colors.outline
        val high = if (t.skin.surface == Surface.Hairline) 1f else max(1f, t.px(2))
        val y = (tall - high) / 2
        if (label.isEmpty() || t.tiny) return pen.rect(Box(0f, y, wide, high), 0f, color)
        val words = t.small.width(t.caps(label)) + 2 * t.wordsGap
        val half = max(0f, (wide - words) / 2)
        pen.rect(Box(0f, y, half, high), 0f, color)
        pen.rect(Box(wide - half, y, half, high), 0f, color)
        pen.text(t.small, t.caps(label), Box(half, 0f, wide - 2 * half, tall), Align.Center, t.on(behind).muted)
    }
}

/** A line between things, with or without a word in it. */
@Composable
public fun ArxDivider(
    modifier: Modifier = Modifier,
    label: String = "",
    state: ArxDividerState = remember { ArxDividerState() },
) {
    Place(state, ArxDividerOptions(label), modifier)
}

// --- Text -------------------------------------------------------------------------------------------------------------

/** What an [ArxText] is made from. */
@Immutable
public data class ArxTextOptions(
    /** The words. */
    val text: String = "",
    /** In the colour for what matters less. */
    val muted: Boolean = false,
    /** In the size of titles. */
    val title: Boolean = false,
    /** Where its lines are. */
    val align: Align = Align.Center,
    /** The last line is cut if there would be more. 0 is all of them. */
    val maxLines: Int = 0,
    /** How wide it is. */
    val width: Width = Width.Fill,
)

/** What an app can do with an [ArxText] after it was made. */
@Stable
public class ArxTextState : ComponentState<ArxTextOptions>(ArxTextOptions()) {
    private var words by mutableStateOf("")
    private var most by mutableIntStateOf(0)
    private var broken = emptyList<String>()

    override val name: String get() = "text"
    override val wantedId: String get() = "text"
    override val width: Width get() = options.width

    override fun accept(last: ArxTextOptions?, now: ArxTextOptions) {
        if (last?.text != now.text) words = now.text
        if (last?.maxLines != now.maxLines) most = now.maxLines
    }

    /** How many lines it has now. */
    public val lines: Int get() = broken.size

    /** Changes the words. */
    public fun setText(text: String) {
        words = text
    }

    /** Changes how many lines it may have. */
    public fun setMaxLines(lines: Int) {
        most = lines
    }

    override fun voice(): Voice = Voice(words, heading = options.title)

    private val face: Face get() = if (options.title) theme.title else theme.text

    override fun measure(width: Float?): Extent {
        val wide = width ?: min(face.width(words) + 1, theme.metrics.column.value)
        broken = face.wrap(words, wide, if (most > 0) most else Int.MAX_VALUE)
        return Extent(wide, face.height(broken.size) + face.cap * 0.75f + 1)
    }

    override fun paint(pen: Pen) {
        val ink = if (options.muted) theme.on(behind).muted else theme.colors.background.on
        pen.lines(face, broken, Box(0f, face.cap / 4, wide, tall), options.align, ink)
    }
}

/** Words, broken into lines. [ArxTextOptions] says what each option does. */
@Composable
public fun ArxText(
    text: String,
    modifier: Modifier = Modifier,
    muted: Boolean = false,
    title: Boolean = false,
    align: Align = Align.Center,
    maxLines: Int = 0,
    width: Width = Width.Fill,
    state: ArxTextState = remember { ArxTextState() },
) {
    Place(state, ArxTextOptions(text, muted, title, align, maxLines, width), modifier)
}

// --- Alert ------------------------------------------------------------------------------------------------------------

/** What an [ArxAlert] is made from. */
@Immutable
public data class ArxAlertOptions(
    /** The first line. */
    val title: String = "",
    /** What there is to know. */
    val text: String = "",
    /** Its id for others. `close-` and the title if left out. */
    val id: String = "",
    /** What kind of news it is, as a colour. */
    val tone: Tone = Tone.Primary,
    /** Left out, it is one that fits the tone. */
    val icon: Icon? = null,
    /** Adds a cross that hides it. */
    val canClose: Boolean = false,
    /** Called when a person closed it. */
    val onClose: (() -> Unit)? = null,
)

internal val Tone.icon: Icon
    get() = when (this) {
        Tone.Success -> Icons.check
        Tone.Warning, Tone.Danger -> Icons.warning
        Tone.Primary, Tone.Neutral -> Icons.info
    }

/** What an app can do with an [ArxAlert] after it was made. */
@Stable
public class ArxAlertState : ComponentState<ArxAlertOptions>(ArxAlertOptions()) {
    private var lines = emptyList<String>()
    private var title by mutableStateOf("")
    private var text by mutableStateOf("")
    private var shut by mutableStateOf(false)

    /** A person closed it. It shows again when it says something else, or when this is set to false. */
    public var closed: Boolean
        get() = shut
        set(value) {
            if (value == shut) return
            shut = value
            changed()
        }

    /** Says something else, and shows again if a person closed it. */
    public fun set(title: String, text: String) {
        if (title == this.title && text == this.text) return
        this.title = title
        this.text = text
        label = title
        shut = false
        changed()
    }

    override fun accept(last: ArxAlertOptions?, now: ArxAlertOptions) {
        if (last?.title != now.title || last.text != now.text) set(now.title, now.text)
    }

    override val away: Boolean get() = hidden || shut
    override val name: String get() = "alert"
    override val wantedId: String
        get() = options.id.ifEmpty { ("close-" + idOf(options.title)).trimEnd('-') }
    override val width: Width get() = Width.Fill
    override val stops: Int get() = if (options.canClose) 1 else 0

    override fun labelOf(options: ArxAlertOptions): String = options.title

    // Its cross
    override val ownName: String get() = if (title.isEmpty()) word(Word.Close) else word(Word.CloseIt, title)

    private val pad: Float get() = theme.metrics.pad * 0.8f

    // What a person closed. If it says something else by the time it is made again, that wasn't.
    override fun save(): Any? = if (shut) arrayListOf(title, text) else null

    override fun restore(saved: Any) {
        val (title, text) = (saved as? List<*>)?.filterIsInstance<String>()?.takeIf { it.size == 2 } ?: return
        this.title = title
        this.text = text
        shut = true
    }

    private fun words(): Float {
        val gap = if (lines.isEmpty()) 0f else theme.px(14)
        return (if (title.isEmpty()) 0f else theme.body.cap + gap) + theme.small.height(lines.size)
    }

    private val cross: Float get() = if (options.canClose) theme.control(Size.Small) - pad / 2 else 0f

    override fun measure(width: Float?): Extent {
        val t = theme
        val wide = width ?: t.metrics.column.value
        val icon = t.icon(Size.Medium) + t.wordsGap
        lines = t.small.wrap(text, wide - 2 * pad - icon - cross, MESSAGE_LINES)
        val high = max(words(), t.icon(Size.Medium)) + 2 * pad
        return Extent(wide, if (options.canClose) max(high, t.control(Size.Small)) else high)
    }

    override fun stopBox(stop: Int): Box = theme.control(Size.Small).let { Box(wide - it, 0f, it, it) }

    override fun paint(pen: Pen) {
        val t = theme
        val on = t.on(behind).alerts[options.tone.ordinal]
        val look = on.box.drawn(t).copy(deep = false)
        pen.box(bounds, min(t.cardRadius, tall / 2), look)
        val size = t.icon(Size.Medium)
        val left = pad + size + t.wordsGap
        var top = (tall - words()) / 2
        val first = if (title.isEmpty()) t.small else t.body
        val cy = if (lines.isEmpty()) tall / 2 else top + first.cap / 2
        pen.icon(options.icon ?: options.tone.icon, pad + size / 2, cy, size, look.ink, 1.2f)
        val room = wide - left - pad - cross
        if (title.isNotEmpty()) {
            val box = Box(left, top, room, t.body.cap)
            pen.text(t.body, title, box, Align.Left, on.title)
            top += t.body.cap + t.px(14)
        }
        pen.lines(t.small, lines, Box(left, top, room, tall), Align.Left, on.text)
        if (options.canClose) {
            val box = stopBox(0)
            pen.icon(Icons.cross, box.cx, box.cy, t.icon(Size.Small) * 0.8f, on.close)
        }
    }

    override fun activate(stop: Int) {
        options.onClose?.takeUnless { isGone }?.invoke()
        closed = true
    }

    override fun describe(): List<Affordance> = if (options.canClose) listOf(about(Kind.Action)) else emptyList()

    override fun voice(): Voice =
        Voice(sentences(title, text), live = true)

    override fun voices(): List<Voice> = describe().map { one -> voiceOf(one) { stopBox(0) } }

    override fun perform(id: String, operation: Operation): Outcome = pressed(operation) { activate(0) }
}

/** Something to know, in between other things. [ArxAlertOptions] says what each option does. */
@Composable
public fun ArxAlert(
    title: String,
    modifier: Modifier = Modifier,
    text: String = "",
    id: String = "",
    tone: Tone = Tone.Primary,
    icon: Icon? = null,
    canClose: Boolean = false,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxAlertState = rememberArxAlertState(),
    onClose: (() -> Unit)? = null,
) {
    Place(state, ArxAlertOptions(title, text, id, tone, icon, canClose, onClose), modifier, Reach(enabled, hidden, whyDisabled, learning))
}

/** The state of an [ArxAlert]: whether a person closed it. It is kept when the activity is made again. */
@Composable
public fun rememberArxAlertState(): ArxAlertState =
    rememberState({ ArxAlertState() }) { ArxAlertState() }

// --- Empty ------------------------------------------------------------------------------------------------------------

/** What an [ArxEmpty] is made from. */
@Immutable
public data class ArxEmptyOptions(
    /** Drawn above the title. */
    val icon: Icon? = null,
    /** What is missing. */
    val title: String = "",
    /** What to do about it. */
    val text: String = "",
    /** A button below, such as "Add one". Left out: none. */
    val action: String = "",
    /** Called when it was pressed. */
    val onAction: (() -> Unit)? = null,
)

/** Holds an [ArxEmpty]. There is nothing to do with it but to hide it. */
@Stable
public class ArxEmptyState : ComponentState<ArxEmptyOptions>(ArxEmptyOptions()), ArxReads {
    private var lines = emptyList<String>()

    override val name: String get() = "empty"
    override val wantedId: String get() = if (options.action.isEmpty()) "empty" else ""
    override val stops: Int get() = if (options.action.isEmpty()) 0 else 1

    override fun labelOf(options: ArxEmptyOptions): String = options.action

    // It has a button now, and that has the id of its words. Until then others had none
    override fun accept(last: ArxEmptyOptions?, now: ArxEmptyOptions) {
        if (last?.action?.isEmpty() == true && now.action.isNotEmpty()) stage?.nameAnew(this)
    }

    override val width: Width get() = Width.Fill
    private val gap: Float get() = if (theme.tiny) 4f else theme.px(22)

    override val reads: String get() = sentences(options.title, options.text)

    override fun voice(): Voice = Voice(reads)

    override fun voices(): List<Voice> = describe().map { one -> voiceOf(one) { stopBox(0) } }

    override fun describe(): List<Affordance> = if (stops > 0) listOf(about(Kind.Action)) else emptyList()

    override fun perform(id: String, operation: Operation): Outcome = pressed(operation) { activate(0) }

    override fun activate(stop: Int) {
        options.onAction?.takeUnless { isGone }?.invoke()
    }

    private val high: Float get() = theme.control(Size.Medium) + theme.edge

    override fun stopBox(stop: Int): Box {
        val room = min(wide, theme.body.width(options.action) + theme.control(Size.Medium) * if (theme.tiny) 0.5f else 1.1f)
        return Box((wide - room) / 2, tall - high, room, high)
    }

    override fun stopRadius(stop: Int): Float = theme.controlRadius(high - theme.edge)

    override val isTouched: Boolean get() = true

    override fun takesTouch(x: Float, y: Float): Boolean = stops > 0 && stopBox(0).contains(x, y)

    override fun measure(width: Float?): Extent {
        val t = theme
        val wide = width ?: t.metrics.column.value
        lines = t.small.wrap(options.text, wide * 0.9f, 4)
        val icon = if (options.icon != null) t.control(Size.Large) + gap else 0f
        val below = if (lines.isEmpty()) 0f else gap + t.small.height(lines.size)
        return Extent(wide, icon + t.title.cap + below + gap / 2 + if (stops > 0) gap + high else 0f)
    }

    override fun paint(pen: Pen) {
        val t = theme
        var top = 0f
        options.icon?.let {
            val size = t.control(Size.Large)
            pen.avatar(Box((wide - size) / 2, 0f, size, size), "", it, null, Tone.Neutral, false, behind)
            top += size + gap
        }
        pen.text(t.title, options.title, Box(0f, top, wide, t.title.cap), Align.Center, t.colors.background.on)
        top += t.title.cap + gap
        pen.lines(t.small, lines, Box(0f, top, wide, tall), Align.Center, t.on(behind).muted)
        if (stops == 0) return
        val look = controlLook(t, Variant.Solid, Tone.Primary, standing, behind)
        pen.text(t.body, options.action, pen.box(stopBox(0), stopRadius(0), look), Align.Center, look.ink)
    }
}

/** What to show where there is nothing yet. [ArxEmptyOptions] says what each option does. */
@Composable
public fun ArxEmpty(
    title: String,
    modifier: Modifier = Modifier,
    text: String = "",
    icon: Icon? = null,
    action: String = "",
    state: ArxEmptyState = remember { ArxEmptyState() },
    onAction: (() -> Unit)? = null,
) {
    Place(state, ArxEmptyOptions(icon, title, text, action, onAction), modifier)
}

// --- Timeline ---------------------------------------------------------------------------------------------------------

/** Something that happened, or is still to come, in an [ArxTimeline]. */
@Immutable
public data class Moment(
    /** What it was. */
    val title: String = "",
    /** Below the title. */
    val detail: String = "",
    /** When, at the end of the line. */
    val time: String = "",
    /** The colour of its dot. */
    val tone: Tone = Tone.Primary,
    /** False if it is still to come. */
    val done: Boolean = true,
)

/** What an [ArxTimeline] is made from. */
@Immutable
public data class ArxTimelineOptions(
    /** What happened and what is to come, in order. */
    val moments: List<Moment>,
)

/** What an app can do with an [ArxTimeline] after it was made. */
@Stable
public class ArxTimelineState : ComponentState<ArxTimelineOptions>(ArxTimelineOptions(emptyList())) {
    private var moments by mutableStateOf(emptyList<Moment>())

    override val name: String get() = "timeline"
    override val wantedId: String get() = "timeline"
    override val width: Width get() = Width.Fill

    override fun accept(last: ArxTimelineOptions?, now: ArxTimelineOptions) {
        if (last?.moments != now.moments) moments = now.moments
    }

    /** Changes all of it. */
    public fun set(moments: List<Moment>) {
        this.moments = moments.toList()
    }

    private fun high(one: Moment): Float {
        val t = theme
        val detail = if (one.detail.isEmpty() || t.tiny) 0f else t.px(12) + t.small.cap
        return t.body.cap + detail + if (t.tiny) 5f else t.px(32)
    }

    override fun voices(): List<Voice> = moments.mapIndexed { i, one ->
        val words = joined(one.title, one.detail, one.time)
        Voice(words, box = { Box(0f, moments.take(i).sumOf { high(it).toDouble() }.toFloat(), wide, high(one)) })
    }

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, moments.sumOf { high(it).toDouble() }.toFloat())

    override fun paint(pen: Pen) {
        val t = theme
        val colors = t.colors
        val under = behind
        val dot = if (t.tiny) 2f else t.px(8)
        val x = dot + t.rowPad / 2
        val left = x + dot + t.wordsGap
        val right = wide - t.rowPad
        val stroke = max(1f, t.stroke)
        val quiet = t.on(under).muted
        var top = if (t.tiny) 0f else t.px(6)
        moments.forEachIndexed { i, one ->
            val high = high(one)
            val cy = top + t.body.cap / 2
            if (i < moments.lastIndex) {
                val line = Box(x - stroke / 2, cy + dot + t.px(4), stroke, high - 2 * dot - 2 * t.px(4))
                pen.rect(line, 0f, t.on(under).outlineFaintest)
            }
            if (one.done) {
                pen.disc(x, cy, dot, t.on(under).marks[one.tone])
            } else {
                pen.circle(x, cy, dot, stroke, t.on(under).marks.neutral)
            }
            val time = t.small.width(one.time)
            pen.text(t.small, one.time, Box(right - time, top, time, t.body.cap), Align.Right, quiet)
            val room = right - left - time - if (time > 0) t.wordsGap else 0f
            pen.text(t.body, one.title, Box(left, top, room, t.body.cap), Align.Left, if (one.done) colors.background.on else quiet)
            if (!t.tiny) {
                val below = Box(left, top + t.body.cap + t.px(12), right - left, t.small.cap)
                pen.text(t.small, one.detail, below, Align.Left, quiet)
            }
            top += high
        }
    }
}

/** What happened, and what is still to come. */
@Composable
public fun ArxTimeline(
    moments: List<Moment>,
    modifier: Modifier = Modifier,
    state: ArxTimelineState = remember { ArxTimelineState() },
) {
    Place(state, ArxTimelineOptions(moments), modifier)
}

// --- Steps ------------------------------------------------------------------------------------------------------------

/** What an [ArxSteps] is made from. */
@Immutable
public data class ArxStepsOptions(
    /** Their names, in order. */
    val steps: List<String>,
    /** The index of the step one is at. The number of steps when all are done. */
    val now: Int = 0,
)

/** What an app can do with an [ArxSteps] after it was made. */
@Stable
public class ArxStepsState : ComponentState<ArxStepsOptions>(ArxStepsOptions(emptyList())) {
    private var at by mutableIntStateOf(0)

    /** The index of the step one is at. */
    public val now: Int get() = at

    override val name: String get() = "steps"
    override val wantedId: String get() = "steps"
    override val width: Width get() = Width.Fill

    override fun accept(last: ArxStepsOptions?, now: ArxStepsOptions) {
        if (last?.now != now.now) set(now.now)
    }

    /** Goes to another step. */
    public fun set(now: Int) {
        at = now.coerceIn(0, options.steps.size)
    }

    override fun voice(): Voice {
        val here = min(at + 1, options.steps.size)
        return Voice(options.steps.getOrElse(at) { options.steps.lastOrNull().orEmpty() }, state = "$here / ${options.steps.size}")
    }

    private val size: Float get() = if (theme.tiny) 11f else theme.px(40)

    override fun measure(width: Float?): Extent {
        val t = theme
        return Extent(width ?: t.metrics.column.value, size + (if (t.tiny) 3f else t.px(18)) + t.small.cap + 4)
    }

    override fun paint(pen: Pen) {
        val names = options.steps
        if (names.isEmpty()) return
        val t = theme
        val colors = t.colors
        val size = size
        val each = wide / names.size
        val gap = if (t.tiny) 2f else t.px(8)
        val under = behind
        val quiet = t.on(under).muted
        // Every name only if all of them fit. Otherwise only that of the step one is at.
        val all = !t.tiny && names.all { t.small.width(it) <= each - 4 }
        names.forEachIndexed { i, name ->
            val cx = each * i + each / 2
            val box = Box(cx - size / 2, 0f, size, size)
            val done = i < at
            val here = i == at
            if (i < names.lastIndex) {
                val color = if (done) t.on(under).marks.primary else t.on(under).outlineFaintest
                pen.rect(Box(box.right + gap, size / 2 - t.line / 2, each - size - 2 * gap, t.line), 0f, color)
            }
            val radius = t.controlRadius(size)
            if (done || here) {
                pen.rect(box, radius, colors.primary.color)
            } else {
                pen.frame(box, radius, t.on(under).outline, t.line)
            }
            val ink = if (done || here) colors.primary.on else quiet
            if (done) {
                pen.icon(Icons.check, box.cx, box.cy, size * 0.6f, ink, 1.4f)
            } else {
                pen.text(t.small, "${i + 1}", box, Align.Center, ink)
            }
            if (here || all) {
                val words = min(wide, t.small.width(name) + 2)
                val left = (cx - words / 2).coerceIn(0f, wide - words)
                val low = Box(left, tall - t.small.cap - 4, words, t.small.cap)
                pen.text(t.small, name, low, Align.Center, if (here) colors.background.on else quiet)
            }
        }
    }
}

/** Where someone is in a few steps. [ArxStepsOptions] says what each option does. */
@Composable
public fun ArxSteps(
    steps: List<String>,
    now: Int,
    modifier: Modifier = Modifier,
    state: ArxStepsState = remember { ArxStepsState() },
) {
    Place(state, ArxStepsOptions(steps, now), modifier)
}

// --- Breadcrumb -------------------------------------------------------------------------------------------------------

/** What an [ArxBreadcrumb] is made from. */
@Immutable
public data class ArxBreadcrumbOptions(
    /** What it is called to others. It isn't drawn. */
    val label: String,
    /** From the start to here. What doesn't fit is left out from the start. */
    val path: List<Choice>,
    /** Called when a person chose a part to go back to. */
    val onChange: ((Int) -> Unit)? = null,
)

/** What an app can do with an [ArxBreadcrumb] after it was made. */
@Stable
public class ArxBreadcrumbState : ChoosingState<ArxBreadcrumbOptions>(ArxBreadcrumbOptions("", emptyList()), -1) {
    private var boxes = emptyList<Box>()

    override val name: String get() = "breadcrumb"
    override val stops: Int get() = max(0, super.stops - 1)
    override val part: Part get() = Part.Button
    override val isChoice: Boolean get() = false

    override fun labelOf(options: ArxBreadcrumbOptions): String = options.label

    override fun told(index: Int) {
        options.onChange?.takeUnless { isGone }?.invoke(index)
    }

    override fun choicesOf(options: ArxBreadcrumbOptions): List<Choice> = options.path

    // Where one is, is the end of the path
    override fun chosenOf(options: ArxBreadcrumbOptions): Int = -1

    override fun save(): Any? = null

    private val pad: Float get() = if (theme.tiny) 2f else theme.px(8)
    private val arrow: Float get() = theme.icon(Size.Small) * 0.7f

    override fun measure(width: Float?): Extent {
        val t = theme
        val most = width ?: t.metrics.column.value
        val high = t.control(Size.Small)
        // From the end, as many as fit
        val widths = FloatArray(choices.size)
        var used = 0f
        var first = choices.size
        while (first > 0) {
            val one = choices[first - 1]
            val own = (if (one.icon != null) t.icon(Size.Small) else t.small.width(one.label)) + 2 * pad
            val sum = used + own + if (used > 0) arrow else 0f
            if (sum > most && used > 0) break
            widths[--first] = min(own, most)
            used = sum
        }
        used = min(used, most)
        var left = if (width == null) 0f else (width - used) / 2
        boxes = choices.indices.map { i ->
            if (i < first) return@map Box.None
            Box(left, 0f, widths[i], high).also { left += widths[i] + arrow }
        }
        return Extent(width ?: used, high)
    }

    override fun stopBox(stop: Int): Box = boxes.getOrElse(stop) { Box.None }

    override fun paint(pen: Pen) {
        val t = theme
        choices.forEachIndexed { i, one ->
            val box = stopBox(i)
            if (box.w == 0f) return@forEachIndexed
            val here = i == choices.lastIndex
            val quiet = t.on(behind).run { if (pressed && pressedStop == i) words.primary else muted }
            val color = if (here) t.colors.background.on else quiet
            if (one.icon != null) {
                pen.icon(one.icon, box.cx, box.cy, t.icon(Size.Small), color)
            } else {
                pen.text(t.small, one.label, box.inset(pad, 0f), Align.Center, color)
            }
            if (!here) pen.icon(Icons.chevronRight, box.right + arrow / 2, box.cy, arrow, t.on(behind).marks.neutral)
        }
    }
}

/** The way to where one is; its earlier parts lead back. [ArxBreadcrumbOptions] says what each option does. */
@Composable
public fun ArxBreadcrumb(
    label: String,
    path: List<Choice>,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    hidden: Boolean = false,
    whyDisabled: String = "",
    learning: Boolean = false,
    state: ArxBreadcrumbState = remember { ArxBreadcrumbState() },
    onChange: ((Int) -> Unit)? = null,
) {
    Place(state, ArxBreadcrumbOptions(label, path, onChange), modifier, Reach(enabled, hidden, whyDisabled, learning))
}

// --- Table ------------------------------------------------------------------------------------------------------------

/** What an [ArxTable] is made from. */
@Immutable
public data class ArxTableOptions(
    /** The names of the columns. */
    val head: List<String> = emptyList(),
    /** The cells, by row. */
    val rows: List<List<String>> = emptyList(),
    /** Where the text is, by column. Left if left out. */
    val align: List<Align> = emptyList(),
    /** How wide it is. */
    val width: Width = Width.Fill,
)

/** What an app can do with an [ArxTable] after it was made. */
@Stable
public class ArxTableState : ComponentState<ArxTableOptions>(ArxTableOptions()) {
    private var cells by mutableStateOf(emptyList<List<String>>())
    private var columns = FloatArray(0)

    override val name: String get() = "table"
    override val wantedId: String get() = "table"
    override val width: Width get() = options.width
    private val pad: Float get() = if (theme.tiny) 3f else theme.px(14)
    private val each: Float get() = theme.small.cap + if (theme.tiny) 5f else theme.px(28)

    override fun accept(last: ArxTableOptions?, now: ArxTableOptions) {
        if (last?.rows != now.rows) cells = now.rows
    }

    /** Changes all rows. */
    public fun setRows(rows: List<List<String>>) {
        cells = rows.map { it.toList() }
    }

    override fun voices(): List<Voice> = cells.mapIndexed { i, row ->
        val words = row.mapIndexed { at, cell ->
            val head = options.head.getOrNull(at).orEmpty()
            if (head.isEmpty()) cell else word(Word.LabelAndValue, head, cell)
        }
        val above = if (options.head.isEmpty()) 0 else 1
        Voice(joined(words), box = { Box(0f, (i + above) * each, wide, each) })
    }

    override fun measure(width: Float?): Extent {
        val t = theme
        val head = options.head.map(t::caps)
        val all = listOf(head) + cells
        columns = FloatArray(all.maxOf { it.size }) { i ->
            all.maxOf { row -> row.getOrNull(i)?.let { t.small.width(it) + 2 * pad } ?: 0f }
        }
        val wanted = columns.sum()
        val have = width ?: min(wanted, t.metrics.column.value)
        // The widest column gives up space, and all share what is left over
        var over = wanted - have
        while (over > 0.5f) {
            val less = min(over, max(1f, over / 4))
            columns[columns.indices.maxBy { columns[it] }] -= less
            over -= less
        }
        if (wanted < have) for (i in columns.indices) columns[i] += (have - wanted) / columns.size
        return Extent(have, each * (cells.size + if (options.head.isEmpty()) 0 else 1))
    }

    override fun paint(pen: Pen) {
        val t = theme
        val colors = t.colors
        val under = behind
        val high = each
        val lines = t.skin.surface != Surface.Flat && t.skin.surface != Surface.Chunky
        fun draw(row: List<String>, top: Float, color: Color) {
            var left = 0f
            columns.forEachIndexed { i, column ->
                val box = Box(left + pad, top, column - 2 * pad, high)
                pen.text(t.small, row.getOrElse(i) { "" }, box, options.align.getOrElse(i) { Align.Left }, color)
                left += column
            }
        }
        var top = 0f
        if (options.head.isNotEmpty()) {
            draw(options.head.map(t::caps), top, t.on(under).muted)
            top += high
            val line = max(1f, t.px(2))
            pen.rect(Box(0f, top - line, wide, line), 0f, colors.outline)
        }
        cells.forEachIndexed { i, row ->
            if (i % 2 == 0 && !lines) {
                val fill = if (colors.surface.color == under) colors.raised.color else colors.surface.color
                pen.rect(Box(0f, top, wide, high), min(t.cardRadius, t.px(12)), fill)
            } else if (lines && i < cells.lastIndex && !t.tiny) {
                pen.rect(Box(0f, top + high - 1, wide, 1f), 0f, t.on(under).dividingLine)
            }
            draw(row, top, colors.background.on)
            top += high
        }
    }
}

/** A few rows and columns of text. [ArxTableOptions] says what each option does. */
@Composable
public fun ArxTable(
    rows: List<List<String>>,
    modifier: Modifier = Modifier,
    head: List<String> = emptyList(),
    align: List<Align> = emptyList(),
    width: Width = Width.Fill,
    state: ArxTableState = remember { ArxTableState() },
) {
    Place(state, ArxTableOptions(head, rows, align, width), modifier)
}
