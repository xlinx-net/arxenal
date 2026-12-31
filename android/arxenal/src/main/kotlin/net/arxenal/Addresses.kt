package net.arxenal

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import net.arxenal.math.Cidr
import net.arxenal.math.CidrParts
import net.arxenal.math.Family
import net.arxenal.math.HostKind
import net.arxenal.math.HostParts
import net.arxenal.math.Ipv4Parts
import net.arxenal.math.Ipv6Parts
import net.arxenal.math.KeyLayout
import net.arxenal.math.KeyPage
import net.arxenal.math.LetterParts
import net.arxenal.math.MacParts
import net.arxenal.math.MaskParts
import net.arxenal.math.Net
import net.arxenal.math.Parts
import net.arxenal.math.PortParts
import net.arxenal.math.PrefixParts
import kotlin.math.max
import kotlin.math.min

// --- What addresses share ---------------------------------------------------------------------------------------------

private fun v4Pieces(address: Long, empty: Boolean): List<Piece> = (0..3).flatMap { i ->
    val number = Piece(if (empty) "-" else "${Net.byteOf(address, i)}", i, digits = 3)
    if (i == 0) listOf(number) else listOf(Piece(".", i, 0), number)
}

private fun hex(value: Int, digits: Int) = value.toString(16).padStart(digits, '0')

// Shortened, or open with all its digits
private fun v6Pieces(groups: List<Int>, open: Boolean): List<Piece> =
    if (!open) {
        Net.v6Pieces(groups).map { Piece(it.text, it.first, it.count) }
    } else {
        groups.flatMapIndexed { i, group ->
            val number = Piece(hex(group, 4), i, digits = 4, hex = true)
            if (i == 0) listOf(number) else listOf(Piece(":", i, 0), number)
        }
    }

private fun byteAmount(address: Long, part: Int) = Amount(Net.byteOf(address, part), 0, 255, end = "-part-${part + 1}")

private val PARTS = (1..4).map { "-part-$it" }

/** What an app can do with an [ArxIpv4Field] after it was made. */
@Stable
public class ArxIpv4FieldState(value: String? = "") : FieldState<ArxIpv4FieldOptions, Ipv4Parts.Address>(ArxIpv4FieldOptions(), value) {
    override val name: String get() = "ipv4_field"
    override val what: Word get() = Word.Address
    override val plainId: String get() = "address"
    override val idEnds: List<String> get() = PARTS

    /** The address. Empty if there is none, or while nobody knows it: [known]. */
    public val value: String get() = text

    /** Sets it from code. False, and nothing changed, if it isn't valid. Doesn't call back. */
    public fun setValue(text: String): Boolean = put(text)

    override fun partsOf(options: ArxIpv4FieldOptions, needed: Boolean): Parts<Ipv4Parts.Address> = Ipv4Parts(options.kind, options.prefix)

    override fun valueOf(options: ArxIpv4FieldOptions): String? = options.value

    override fun allowOf(options: ArxIpv4FieldOptions): Boolean = options.allowEmpty

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value, isValid)
    }

    override val ends: Boolean get() = true

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value) != null

    override fun amountOf(part: Int): Amount = byteAmount(current.number, part)

    override fun pieces(open: Boolean): List<Piece> = v4Pieces(current.number, !hasValue)

    override val hasNote: Boolean get() = true
}

/** What an app can do with an [ArxIpv6Field] after it was made. */
@Stable
public class ArxIpv6FieldState(value: String? = "::") : FieldState<ArxIpv6FieldOptions, List<Int>>(ArxIpv6FieldOptions(), value) {
    override val name: String get() = "ipv6_field"
    override val what: Word get() = Word.Address
    override val plainId: String get() = "address"

    /** The address, shortened as RFC 5952 says. Empty if there is none, or while nobody knows it: [known]. */
    public val value: String get() = text

    /** Sets it from code. False, and nothing changed, if it isn't valid. Doesn't call back. */
    public fun setValue(text: String): Boolean = put(text)

    override fun partsOf(options: ArxIpv6FieldOptions, needed: Boolean): Parts<List<Int>> = Ipv6Parts(options.byDigit)

    override fun valueOf(options: ArxIpv6FieldOptions): String? = options.value

