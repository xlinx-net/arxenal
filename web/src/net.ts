// Addresses and networks as numbers and text: what is valid, and what follows from it. Nothing here needs React, the DOM or the
// rest of the kit. A parser gives null for what isn't valid. None of them takes spaces. The rules are those of
// ../catalogue/cases, which the tests hold this to.

export type Family = "v4" | "v6";

const isDigit = (letter: string) => letter >= "0" && letter <= "9";

/** Digits without a zero before them, as some programs read 010 as 8, up to `most`. */
export function parseNumber(text: string, most: number): number | null {
  return /^(0|[1-9][0-9]{0,4})$/.test(text) && Number(text) <= most ? Number(text) : null;
}

/** At least so many digits, in small letters. */
export const hexText = (value: number, digits: number): string => value.toString(16).padStart(digits, "0");

// --- IPv4 ----------------------------------------------------------------------------------------------------------------

/** Four numbers. The first one is the highest byte. */
export function parseV4(text: string): number | null {
  const parts = text.split(".").map((part) => parseNumber(part, 255));
  return parts.length === 4 && parts.every((part) => part !== null) ? parts.reduce<number>((all, part) => all * 256 + (part ?? 0), 0) : null;
}

/** One of its four numbers, the first is 0. */
export const byteOf = (address: number, index: number): number => (address >>> (24 - 8 * index)) & 255;

export const v4Text = (address: number): string => [0, 1, 2, 3].map((i) => byteOf(address, i)).join(".");

/** 24 is 255.255.255.0. */
export const maskOf = (prefix: number): number => (prefix <= 0 ? 0 : (0xffffffff << (32 - Math.min(32, prefix))) >>> 0);

/** -1 for a mask with a hole. */
export function prefixOf(mask: number): number {
  for (let prefix = 0; prefix <= 32; prefix++) {
    if (maskOf(prefix) === mask) {
      return prefix;
    }
  }
  return -1;
}

/** 10/8, 172.16/12 or 192.168/16. */
export const isPrivate = (address: number): boolean => address >>> 24 === 10 || address >>> 20 === 0xac1 || address >>> 16 === 0xc0a8;

const ownPart = (address: number, prefix: number) => (address & ~maskOf(prefix)) >>> 0;

/**
 * Whether one device can have it: not 0.x.x.x, nor from 224.0.0.0 on. With a prefix up to 30 also not the first address of its
 * network, which names the network, nor the last one, which is for all in it.
 */
export function isHost(address: number, prefix = -1): boolean {
  const first = address >>> 24;
  if (first === 0 || first >= 224) {
    return false;
  }
  if (prefix < 0 || prefix > 30) {
    return true;
  }
  const own = ownPart(address, prefix);
  return own !== 0 && own !== ~maskOf(prefix) >>> 0;
}

/** Which addresses a field takes. */
export type V4Kind = "any" | "host" | "private";

/** The id of the reason why an address isn't of this kind, or null. */
export function whyNotV4(address: number, kind: V4Kind, prefix = -1): "not_private" | "not_for_a_device" | "broadcast" | "network_itself" | null {
  if (kind === "private") {
    return isPrivate(address) ? null : "not_private";
  }
  if (kind === "any" || isHost(address, prefix)) {
    return null;
  }
  return !isHost(address) ? "not_for_a_device" : ownPart(address, prefix) ? "broadcast" : "network_itself";
}

// --- IPv6 ----------------------------------------------------------------------------------------------------------------

/** Eight groups of 16 bits. */
export type V6 = readonly number[];

/** Groups between colons, the last one perhaps an IPv4 address. Nothing at all is fine: it stands beside "::". */
function parseGroups(text: string, last: boolean): number[] | null {
  if (!text) {
    return [];
  }
  const groups: number[] = [];
  const parts = text.split(":");
  for (const [i, part] of parts.entries()) {
    const tail = last && i === parts.length - 1 ? parseV4(part) : null;
    if (tail !== null) {
      groups.push(tail >>> 16, tail & 0xffff);
    } else if (/^[0-9a-f]{1,4}$/i.test(part)) {
      groups.push(Number.parseInt(part, 16));
    } else {
      return null;
    }
  }
  return groups;
}

