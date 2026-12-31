package net.arxenal.math

/** Which of the two kinds of addresses. */
public enum class Family { V4, V6 }

/** What a text in place of a host is. */
public enum class HostKind {
    /** Neither a name nor an address. */
    None,

    /** A name, such as `nas.home.arpa`. */
    Name,

    /** An IPv4 address. */
    V4,

    /** An IPv6 address. */
    V6,
}

/** An address of either family with the length of its network's prefix. */
public data class Cidr(
    /** Which family. */
    val family: Family,
    /** The IPv4 address, from 0 to 0xFFFFFFFF. */
    val v4: Long = 0,
    /** The eight groups of the IPv6 address. */
    val v6: List<Int> = List(8) { 0 },
    /** From 0 to 32 or 128. */
    val prefix: Int,
)

/** A part of an IPv6 address as it is written: a group, the `::` for several, or what stands between them. */
public data class V6Piece(
    /** What is written. */
    val text: String,
    /** The first group that it stands for. */
    val first: Int,
    /** How many groups it stands for. 0 if it only separates. */
    val count: Int,
)

/** Addresses and networks. An IPv4 address is a [Long], an IPv6 address its eight groups. What isn't valid is null. */
public object Net {
    private const val ALL = 0xFFFFFFFFL
    private const val GROUP = 0xFFFF

    /** Reads an IPv4 address: four numbers, without zeros in front. */
    public fun parseV4(text: String): Long? {
        val parts = text.split('.')
        if (parts.size != 4) return null
        return parts.fold(0L) { address, part -> address shl 8 or (numberIn(part, 255) ?: return null).toLong() }
    }

    /** Writes an IPv4 address. */
    public fun v4Text(address: Long): String = (0..3).joinToString(".") { "${byteOf(address, it)}" }

    /** One of the four numbers of an IPv4 address. */
    public fun byteOf(address: Long, part: Int): Int = (address shr (24 - 8 * part) and 255).toInt()

    /** The subnet mask for a prefix of this length. */
    public fun maskOf(prefix: Int): Long = if (prefix <= 0) 0 else ALL shl (32 - prefix.coerceAtMost(32)) and ALL

    /** How long the prefix is that this mask stands for, or null if it isn't a mask. */
    public fun prefixOf(mask: Long): Int? = (0..32).find { maskOf(it) == mask }

    /** Whether an address is from one of the ranges for private networks. */
    public fun isPrivate(address: Long): Boolean =
        address shr 24 == 10L || address shr 20 == 0xAC1L || address shr 16 == 0xC0A8L

    /**
     * Whether one device can have this address. With a [prefix] up to 30, the first and the last address of its network
     * are not for devices.
     */
    public fun isHost(address: Long, prefix: Int = -1): Boolean {
        if (address shr 24 == 0L || address shr 24 >= 224) return false
        if (prefix !in 0..30) return true
        val rest = maskOf(prefix) xor ALL
        return address and rest != 0L && address and rest != rest
    }

    // Groups between colons, the last one perhaps an IPv4 address. Nothing at all is fine: it stands beside "::".
    private fun groups(text: String, last: Boolean): List<Int>? {
        if (text.isEmpty()) return emptyList()
        val parts = text.split(':')
        return buildList {
            parts.forEachIndexed { i, part ->
                val tail = if (last && i == parts.lastIndex) parseV4(part) else null
                if (tail != null) {
                    add((tail shr 16).toInt())
                    add((tail and GROUP.toLong()).toInt())
                } else {
                    if (part.length !in 1..4 || part.any { hexValue(it) < 0 }) return null
                    add(part.toInt(16))
                }
            }
        }
    }

    /** Reads an IPv6 address, however it is written. */
    public fun parseV6(text: String): List<Int>? {
        val gap = text.indexOf("::")
        if (gap < 0) return groups(text, true)?.takeIf { it.size == 8 }
        // A second "::" leaves an empty group in what comes after the first
        val before = groups(text.substring(0, gap), false) ?: return null
        val after = groups(text.substring(gap + 2), true) ?: return null
        val zeros = 8 - before.size - after.size
        return if (zeros < 1) null else before + List(zeros) { 0 } + after
    }