    override fun allowOf(options: ArxIpv6FieldOptions): Boolean = options.allowEmpty

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value)
    }

    override val ends: Boolean get() = true

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value) != null

    override fun partLabel(part: Int): String = word(Word.PartGroup, "${part + 1}")

    // Not to others: as numbers up to 65535 they would mean nothing to anybody
    override fun amountOf(part: Int): Amount = current[part].let { Amount(it, 0, 0xFFFF, hex(it, 4)) }

    override fun pieces(open: Boolean): List<Piece> = when {
        hasValue -> v6Pieces(current, open)
        open -> v6Pieces(current, true).map { if (it.count > 0) it.copy(text = "-") else it }
        else -> listOf(Piece("-", 0, 8))
    }

    // The dial may be on a group that "::" stands for
    override val note: String get() = if (focusedStop >= 0) word(Word.GroupOf, "${dialed + 1}", "$partCount") else ""
    override val hasNote: Boolean get() = true
    override val breaks: Boolean get() = true
}

/** What an app can do with an [ArxPrefixField] after it was made. */
@Stable
public class ArxPrefixFieldState(value: FieldNumber = FieldNumber(-1)) : FieldState<ArxPrefixFieldOptions, Int>(ArxPrefixFieldOptions(), value.text) {
    /** One that starts with this length. */
    public constructor(value: Int) : this(FieldNumber(value))

    override val name: String get() = "prefix_field"
    override val what: Word get() = Word.Prefix
    override val plainId: String get() = "prefix"
    private val most: Int get() = Net.longest(options.family)

    /** The length, or that there is none, or that nobody knows it. */
    public val value: FieldNumber get() = numberOf(current)

    /** Sets it from code. False, and nothing changed, if it isn't valid. Doesn't call back. */
    public fun setValue(prefix: Int): Boolean = put("$prefix")

    /** The same, also to none, if that is allowed, and to one that nobody knows. */
    public fun setValue(prefix: FieldNumber): Boolean = putNumber(prefix)

    /** The same, from a text with or without a slash. */
    public fun setText(text: String): Boolean = put(text)

    override fun partsOf(options: ArxPrefixFieldOptions, needed: Boolean): Parts<Int> = PrefixParts(options.family)

    override fun valueOf(options: ArxPrefixFieldOptions): String? = options.value.text

    override fun allowOf(options: ArxPrefixFieldOptions): Boolean = options.allowEmpty

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value)
    }

    override val ends: Boolean get() = true

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value) != null

    override fun partLabel(part: Int): String = word(Word.PartPrefix)

    override val whole: String get() = "/$current"

    override fun amountOf(part: Int): Amount = Amount(current, 0, most, whole)

    override fun describe(): List<Affordance> = asNumber(current, 0, most)

    override fun perform(id: String, operation: Operation): Outcome = performNumber(operation, current, 0, most) { "$it" }

    override fun pieces(open: Boolean): List<Piece> = listOf(Piece(if (hasValue) whole else "/-", 0, digits = if (most == 32) 3 else 4))

    override val note: String get() = if (options.family == Family.V4 && hasValue) Net.v4Text(Net.maskOf(current)) else ""
    override val hasNote: Boolean get() = options.family == Family.V4
}

/** What an app can do with an [ArxMaskField] after it was made. */
@Stable
public class ArxMaskFieldState(value: String? = "255.255.255.0") : FieldState<ArxMaskFieldOptions, Int>(ArxMaskFieldOptions(), value) {
    override val name: String get() = "mask_field"
    override val what: Word get() = Word.Mask
    override val plainId: String get() = "mask"

    /** The mask. Empty if there is none, or while nobody knows it: [known]. */
    public val value: String get() = text

    /** The length of the prefix that it stands for. */
    public val prefix: Int get() = current

    /** Sets it from code. False, and nothing changed, if it isn't a mask. Doesn't call back. */
    public fun setValue(text: String): Boolean = put(text)

    override fun partsOf(options: ArxMaskFieldOptions, needed: Boolean): Parts<Int> = MaskParts()

    override fun valueOf(options: ArxMaskFieldOptions): String? = options.value

