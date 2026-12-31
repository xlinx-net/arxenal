package net.arxenal.a2ui

import androidx.compose.runtime.Immutable

/** How much an agent can show, so that everything has an end. What is beyond isn't shown or taken, and the agent is told. The defaults are those of all platforms: say lower ones for a small device. */
@Immutable
public data class A2uiLimits(
    /** Surfaces at a time. */
    val surfaces: Int = 16,
    /** Components that a surface keeps, also those that aren't shown. */
    val components: Int = 1000,
    /** Components that a surface shows, with those made from lists. */
    val drawn: Int = 1000,
    /** How deep components are in each other, and calls. */
    val depth: Int = 50,
    /** Things in a list of texts or records. */
    val items: Int = 1000,
    /** Letters of a text. */
    val text: Int = 10_000,
    /** Values in the data of a surface. */
    val values: Int = 20_000,
    /** How deep a message is, and the data. */
    val messageDepth: Int = 100,
    /** Values in a message. */
    val messageValues: Int = 100_000,
    /** The highest place in a list of the data. */
    val index: Int = 10_000,
    /** Errors that go out for one message, and as many for what can't be shown. */
    val errors: Int = 20,
    /** Letters of a pattern. */
    val pattern: Int = 256,
    /** Letters of a text that a pattern is looked for in. */
    val matched: Int = 4096,
    /** Steps of a pattern once its counts are written out, the one for its end among them. */
    val patternSteps: Int = 5000,
    /** How much is done to look for one pattern in one text: each step that is laid or come to is one, and for a class as many as it has parts. */
    val patternWork: Int = 1_000_000,
    /** How much for all patterns together in one drawing of a surface, and as much for what a person does before that. Those that go by what a person typed have as much of their own. */
    val patternsWork: Int = 2_000_000,
)
