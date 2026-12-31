package net.arxenal.math

/** Short texts, each once. As one text they have commas between them, so none can have one in it. */
public class TagParts(
    private val most: Int = 0,
    maxLength: Int = 0,
    private val required: Boolean = false,
) : Parts<List<String>>() {
    /** How many letters one can have. */
    public val longest: Int = if (maxLength > 0) maxLength else 40

    override val start: List<String> get() = emptyList()

    /** What is between the commas, without spaces around it. */
    public fun split(text: String): List<String> = text.split(',').map { it.trim(' ') }.let { if (it.size == 1 && it[0].isEmpty()) emptyList() else it }

    /** Why these won't do, but for that there have to be some. */
    public fun whyNot(tags: List<String>): String? {
        val seen = mutableSetOf<String>()
        for (one in tags) {
            when {
                one.isEmpty() || ',' in one || !Letters.isText(one) -> return "not_text"
                Letters.count(one) > longest -> return "too_long"
                !seen.add(Letters.upper(one)) -> return "already_there"
            }
        }
        return if (most > 0 && tags.size > most) "too_many" else null
    }

    override fun read(text: String): List<String>? = if (Letters.isText(text)) split(text) else null

    // Also those that won't do, as long as they are texts
    override fun hold(text: String): List<String>? = read(text)?.filter(String::isNotEmpty)

    override fun write(value: List<String>): String = value.joinToString()

    override fun whyNot(text: String): String? = problem(split(text))

    override fun problem(value: List<String>): String? = whyNot(value) ?: if (required && value.isEmpty()) "required" else null

    // And the place for another
    override fun count(value: List<String>): Int = value.size + 1

    override fun turned(value: List<String>, part: Int, steps: Int, place: Int): List<String> = value

    override fun entered(value: List<String>, part: Int, typed: String): List<String>? = null
}