    override fun allowOf(options: ArxMaskFieldOptions): Boolean = options.allowEmpty

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value)
    }

    override val ends: Boolean get() = true

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value) != null

    override fun partLabel(part: Int): String = word(Word.PartMask)

    // The only number that it has is the length of its prefix
    override fun amountOf(part: Int): Amount = Amount(prefix, 0, 32, value)

    override fun describe(): List<Affordance> = asNumber(prefix, 0, 32, value)

    override fun perform(id: String, operation: Operation): Outcome =
        performNumber(operation, prefix, 0, 32) { Net.v4Text(Net.maskOf(it)) }

    override fun pieces(open: Boolean): List<Piece> = 
        listOf(Piece(if (open && typedSoFar.isNotEmpty()) typedSoFar else if (hasValue) value else "-.-.-.-", 0, digits = if (open) 12 else 0))

    override val note: String get() = if (hasValue) "/$prefix" else ""
    override val hasNote: Boolean get() = true
}

/** What an app can do with an [ArxCidrField] after it was made. */
@Stable
public class ArxCidrFieldState(value: String? = "192.168.1.0/24") : FieldState<ArxCidrFieldOptions, Cidr>(ArxCidrFieldOptions(), value) {
    override val name: String get() = "cidr_field"
    override val what: Word get() = Word.Network
    override val plainId: String get() = "network"
    override val idEnds: List<String> get() = PARTS + "-prefix"
    private val v6: Boolean get() = current.family == Family.V6

    // How many parts are of the address. The prefix comes after them.
    private val addresses: Int get() = if (v6) 8 else 4

    /** The address as it was set, shortened if it is IPv6, a slash and the prefix. Empty if there is none, or while nobody knows it: [known]. */
    public val value: String get() = text

    /** Sets it from code, in either family. False, and nothing changed, if it isn't valid. Doesn't call back. */
    public fun setValue(text: String): Boolean = put(text)

    /** The length of the prefix. */
    public val prefix: Int get() = current.prefix

    /** The first address of the network. */
    public val network: String get() = Net.network(current)

    /** The first address for a device. */
    public val firstHost: String get() = Net.firstHost(current)

    /** The last address for a device. */
    public val lastHost: String get() = Net.lastHost(current)

    /** The address for all in it, or empty if there is none. */
    public val broadcast: String get() = Net.broadcast(current)

    /** How many devices fit: 254, or 2^64 for IPv6. */
    public val hosts: String get() = Net.hosts(current)

    override fun partsOf(options: ArxCidrFieldOptions, needed: Boolean): Parts<Cidr> = CidrParts(options.byDigit)

    override fun valueOf(options: ArxCidrFieldOptions): String? = options.value

    override fun allowOf(options: ArxCidrFieldOptions): Boolean = options.allowEmpty

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value)
    }

    override val ends: Boolean get() = true

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value) != null

    override fun partLabel(part: Int): String = when {
        part == addresses -> word(Word.PartPrefix)
        v6 -> word(Word.PartGroup, "${part + 1}")
        else -> super.partLabel(part)
    }

    override fun amountOf(part: Int): Amount = when {
        part == addresses -> Amount(prefix, 0, Net.longest(current.family), "/$prefix", "-prefix")
        v6 -> current.v6[part].let { Amount(it, 0, 0xFFFF, hex(it, 4)) }
        else -> byteAmount(current.v4, part)
    }

    override fun pieces(open: Boolean): List<Piece> =
        (if (v6) v6Pieces(current.v6, open) else v4Pieces(current.v4, !hasValue)) + Piece(if (hasValue) "/$prefix" else "/-", addresses, digits = if (v6) 4 else 3)

    // 2^0 is one address
    override val note: String
        get() = if (!hasValue) "" else if (!v6) word(Word.Hosts, hosts) else word(Word.Addresses, if (prefix == Net.longest(Family.V6)) "1" else hosts)
    override val hasNote: Boolean get() = true
    override val breaks: Boolean get() = true

    // Of three rows, the last one is for the prefix
    override fun rowOf(part: Int, rows: Int): Int =
        if (!v6) part * rows / 5 else if (rows == 3) part / 4 else min(part, 7) * rows / 8
}

/** What an app can do with an [ArxPortField] after it was made. */
@Stable
public class ArxPortFieldState(value: FieldNumber = FieldNumber(80)) : FieldState<ArxPortFieldOptions, Int>(ArxPortFieldOptions(), value.text) {
    /** One that starts with this port. */
    public constructor(value: Int) : this(FieldNumber(value))

    override val name: String get() = "port_field"
    override val what: Word get() = Word.Port
    override val plainId: String get() = "port"
    private val least: Int get() = if (options.allowZero) 0 else 1

