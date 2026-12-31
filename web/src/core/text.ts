export const clamp = (low: number, value: number, high: number) => Math.min(Math.max(low, value), high);

/** Between the two, or `otherwise` if it isn't a number that anybody could mean: that is never taken for one of the ends. */
export const within = (low: number, value: number, high: number, otherwise: number): number => (Number.isFinite(value) ? clamp(low, value, high) : otherwise);

/** 0 to count - 1, however far `index` is. What is there already comes back as it is, also behind the point. */
export const around = (index: number, count: number) => (count <= 0 ? 0 : index >= 0 && index < count ? index : ((index % count) + count) % count);

/** With so many digits, but a whole number stays whole, however large it is. */
export const precise = (value: number, digits: number): number => (Number.isInteger(value) ? value : Number(value.toPrecision(digits)));
/** As many digits as the original's 32 bits have, so that 0.1 + 0.2 is 0.3. What is before the point is never cut. */
export const tidy = (value: number): number => precise(value, Math.abs(value) >= 1e6 && Math.abs(value) < 1e13 ? Math.floor(Math.log10(Math.abs(value))) + 3 : Math.abs(value) >= 1e13 ? 17 : 7);

/**
 * To a whole number of steps, and from the middle between two away from 0: 2.5 is 3, and -2.5 is -3. What is meant are the decimal numbers that
 * somebody wrote, so 273.15 to a tenth is 273.2, though no float is exactly that. All that is written goes by this, and so does what a value counts as.
 */
export function rounded(value: number, step: number): number {
  if (!(step > 0) || !Number.isFinite(value) || !Number.isFinite(step)) {
    return value;
  }
  const each = tidy(step);
  const steps = value / each;
  // As far as a few floats are from each other there, and never so far that somebody could mean something else
  const unsure = Math.min(1e-4 + Math.abs(steps) * 4e-7, 0.01);
  const all = Math.sign(steps) * Math.floor(Math.abs(steps) + unsure + 0.5) * each;
  return precise(all, 15) || 0; // Not -0
}

/** How many digits behind the point a step needs to be exact, up to six. Three if none are enough. */
export function digitsOf(step: number): number {
  let rest = Math.abs(step);
  for (let digits = 0; digits <= 6 && Number.isFinite(step); digits++, rest *= 10) {
    const whole = Math.round(rest);
    if (rest === 0 || (whole > 0 && Math.abs(rest - whole) <= rest * 1e-6)) {
      return digits;
    }
  }
  return Number.isFinite(step) ? 3 : 0;
}

/** What isn't a number isn't known, and is never written as if it were one. */
export const UNKNOWN = "--";
/** As exact as its step is, though not on a step of it: 482 g is that also where one goes by 5. */
export function numberText(value: number, step: number, unit = ""): string {
  if (!Number.isFinite(value)) {
    return UNKNOWN;
  }
  const digits = digitsOf(step);
  return rounded(value, Number(`1e-${digits}`)).toFixed(digits) + unitAfter(unit);
}
/** With a space before it, but for one that begins with %, °, ′ or ″: 50%, 21°C, 38 µT. */
export const unitAfter = (unit: string): string => (unit === "" || /^[%°′″]/.test(unit) ? unit : ` ${unit}`);

export function clockText(seconds: number): string {
  const all = Math.max(0, Math.trunc(seconds));
  return `${Math.trunc(all / 60)}:${String(all % 60).padStart(2, "0")}`;
}

/** The first letters of the first two words. */
export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0] ?? "")
    .join("")
    .replace(/[a-z]/g, (letter) => letter.toUpperCase());
}
