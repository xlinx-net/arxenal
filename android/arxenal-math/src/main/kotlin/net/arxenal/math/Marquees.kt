package net.arxenal.math

/** Words that are too long for their place and go by. Where they are follows from a clock, and nothing follows from where they are. */
public object Marquees {
    /** So many milliseconds they rest at their beginning. */
    public const val REST: Int = 2000

    /**
     * How far they have gone to the left, [after] so many milliseconds. They rest, go on until the same words, which follow after a [gap], are where they
     * began, and begin again. [words], [gap] and what comes of it are pixels, and [each] is pixels in a second.
     */
    public fun goneBy(after: Long, words: Int, gap: Int, each: Int): Int {
        val way = words.toLong() + gap
        if (after <= 0 || way <= 0 || each <= 0) return 0
        val lasts = (way * 1000 + each - 1) / each
        val now = after % (REST + lasts) - REST
        return if (now <= 0) 0 else (now * each / 1000).toInt()
    }
}