    /** The port, or that there is none, or that nobody knows it. */
    public val value: FieldNumber get() = numberOf(current)

    /** Sets it from code. False, and nothing changed, if it isn't valid. Doesn't call back. */
    public fun setValue(port: Int): Boolean = put("$port")

    /** The same, also to none, if that is allowed, and to one that nobody knows. */
    public fun setValue(port: FieldNumber): Boolean = putNumber(port)

    /** The same, from a text. */
    public fun setText(text: String): Boolean = put(text)

    override fun partsOf(options: ArxPortFieldOptions, needed: Boolean): Parts<Int> = PortParts(options.allowZero)

    override fun valueOf(options: ArxPortFieldOptions): String? = options.value.text

    override fun allowOf(options: ArxPortFieldOptions): Boolean = options.allowEmpty

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value)
    }

    override val ends: Boolean get() = true

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value) != null

    override fun partLabel(part: Int): String = word(DIGITS[part])

    override fun amountOf(part: Int): Amount = Amount("$current".padStart(5, '0')[part].digitToInt(), 0, 9)

    override fun describe(): List<Affordance> = asNumber(current, least, MOST)

    override fun perform(id: String, operation: Operation): Outcome = performNumber(operation, current, least, MOST) { "$it" }

    // Zeros in front only show where the dial could go to them
    override fun pieces(open: Boolean): List<Piece> {
        if (!hasValue) return List(5) { Piece("-", it, digits = 1, pad = 9) }
        val digits = "$current".padStart(5, '0')
        val zeros = 5 - "$current".length
        return digits.mapIndexed { i, digit ->
            val zero = i < zeros
            Piece(if (zero && !open && focusedStop < 0) "" else "$digit", i, digits = 1, faint = zero, pad = 9)
        }
    }

    override val note: String get() = if (options.names && hasValue) Net.portName(current).orEmpty() else ""
    override val hasNote: Boolean get() = options.names

    private companion object {
        const val MOST = 65535
        val DIGITS = listOf(Word.TenThousands, Word.Thousands, Word.Hundreds, Word.Tens, Word.Ones)
    }
}

/** What an app can do with an [ArxMacField] after it was made. */
@Stable
public class ArxMacFieldState(value: String? = "00:00:00:00:00:00") : FieldState<ArxMacFieldOptions, List<Int>>(ArxMacFieldOptions(), value) {
    override val name: String get() = "mac_field"
    override val what: Word get() = Word.MacAddress
    override val plainId: String get() = "mac-address"

    /** The address, in small letters and with its separator. Empty if there is none, or while nobody knows it: [known]. */
    public val value: String get() = text

    /** Sets it from code, however it is written. False, and nothing changed, if it isn't valid. Doesn't call back. */
    public fun setValue(text: String): Boolean = put(text)

    /** Whether a program made it up, rather than a manufacturer. */
    public val isLocal: Boolean get() = current[0] and 2 != 0

    /** Whether it is for several devices. */
    public val isMulticast: Boolean get() = current[0] and 1 != 0

    override fun partsOf(options: ArxMacFieldOptions, needed: Boolean): Parts<List<Int>> = MacParts(options.separator)

    override fun valueOf(options: ArxMacFieldOptions): String? = options.value

    override fun allowOf(options: ArxMacFieldOptions): Boolean = options.allowEmpty

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value)
    }

    override val ends: Boolean get() = true

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value) != null

    override fun partLabel(part: Int): String = word(Word.PartByte, "${part + 1}")

    override fun amountOf(part: Int): Amount = current[part].let { Amount(it, 0, 255, hex(it, 2)) }

    override fun pieces(open: Boolean): List<Piece> = current.flatMapIndexed { i, byte ->
        val apart = options.separator.isNotEmpty()
        val number = Piece(if (hasValue) hex(byte, 2) else "--", i, digits = 2, hex = true, pad = if (apart) 4 else 9)
        if (i == 0 || !apart) listOf(number) else listOf(Piece(options.separator, i, 0), number)
    }

    override val note: String
        get() = when {
            !hasValue -> ""
            isLocal && isMulticast -> word(Word.LocalMulticast)
            isLocal -> word(Word.Local)
            isMulticast -> word(Word.Multicast)
            else -> ""
        }
    override val hasNote: Boolean get() = true
}