/** Any way of writing one, without a zone or brackets. */
export function parseV6(text: string): V6 | null {
  if (text.length > 45) {
    return null;
  }
  const gap = text.indexOf("::");
  if (gap < 0) {
    const all = parseGroups(text, true);
    return all?.length === 8 ? all : null;
  }
  // A second "::" leaves an empty group in what comes after the first
  const [before, after] = [parseGroups(text.slice(0, gap), false), parseGroups(text.slice(gap + 2), true)];
  if (!before || !after || before.length + after.length > 7) {
    return null;
  }
  return [...before, ...Array<number>(8 - before.length - after.length).fill(0), ...after];
}

/** A part of how one is written: the groups that it stands for, or what is between two (count 0). */
export interface V6Piece {
  text: string;
  first: number;
  count: number;
}

/** As RFC 5952 says. One that starts with ::ffff: ends with an IPv4 address. */
export function v6Pieces(address: V6): V6Piece[] {
  const mapped = address.slice(0, 5).every((group) => group === 0) && address[5] === 0xffff;
  let start = -1; // Of the longest run of zeros, the first of equal ones. One alone is written
  let length = 1;
  for (let i = 0; i < 8; i++) {
    let run = 0;
    while (i + run < 8 && address[i + run] === 0) {
      run++;
    }
    if (run > length) {
      start = i;
      length = run;
    }
    i += run;
  }
  const pieces: V6Piece[] = [];
  for (let i = 0; i < 8; i++) {
    if (i === start) {
      pieces.push({ text: "::", first: start, count: length });
      i += length - 1;
      continue;
    }
    const group = address[i] ?? 0;
    const dotted = mapped && i >= 6;
    if (i > 0 && i !== start + length) {
      pieces.push({ text: dotted && i === 7 ? "." : ":", first: i, count: 0 });
    }
    pieces.push({ text: dotted ? `${group >> 8}.${group & 255}` : hexText(group, 1), first: i, count: 1 });
  }
  return pieces;
}

export const v6Text = (address: V6): string => v6Pieces(address).map((piece) => piece.text).join("");

// --- Networks --------------------------------------------------------------------------------------------------------------

/** The longest prefix of a family. */
export const longest = (family: Family): 32 | 128 => (family === "v6" ? 128 : 32);

/** "/24" or "24". */
export const parsePrefix = (text: string, family: Family): number | null => parseNumber(text.startsWith("/") ? text.slice(1) : text, longest(family));

export type Cidr = { family: "v4"; v4: number; prefix: number } | { family: "v6"; v6: V6; prefix: number };

/** With its prefix. The address may be any in the network. */
export function parseCidr(text: string): Cidr | null {
  const slash = text.indexOf("/");
  if (slash < 0) {
    return null;
  }
  const [address, rest] = [text.slice(0, slash), text.slice(slash + 1)];
  const v6 = parseV6(address);
  const v4 = v6 ? null : parseV4(address);
  const prefix = parseNumber(rest, longest(v6 ? "v6" : "v4"));
  if (prefix === null) {
    return null;
  }
  return v6 ? { family: "v6", v6, prefix } : v4 === null ? null : { family: "v4", v4, prefix };
}

const addressText = (cidr: Cidr): string => (cidr.family === "v6" ? v6Text(cidr.v6) : v4Text(cidr.v4));
export const cidrText = (cidr: Cidr): string => `${addressText(cidr)}/${cidr.prefix}`;

/** The first or the last address of the network. */
function endOf(cidr: Cidr, last: boolean): Cidr {
  if (cidr.family === "v4") {
    const mask = maskOf(cidr.prefix);
    return { ...cidr, v4: ((cidr.v4 & mask) | (last ? ~mask : 0)) >>> 0 };
  }
  const v6 = cidr.v6.map((group, i) => {
    const own = Math.min(Math.max(0, cidr.prefix - i * 16), 16); // Bits of this group that name the network
    const rest = 0xffff >> own;
    return (group & ~rest & 0xffff) | (last ? rest : 0);
  });
  return { ...cidr, v6 };
}

/** The first address, without the prefix. */
export const networkText = (cidr: Cidr): string => addressText(endOf(cidr, false));

/**
 * In IPv4 the first address names the network and the last one is for all in it, unless there are only one or two. In IPv6 the
 * first one is for the routers there (RFC 4291), and the last one is like any other.
 */
