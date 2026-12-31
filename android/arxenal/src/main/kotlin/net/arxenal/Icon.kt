package net.arxenal

import androidx.compose.runtime.Immutable

/** A small picture made of strokes, drawn with the stroke of the skin at any size. The kit has those of [Icons]. */
@Immutable
public class Icon internal constructor(
    /** What it is called in data, such as `chevron_right`. */
    public val name: String,
    internal vararg val strokes: Stroke,
) {
    override fun toString(): String = "Icon($name)"
}

// On a square with a side of ICON_GRID
internal sealed interface Stroke {
    // Points x, y joined by lines. A wide one fills a shape.
    class Line(val wide: Boolean, vararg val points: Int) : Stroke

    // Degrees clockwise from the top
    class Arc(val x: Int, val y: Int, val radius: Int, val from: Int, val to: Int) : Stroke

    class Dot(val x: Int, val y: Int, val radius: Int) : Stroke
}