/** What an app can do with an [ArxHostField] after it was made. */
@Stable
public class ArxHostFieldState(value: String? = "") : LetterFieldState<ArxHostFieldOptions>(ArxHostFieldOptions(), value) {
    override val name: String get() = "host_field"
    override val what: Word get() = Word.Host
    override val plainId: String get() = "host"
    override val layout: KeyLayout get() = KeyLayout.Url
    override val finishes: Boolean get() = true

    // Numbers for an IPv4 address
    override val firstPage: KeyPage
        get() = if (text.isNotEmpty() && text.all { it in "0123456789." }) KeyPage.Numbers else KeyPage.Letters

    /** What it is. */
    public val kind: HostKind get() = Net.hostKind(value)

    override fun lettersOf(options: ArxHostFieldOptions, needed: Boolean): LetterParts = HostParts(!needed)

    override fun valueOf(options: ArxHostFieldOptions): String? = options.value

    override fun allowOf(options: ArxHostFieldOptions): Boolean = options.allowEmpty

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value, isValid)
    }

    override val ends: Boolean get() = true

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value) != null

    override fun finished() {
        sayDone()
    }

    override val note: String
        get() = when (kind) {
            HostKind.Name -> word(Word.HostName)
            HostKind.V4 -> word(Word.HostV4)
            HostKind.V6 -> word(Word.HostV6)
            HostKind.None -> ""
        }
    override val hasNote: Boolean get() = true
}

// --- Signal and network row -------------------------------------------------------------------------------------------

private fun Theme.signalSize(high: Float) = Extent(if (tiny) 11f else high * 1.25f, high)

// What isn't reached is only a line at the bottom, so that it takes no colour to tell
private fun Pen.signal(box: Box, bars: Int, color: Color, rest: Color) {
    val tiny = theme.tiny
    val gap = if (tiny) 1f else max(2f, box.w / 12)
    val each = (box.w - 3 * gap) / 4
    val low = if (tiny) 1f else max(2f, theme.px(3))
    for (i in 0 until 4) {
        val lit = i < bars
        val high = if (lit) box.h * (2 + i) / 5 else low
        val radius = if (tiny) 0f else min(theme.controlRadius(each), each / 3)
        rect(Box(box.x + i * (each + gap), box.bottom - high, each, high), radius, if (lit) color else rest)
    }
}

private fun shareOf(dbm: Int, share: Float) = if (dbm != 0) Net.signalShare(dbm) else if (share.isFinite()) share.coerceIn(0f, 1f) else 0f

private fun strength(bars: Int) = "$bars / 4"

/** What an app can do with an [ArxSignal] after it was made. */
@Stable
public class ArxSignalState : ComponentState<ArxSignalOptions>(ArxSignalOptions()), ArxReads {
    private var at by mutableFloatStateOf(0f)

    // 0: it was given as a share
    private var strength by mutableIntStateOf(0)

    /** Whether the radio has said it. */
    public var known: Boolean by mutableStateOf(true)

    /** The strength from 0 to 1. */
    public val share: Float get() = at

    /** How many bars are lit, from 0 to 4. None only without any signal. */
    public val bars: Int get() = Net.signalBars(at)

    /** Changes the strength. How many bars that is depends on the ends of the scale: with those of Wi-Fi, -30 is the best and -90 is none. */
    public fun setDbm(dbm: Int) {
        strength = dbm
        at = Net.signalShare(dbm, options.noneAt, options.bestAt)
    }

    /** Changes the strength, kept between 0 and 1. */
    public fun setShare(share: Float) {
        strength = 0
        at = shareOf(0, share)
    }

    override val name: String get() = "signal"
    override val wantedId: String get() = "signal"

    override fun labelOf(options: ArxSignalOptions): String = options.label

    override fun accept(last: ArxSignalOptions?, now: ArxSignalOptions) {
        fun ArxSignalOptions.strength() = listOf<Any>(dbm, share, noneAt, bestAt)
        if (last?.strength() != now.strength()) if (now.dbm != 0) setDbm(now.dbm) else setShare(now.share)
        if (last?.known != now.known) known = now.known
    }

    private val number: String get() = if (!known) UNKNOWN else if (strength != 0) "$strength dBm" else ""

    override val reads: String
        get() = word(
            Word.LabelAndValue,
            label.ifEmpty { word(Word.Signal) },
            if (!known) word(Word.NotKnown) else joined(word(Word.BarsOf, "$bars", "4"), if (options.showsDbm) number else ""),
        )