export function firstHostText(cidr: Cidr): string {
  const first = endOf(cidr, false);
  if (first.family === "v6") {
    return v6Text(cidr.prefix < 127 ? first.v6.map((group, i) => (i === 7 ? group | 1 : group)) : first.v6);
  }
  return v4Text(cidr.prefix < 31 ? (first.v4 | 1) >>> 0 : first.v4);
}

export function lastHostText(cidr: Cidr): string {
  const last = endOf(cidr, true);
  return last.family === "v4" && cidr.prefix < 31 ? v4Text(last.v4 - 1) : addressText(last);
}

/** Empty where there is none: IPv6, /31 and /32. */
export const broadcastText = (cidr: Cidr): string => (cidr.family === "v6" || cidr.prefix > 30 ? "" : addressText(endOf(cidr, true)));

/** IPv4 "254", IPv6 "2^64". */
export function hostCountText(cidr: Cidr): string {
  if (cidr.family === "v6") {
    return `2^${128 - cidr.prefix}`;
  }
  const all = 2 ** (32 - cidr.prefix);
  return String(cidr.prefix > 30 ? all : all - 2);
}

// --- Ports ------------------------------------------------------------------------------------------------------------------

export function parsePort(text: string, allowZero = false): number | null {
  const port = parseNumber(text, 65535);
  return port === 0 && !allowZero ? null : port;
}

const known: Readonly<Record<number, string>> = {
  21: "FTP",
  22: "SSH",
  23: "Telnet",
  25: "SMTP",
  53: "DNS",
  67: "DHCP",
  69: "TFTP",
  80: "HTTP",
  123: "NTP",
  161: "SNMP",
  443: "HTTPS",
  445: "SMB",
  514: "Syslog",
  554: "RTSP",
  631: "IPP",
  853: "DNS over TLS",
  1883: "MQTT",
  1900: "SSDP",
  3389: "RDP",
  5353: "mDNS",
  5683: "CoAP",
  5900: "VNC",
  8123: "Home Assistant",
  8883: "MQTT over TLS",
  9100: "Printer",
};
/** What a well-known port is for, or null. */
export const portName = (port: number): string | null => known[port] ?? null;

// --- MAC addresses ------------------------------------------------------------------------------------------------------------

/** Six bytes. */
export type Mac = readonly number[];

/** Six pairs of hex digits with ":" or "-" between all of them, or nothing between any. */
export function parseMac(text: string): Mac | null {
  const pairs = /^([0-9a-f]{2})([:-]?)([0-9a-f]{2})\2([0-9a-f]{2})\2([0-9a-f]{2})\2([0-9a-f]{2})\2([0-9a-f]{2})$/i.exec(text);
  return pairs && [1, 3, 4, 5, 6, 7].map((i) => Number.parseInt(pairs[i] ?? "", 16));
}
export const macText = (mac: Mac, separator = ":"): string => mac.map((byte) => hexText(byte, 2)).join(separator);
export const isMulticast = (mac: Mac): boolean => ((mac[0] ?? 0) & 1) !== 0;
/** Made up by a program, not given by a manufacturer. */
export const isLocal = (mac: Mac): boolean => ((mac[0] ?? 0) & 2) !== 0;

// --- Hosts ----------------------------------------------------------------------------------------------------------------------

export type HostKind = "none" | "name" | "v4" | "v6";

/**
 * What a text is, "none" if it is neither. A name has labels of 1 to 63 letters, digits and hyphens, no hyphen at their ends, and at
 * most 253 characters. If its last label is a number, it can only be an address: 10.0.0.256 is neither.
 */
export function hostKind(text: string): HostKind {
  if (parseV4(text) !== null) {
    return "v4";
  }
  if (parseV6(text)) {
    return "v6";
  }
  const labels = text.split(".");
  const named = text.length <= 253 && labels.every((label) => /^(?!-)[a-z0-9-]{1,63}$/i.test(label) && !label.endsWith("-"));
  return named && ![...(labels.at(-1) ?? "")].every(isDigit) ? "name" : "none";
}

// --- How strong a signal is --------------------------------------------------------------------------------------------------------

/** `none` and below is 0, `best` and above is 1. Without them they are those of Wi-Fi. */
export const signalShare = (dbm: number, none = -90, best = -30): number => Math.min(Math.max(0, (dbm - none) / Math.max(1, best - none)), 1);
/** 0 to 4. 0 only for nothing at all. */
export const signalBars = (share: number): number => (share > 0 ? Math.min(4, 1 + Math.trunc(share * 4)) : 0);