    /** An IPv6 address in the pieces that RFC 5952 writes it in. */
    public fun v6Pieces(groups: List<Int>): List<V6Piece> {
        val mapped = groups.take(5).all { it == 0 } && groups[5] == GROUP
        // The longest run of zeros, the first of equal ones. One zero alone is written.
        var start = -1
        var length = 1
        var i = 0
        while (i < 8) {
            var run = 0
            while (i + run < 8 && groups[i + run] == 0) run++
            if (run > length) {
                start = i
                length = run
            }
            i += run + 1
        }
        return buildList {
            var at = 0
            while (at < 8) {
                if (at == start) {
                    add(V6Piece("::", start, length))
                    at += length
                    continue
                }
                val dotted = mapped && at >= 6 // An IPv4 address, written as one
                if (at > 0 && at != start + length) add(V6Piece(if (dotted && at == 7) "." else ":", at, 0))
                val group = groups[at]
                add(V6Piece(if (dotted) "${group shr 8}.${group and 255}" else hexText(group, 1), at, 1))
                at++
            }
        }
    }

    /** Writes an IPv6 address as RFC 5952 says. */
    public fun v6Text(groups: List<Int>): String = v6Pieces(groups).joinToString("") { it.text }

    /** Reads the length of a prefix, with or without a slash before it. */
    public fun parsePrefix(text: String, family: Family): Int? = numberIn(text.removePrefix("/"), longest(family))

    /** The length of the longest prefix. */
    public fun longest(family: Family): Int = if (family == Family.V6) 128 else 32

    /** Reads an address with its prefix, such as `192.168.1.0/24`. */
    public fun parseCidr(text: String): Cidr? {
        val slash = text.indexOf('/')
        if (slash < 0) return null
        val address = text.substring(0, slash)
        val v4 = parseV4(address)
        val v6 = if (v4 == null) parseV6(address) ?: return null else null
        val family = if (v6 == null) Family.V4 else Family.V6
        val prefix = numberIn(text.substring(slash + 1), longest(family)) ?: return null
        return Cidr(family, v4 ?: 0, v6 ?: List(8) { 0 }, prefix)
    }

    private fun Cidr.address() = if (family == Family.V6) v6Text(v6) else v4Text(v4)

    /** Writes an address with its prefix. The address stays as it is, also if it isn't the first of its network. */
    public fun cidrText(cidr: Cidr): String = "${cidr.address()}/${cidr.prefix}"

    // The first or the last address of the network
    private fun end(cidr: Cidr, last: Boolean): Cidr {
        val rest = maskOf(cidr.prefix) xor ALL
        return cidr.copy(
            v4 = cidr.v4 and maskOf(cidr.prefix) or if (last) rest else 0,
            v6 = cidr.v6.mapIndexed { i, group ->
                val open = GROUP shr (cidr.prefix - i * 16).coerceIn(0, 16)
                group and open.inv() or if (last) open else 0
            },
        )
    }

    /** The first address of the network. */
    public fun network(cidr: Cidr): String = end(cidr, false).address()

    /**
     * The first address for a device: the one after the network's, unless there are only one or two. In IPv6 the first
     * one is for the routers there (RFC 4291).
     */
    public fun firstHost(cidr: Cidr): String {
        val first = end(cidr, false)
        return when {
            cidr.family == Family.V6 && cidr.prefix < 127 -> first.copy(v6 = first.v6.dropLast(1) + (first.v6[7] or 1))
            cidr.family == Family.V4 && cidr.prefix < 31 -> first.copy(v4 = first.v4 or 1)
            else -> first
        }.address()
    }

    /** The last address for a device: the one before the broadcast address in IPv4, the last of all in IPv6. */
    public fun lastHost(cidr: Cidr): String {
        val last = end(cidr, true)
        return (if (cidr.family == Family.V4 && cidr.prefix < 31) last.copy(v4 = last.v4 - 1) else last).address()
    }

    /** The address for all in the network, or empty if it has none. */
    public fun broadcast(cidr: Cidr): String =
        if (cidr.family == Family.V6 || cidr.prefix > 30) "" else end(cidr, true).address()