    override fun voice(): Voice = Voice(reads)

    private val size: Extent get() = theme.signalSize(if (theme.tiny) 8f else theme.icon(options.size))
    private val gap: Float get() = if (theme.tiny) 3f else theme.px(12)

    override fun measure(width: Float?): Extent = size.let {
        if (!options.showsDbm || number.isEmpty()) it else Extent(it.w + gap + theme.body.width(number) + 1, max(it.h, theme.body.cap))
    }

    override fun paint(pen: Pen) {
        val on = theme.on(behind)
        val size = size
        pen.signal(Box(0f, tall - size.h, size.w, size.h), if (known) bars else 0, on.marks.primary, on.outline)
        if (!options.showsDbm) return
        val left = size.w + gap
        pen.text(theme.body, number, Box(left, 0f, wide - left, tall), Align.Left, if (known) on.text else on.muted)
    }
}

/** What an app can do with an [ArxNetworkRow] after it was made. */
@Stable
public class ArxNetworkRowState : ComponentState<ArxNetworkRowOptions>(ArxNetworkRowOptions()) {
    private var at by mutableFloatStateOf(0f)
    private var used by mutableStateOf(false)

    /** How many bars are lit, from 0 to 4. */
    public val bars: Int get() = Net.signalBars(at)

    /** Whether it is the one in use. */
    public var inUse: Boolean
        get() = used
        set(value) {
            if (value == used) return
            used = value
            changed()
        }

    /** Changes the strength: -30 is the best, and -90 is none. */
    public fun setDbm(dbm: Int): Unit = setShare(Net.signalShare(dbm))

    /** Changes the strength, kept between 0 and 1. */
    public fun setShare(share: Float) {
        at = shareOf(0, share)
    }

    override val name: String get() = "network_row"
    override val wantedId: String get() = options.id
    override val width: Width get() = Width.Fill
    override val stops: Int get() = if (options.onPress != null) 1 else 0

    override fun labelOf(options: ArxNetworkRowOptions): String = options.name

    override fun accept(last: ArxNetworkRowOptions?, now: ArxNetworkRowOptions) {
        if (last?.dbm != now.dbm || last.share != now.share) at = shareOf(now.dbm, now.share)
        if (last?.inUse != now.inUse) inUse = now.inUse
    }

    override fun activate(stop: Int) {
        options.onPress?.takeUnless { isGone }?.invoke()
    }

    override val ownName: String get() = if (inUse) word(Word.LabelAndPart, label, word(Word.InUse)) else label

    override fun describe(): List<Affordance> = if (stops > 0) listOf(about(Kind.Action)) else emptyList()

    override fun voice(): Voice {
        val state = if (options.secured) word(Word.LabelAndPart, strength(bars), word(Word.Secured)) else strength(bars)
        return super.voice()?.copy(state = state) ?: Voice(called, state = state)
    }

    override fun perform(id: String, operation: Operation): Outcome = pressed(operation) { activate(0) }

    override fun measure(width: Float?): Extent =
        Extent(width ?: theme.metrics.column.value, theme.control(Size.Medium) + if (theme.tiny) 0f else theme.px(4))

    override fun stopRadius(stop: Int): Float = min(theme.cardRadius, theme.controlRadius(tall))

    override fun paint(pen: Pen) {
        val t = theme
        val tiny = t.tiny
        val on = t.on(behind)
        val pad = if (tiny) 2f else t.px(18)
        val gap = if (tiny) 3f else t.px(10)
        val icon = if (tiny) 8f else t.icon(Size.Small)
        if (stops > 0 && pressed) pen.rect(bounds, stopRadius(0), on.rowPressed)
        if (inUse) pen.icon(Icons.check, pad + icon / 2, tall / 2, icon, on.marks.primary, if (tiny) 1f else 1.4f)
        val left = pad + icon + gap // Also without the mark, so that names are below each other
        val size = t.signalSize(icon)
        var right = wide - pad - size.w
        pen.signal(Box(right, (tall - size.h) / 2, size.w, size.h), bars, on.text, on.outline)
        right -= gap
        if (options.secured) pen.icon(Icons.lock, right - icon / 2, tall / 2, icon, on.marks.neutral)
        right -= icon + gap
        pen.text(t.body, label, Box(left, 0f, right - left, tall), Align.Left, on.text)
    }
}
