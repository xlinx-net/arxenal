package net.arxenal.a2ui

import kotlinx.serialization.json.JsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class PatternTest {
    private fun isBad(pattern: String) = try {
        isFound(pattern, "")
        false
    } catch (_: BadPattern) {
        true
    }

    @Test
    fun everyPatternOfTheCatalogue() {
        val file = Catalogue.read("a2ui/cases/patterns.json")
        val wrong = mutableListOf<String>()
        val all = file.records("patterns")
        for (one in all) {
            val pattern = one.text("pattern")
            for ((name, wanted) in listOf("found" to true, "not_found" to false)) {
                one[name].all.mapNotNull { it.asText }.filter { isFound(pattern, it) != wanted }.forEach { wrong += "$pattern in $it isn't $wanted" }
            }
        }
        tally("a2ui patterns", all.size, wrong)
        // How much each takes, to the last one
        val works = all.flatMap { one ->
            listOf("found", "not_found").flatMap { name ->
                val texts = one[name].all.mapNotNull { it.asText }
                val counts = (one["work"] as JsonObject)[name].all.map { it.asNumber!!.toInt() }
                assertEquals(one.text("pattern"), texts.size, counts.size)
                texts.zip(counts).map { (text, count) -> Triple(one.text("pattern"), text, count) }
            }
        }
        val off = works.mapNotNull { (pattern, text, count) ->
            val took = MOST - Room(work = MOST).also { isFound(pattern, text, it) }.work
            // As much as that is enough, and one less isn't
            val enough = runCatching { isFound(pattern, text, Room(work = count)) }.isSuccess
            val less = Room(work = count - 1).let { room -> runCatching { isFound(pattern, text, room) }.exceptionOrNull() is BadPattern && room.work == 0 }
            if (took == count && enough && less) null else "$pattern in $text takes $count, and here $took, $enough, $less"
        }
        tally("a2ui work of patterns", works.size, off)
        val none = file["none"].all.mapNotNull { it.asText }
        tally("a2ui patterns that can't be read", none.size, none.filterNot(::isBad))
    }

    // How long it takes follows from how many steps it has, so that is what is looked at, and not a clock
    @Test
    fun whatLooksAheadCountsAsWell() {
        assertTrue(isBad("(?=a{4000})(?=a{4000})a"))
        assertFalse(isBad("(?=a{2000})(?=a{2000})a"))
        assertTrue(isFound("^(?:(?=.*b)a){3}", "aaab"))
        assertThrows(BadPattern::class.java) { isFound("a{4999999999}", "") }
    }

    // The one for its end is among them
    @Test
    fun fiveThousandStepsAndNoMore() {
        assertFalse(isBad("a{4999}"))
        assertTrue(isBad("a{5000}"))
        assertTrue(isBad("(?=a{2498})a{2500}b"))
        assertFalse(isBad("(?=a{2498})a{2499}b"))
        assertFalse(isBad("(?:(?=a{2498})a){2}"))
    }

    // How much is done is counted, and no clock is asked
    @Test
    fun howMuchIsDoneHasAnEnd() {
        fun left(pattern: String, text: String, work: Int = 1_000_000) = Room(work = work).also { isFound(pattern, text, it) }.work
        val long = "a".repeat(4096)
        assertThrows(BadPattern::class.java) { isFound("(?:a?){2000}b", long) }
        assertThrows(BadPattern::class.java) { isFound("(?=(?:a?){2000}b)a", long + "b") } // What looks ahead as well
        assertTrue(left(".*b", long) > 900_000)
        // For a class as many as are written in it, at each letter
        val one = 1_000_000 - left("[a]b", long)
        val many = 1_000_000 - left("[${"xyz".repeat(80)}]b", long)
        assertEquals(239 * 4096, many - (1_000_000 - left("[x]b", long)))
        assertEquals(one, 1_000_000 - left("ab", long))
        assertThrows(BadPattern::class.java) { isFound("a", "b", Room(work = 1)) }
        // One that can't be read, or is too long once it is written out, has taken nothing. Also if something that looks ahead stands before that
        for (bad in listOf("a{5000}", "(?=.*b)a{4998}", "a(", "(?=.*b)(")) assertEquals(bad, 100, Room(work = 100).also { assertThrows(BadPattern::class.java) { isFound(bad, long, it) } }.work)
    }

    @Test
    fun nothingManyTimesIsNothing() {
        assertTrue(isFound("^(?:(?:(?:){5000}){5000}){5000}$", ""))
        assertFalse(isFound("^(?:(?:(?:){5000}){5000}){5000}$", "a"))
        assertEquals(true, isFound("(a*)*b", "a".repeat(4000) + "b"))
    }

    private companion object {
        const val MOST = 1_000_000
    }
}