    /** How many devices fit: a number for IPv4, a power of two such as `2^64` for IPv6. */
    public fun hosts(cidr: Cidr): String = when {
        cidr.family == Family.V6 -> "2^${128 - cidr.prefix}"
        cidr.prefix > 30 -> "${1 shl (32 - cidr.prefix)}"
        else -> "${(1L shl (32 - cidr.prefix)) - 2}"
    }

    /** Reads a port. */
    public fun parsePort(text: String, allowZero: Boolean = false): Int? =
        numberIn(text, 65535)?.takeIf { it > 0 || allowZero }

    private val names = mapOf(
        21 to "FTP", 22 to "SSH", 23 to "Telnet", 25 to "SMTP", 53 to "DNS", 67 to "DHCP", 69 to "TFTP", 80 to "HTTP",
        123 to "NTP", 161 to "SNMP", 443 to "HTTPS", 445 to "SMB", 514 to "Syslog", 554 to "RTSP", 631 to "IPP",
        853 to "DNS over TLS", 1883 to "MQTT", 1900 to "SSDP", 3389 to "RDP", 5353 to "mDNS", 5683 to "CoAP",
        5900 to "VNC", 8123 to "Home Assistant", 8883 to "MQTT over TLS", 9100 to "Printer",
    )

    /** What a well-known port is for, or null. */
    public fun portName(port: Int): String? = names[port]

    /** Reads the six bytes of a MAC address: with colons, with hyphens, or without either. */
    public fun parseMac(text: String): List<Int>? {
        val bare = text.length == 12
        if (!bare && (text.length != 17 || text[2] != ':' && text[2] != '-')) return null
        return Octets.parse(text, 6)
    }

    /** What a text in place of a host is. */
    public fun hostKind(text: String): HostKind {
        if (parseV4(text) != null) return HostKind.V4
        if (parseV6(text) != null) return HostKind.V6
        if (text.length !in 1..253) return HostKind.None
        val labels = text.split('.')
        val fine = labels.all { one ->
            one.length in 1..63 && one.first() != '-' && one.last() != '-' &&
                one.all { it in 'a'..'z' || it in 'A'..'Z' || it in '0'..'9' || it == '-' }
        }
        // One that ends in a number would be an address that isn't valid
        return if (!fine || labels.last().all { it in '0'..'9' }) HostKind.None else HostKind.Name
    }

    /** How strong a signal is, from 0 to 1. The ends are those of Wi-Fi. Other radios hear less, such as LoRa. */
    public fun signalShare(dbm: Int, none: Int = -90, best: Int = -30): Float =
        ((dbm - none).toFloat() / maxOf(1, best - none)).coerceIn(0f, 1f)

    /** How many of four bars are lit for that. None only without any signal. */
    public fun signalBars(share: Float): Int = if (share > 0) minOf(4, 1 + (share * 4).toInt()) else 0
}

/** Bytes as text: two hexadecimal digits for each. */
public object Octets {
    private const val SEPARATORS = ":- "

    /** Whether this is a hexadecimal digit. */
    public fun isDigit(letter: Char): Boolean = hexValue(letter) >= 0

    /**
     * Reads so many bytes. A colon, a hyphen or a space may be between bytes, the same everywhere and at equal
     * distances. Null for anything else.
     */
    public fun parse(text: String, count: Int): List<Int>? {
        val bytes = mutableListOf<Int>()
        var separator: Char? = null
        var group = 0 // Bytes between two separators
        var since = 0 // And after the last one
        var i = 0
        while (i < text.length) {
            val letter = text[i]
            if (letter in SEPARATORS) {
                if (if (separator == null) since == 0 else letter != separator || since != group) return null
                separator = letter
                group = since
                since = 0
                i++
                continue
            }
            val high = hexValue(letter)
            val low = if (i + 1 < text.length) hexValue(text[i + 1]) else -1
            if (high < 0 || low < 0 || separator != null && since == group || bytes.size >= count) return null
            bytes += high * 16 + low
            since++
            i += 2
        }
        return bytes.takeIf { it.size == count && (separator == null || since > 0) }
    }

    /** Writes bytes, with the [separator] after each [group] of them. */
    public fun text(bytes: List<Int>, separator: String = "", group: Int = 1): String =
        bytes.chunked(maxOf(1, group)).joinToString(separator) { some -> some.joinToString("") { hexText(it, 2) } }
}
