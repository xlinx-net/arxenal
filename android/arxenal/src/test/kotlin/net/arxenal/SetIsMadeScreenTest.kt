package net.arxenal

import androidx.compose.ui.test.junit4.v2.createComposeRule
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * What is set is what would be made, with any value and to every pixel (285). Each component of the pages with each number, switch and choice at others, also those that nobody had said, with each option taken away and each list empty. After each of these, and after it is
 * as it was again, it is the same as one that is made anew: what others are offered, what is read out, how large it is, and what is drawn. `-Parxenal.only=slider` does one alone, and `-Parxenal.look=<folder>` puts the pictures there that differ, each beside what it should be.
 */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SetIsMadeScreenTest {
    @get:Rule
    val rule = createComposeRule()

    @Test
    fun whatIsSetIsWhatWouldBeMade() {
        val screen = Screens(rule)
        screen.show()
        val tally = Tally("set as it would be made, drawn")
        val only = System.getProperty("arxenal.only")
        val all = Others.longest()
        var ways = 0
        for ((name, whole) in all) {
            if (only != null && name !in only.split(',')) continue
            val entry = JsonObject(whole - "children" - "pages")
            val less = (entry.keys - "component" - "id").flatMap { key ->
                listOf("without $key" to JsonObject(entry - key)) + if ((entry.getValue(key) as? JsonArray).isNullOrEmpty()) emptyList() else listOf("with an empty $key" to JsonObject(entry + (key to JsonArray(emptyList()))))
            }
            screen.put(Shown(entry))
            val before = screen.look()
            for ((what, other) in less + Others.of(entry)) {
                if (runCatching { Blueprint.of(other) }.isFailure) continue // It has to be there, or can't be that
                if (name == "toast" && "with ms" in what) continue // It is gone by the time that a new one comes
                ways++
                val wrong = mutableListOf<String>()
                try {
                    screen.put(Shown(other))
                    val made = screen.look()
                    val now = screen.put(Shown(entry))
                    rule.runOnIdle { now.data = other }
                    screen.look().apart(made)?.let { wrong += "$what: $it" }
                    rule.runOnIdle { now.data = entry }
                    // Where the dial went as it opened is a person's, and what was in view as a whole was read
                    if (name == "chooser" && what == "without list" || name == "read_first" && what == "with height 100000") Unit else screen.look().apart(before)?.let { wrong += "$what, and as it was: $it" }
                } catch (e: Throwable) {
                    throw AssertionError("$name $what: $other", e)
                }
                tally.check(name, wrong)
            }
        }
        println("${all.size} components in $ways ways")
        assertTrue("$ways", only != null || all.size == Blueprint.names.size && ways > 4000)
        tally.done()
    }
}
