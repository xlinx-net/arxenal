package net.arxenal.a2ui

import java.util.Locale
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

/** What Kotlin and Android have in another way than the contract. */
class ValuesTest {
    @Test
    fun numbersAreAsShortAsJavaScriptWritesThem() {
        val all = mapOf(
            21.0 to "21", 21.5 to "21.5", -0.0 to "0", 0.1 + 0.2 to "0.30000000000000004", 1e21 to "1e+21", 1e20 to "100000000000000000000", 123456789012345680000.0 to "123456789012345680000",
            1.5e-7 to "1.5e-7", 1e-6 to "0.000001", -1.25 to "-1.25", 5e-324 to "5e-324", 1.7976931348623157e308 to "1.7976931348623157e+308", 2e-3 to "0.002", 1e23 to "1e+23",
            9007199254740993.0 to "9007199254740992", 5.684341886080802e-14 to "5.684341886080802e-14", 0.1f.toDouble() to "0.10000000149011612",
        )
        for ((value, text) in all) assertEquals(text, numberText(value))
        for (value in all.keys) assertEquals(value, numberText(value).toDouble() + 0.0, 0.0)
    }

    @Test
    fun aNumberFromAComponentIsWhatItWroteAndNotWhatAFloatIs() {
        assertEquals("0.1", textOf(tidy(JsonPrimitive(0.1f))))
        assertEquals("447.74423", textOf(tidy(JsonPrimitive(447.74423f))))
        assertEquals(tidy(JsonPrimitive(21)), tidy(JsonPrimitive(21.0)))
        assertEquals(JsonNull, tidy(JsonPrimitive(Double.NaN).let { JsonPrimitive(1e400) }))
    }

    @Test
    fun objectsAsTextHaveNoSpaces() {
        val text = """{"a":[1,null,true,"\"\\\n\u0001ü😀"],"b":{"c":1.5}}"""
        assertEquals(text, textOf(tidy(json(text))))
        assertEquals("""{"a":"\ud83d"}""", textOf(json("""{"a":"\ud83d"}""")))
    }

    @Test
    fun lettersAreCodePoints() {
        assertEquals(2, lettersIn("😀😀"))
        assertTrue(isFound("^.{2}$", "😀😀"))
    }

    @Test
    fun placesInTheData() {
        val data = json("""{"a": {"b~/c": [1, 2]}}""")
        assertEquals(JsonPrimitive(2), lookUp(data, wayTo("/a//b~0~1c/1/")))
        assertNull(lookUp(data, wayTo("/a/b~0~1c/01")))
        assertEquals(listOf("x", "1"), wayTo("1", listOf("x")))
        assertEquals(listOf("x"), wayTo(".", listOf("x")))
        assertEquals("""{"a":{"b~/c":[1,null]}}""", textOf(put(data, wayTo("/a/b~0~1c/1"), JsonNull, 10)))
        assertEquals("""{"l":[null,null,3]}""", textOf(put(json("{}"), wayTo("/l/2"), JsonPrimitive(3), 10)))
        for (bad in listOf("/a~2", "/a~", "/constructor")) assertThrows(Wrong::class.java) { wayTo(bad) }
        assertThrows(Wrong::class.java) { put(json("{}"), wayTo("/l/11"), JsonPrimitive(3), 10) }
    }

    private fun works(name: String, args: String, language: Locale = Locale.ENGLISH) = textOf(Functions(language, Tables.words, A2uiLimits()).work(name, json(args), Work(1000000)))

    @Test
    fun numbersAreRoundedAsTheyAreWritten() {
        assertEquals("1.01", works("formatNumber", """{"value": 1.005, "decimals": 2}"""))
        assertEquals("-3", works("formatNumber", """{"value": -2.5, "decimals": 0}"""))
        assertEquals("100,000,000,000,000,000,000,000", works("formatNumber", """{"value": 1e23}"""))
        assertEquals("-CHF\u00A05.00", works("formatCurrency", """{"value": -5, "currency": "chf"}"""))
        assertEquals("XQZ\u00A05.00", works("formatCurrency", """{"value": 5, "currency": "XQZ"}"""))
    }

    @Test
    fun anotherLanguageHasItsOwnWay() {
        assertEquals("1.234,5", works("formatNumber", """{"value": 1234.5}""", Locale.GERMAN))
        assertEquals("1.234,50\u00A0€", works("formatCurrency", """{"value": 1234.5, "currency": "EUR"}""", Locale.GERMANY))
        assertEquals("Montag, 2. Februar", works("formatDate", """{"value": "2026-02-02", "format": "EEEE, d. MMMM"}""", Locale.GERMAN))
    }

    @Test
    fun marksOfMarkdown() {
        fun plain(text: String) = withoutMarks(text).first
        assertEquals("a b c", plain("**a *b* c**"))
        assertEquals("****", plain("****"))
        assertEquals("_a_b", plain("_a_b"))
        assertEquals("**a**", plain("`**a**`"))
        assertEquals("* a", plain("** a").drop(1))
        assertEquals(" • a", plain(" + a"))
        assertEquals("Title" to true, withoutMarks("### Title"))
        assertEquals("Title\nmore" to false, withoutMarks("### Title\nmore"))
    }
}
