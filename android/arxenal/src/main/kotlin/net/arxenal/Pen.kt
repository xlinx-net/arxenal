package net.arxenal

import android.graphics.BlurMaskFilter
import android.graphics.Paint
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size as Area
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.ClipOp
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Paint as ComposePaint
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke as Outline
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.isSpecified
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.graphics.toArgb
import net.arxenal.math.QrCode
import net.arxenal.math.Series
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin

// A rectangle in the coordinates of a component, in dp: 0, 0 is its top left corner
internal data class Box(val x: Float, val y: Float, val w: Float, val h: Float) {
    val right: Float get() = x + w
    val bottom: Float get() = y + h
    val cx: Float get() = x + w / 2
    val cy: Float get() = y + h / 2

    fun inset(by: Float): Box = inset(by, by)

    fun inset(sides: Float, ends: Float): Box = Box(x + sides, y + ends, w - 2 * sides, h - 2 * ends)

    fun contains(px: Float, py: Float): Boolean = px >= x && px < right && py >= y && py < bottom

    companion object {
        val None = Box(0f, 0f, 0f, 0f)
    }
}

internal enum class Side { Top, Bottom, Left, Right }

// What a control is in right now. A skin says how each looks.
internal data class Now(
    val focused: Boolean = false,
    val held: Boolean = false,
    val pressed: Boolean = false,
    val disabled: Boolean = false,
)

// How one box is drawn, after the skin, the variant, the tone and the state were taken into account
internal data class Drawn(
    val fill: Color,
    // Text and icons on it
    val ink: Color,
    val line: Color,
    val border: Float,
    val pushed: Boolean = false,
    val shines: Boolean = false,
    // Has the skin's edge or shadow
    val deep: Boolean = false,
    val edge: Color = Color.Unspecified,
) {
    val filled: Boolean get() = fill.isSpecified
}

internal fun Look.drawn(theme: Theme, pushed: Boolean = false, shines: Boolean = false) = Drawn(
    fill,
    ink,
    line,
    if (line.isSpecified) theme.line else 0f,
    pushed,
    shines,
    fill.isSpecified,
    edge,
)

internal fun controlLook(theme: Theme, variant: Variant, tone: Tone, now: Now, behind: Color): Drawn {
    val looks = theme.on(behind).control(variant, tone)
    val look = if (now.disabled) looks.disabled else if (now.pressed) looks.pressed else looks.normal
    val solid = variant == Variant.Solid && !now.disabled
    return look.drawn(theme, now.pressed, solid && tone != Tone.Neutral)
        .copy(deep = look.fill.isSpecified && (variant == Variant.Solid || variant == Variant.Soft))
}

internal fun cardLook(theme: Theme, behind: Color): Drawn = theme.on(behind).card.drawn(theme)

// A corner that makes a circle of any box
internal const val CIRCLE = 100_000f

internal fun circleX(cx: Float, radius: Float, degrees: Float): Float = cx + sin(degrees * PI.toFloat() / 180) * radius

internal fun circleY(cy: Float, radius: Float, degrees: Float): Float = cy - cos(degrees * PI.toFloat() / 180) * radius

// Drawing with a theme, in dp. Every component goes through this, so a skin only has to be understood here.
// Letters that a person made large are never drawn smaller than so much of that
private const val LEAST_SCALE = 0.5f

internal class Pen(private val scope: DrawScope, val theme: Theme) {
    private val d = scope.density

    // From 0 to 1, for everything drawn from now on
    var opacity: Float = 1f

    private fun Box.corner() = Offset(x * d, y * d)

    private fun Box.area() = Area(max(0f, w * d), max(0f, h * d))

    private fun radius(box: Box, radius: Float) = CornerRadius(min(radius, min(box.w, box.h) / 2).coerceAtLeast(0f) * d)

    fun rect(box: Box, radius: Float, color: Color, percent: Int = 100) {
        if (box.w <= 0 || box.h <= 0) return
        scope.drawRoundRect(color, box.corner(), box.area(), radius(box, radius), alpha = opacity * percent / 100)
    }

    // The border lies inside the box
    fun frame(box: Box, radius: Float, color: Color, width: Float) {
        if (box.w <= 0 || box.h <= 0 || width <= 0) return
        val middle = box.inset(width / 2)
        val round = if (radius <= 0) 0f else max(0f, min(radius, min(box.w, box.h) / 2) - width / 2)
        scope.drawRoundRect(color, middle.corner(), middle.area(), CornerRadius(round * d), Outline(width * d), opacity)
    }

    // A frame of short lines just inside of the box, as many as fit, beginning and ending at a corner
    fun dashes(box: Box, color: Color, width: Float) {
        val dash = max(3f, 3 * width)
        fun along(all: Float, draw: (Float) -> Unit) {
            val count = max(1, ((all + dash) / (2 * dash)).toInt())
            for (i in 0 until count) draw(if (count > 1) (all - dash) * i / (count - 1) else 0f)
        }
        along(box.w) { at -> for (y in listOf(box.y, box.bottom - width)) rect(Box(box.x + at, y, dash, width), 0f, color) }
        along(box.h) { at -> for (x in listOf(box.x, box.right - width)) rect(Box(x, box.y + at, width, dash), 0f, color) }
    }

    fun disc(cx: Float, cy: Float, radius: Float, color: Color, percent: Int = 100) {
        if (radius > 0) scope.drawCircle(color, radius * d, Offset(cx * d, cy * d), opacity * percent / 100)
    }

    fun circle(cx: Float, cy: Float, radius: Float, width: Float, color: Color) {
        val middle = radius - width / 2
        if (middle > 0) scope.drawCircle(color, middle * d, Offset(cx * d, cy * d), opacity, Outline(width * d))
    }

    // Angles are degrees clockwise from the top. The radius is that of the outer edge.
    fun arc(cx: Float, cy: Float, radius: Float, width: Float, from: Float, to: Float, color: Color, roundEnds: Boolean) {
        if (to - from < 0.5f || radius <= 0) return
        if (to - from >= 359.5f) return circle(cx, cy, radius, width, color)
        val r = radius - width / 2
        scope.drawArc(
            color,
            from - 90,
            to - from,
            useCenter = false,
            topLeft = Offset((cx - r) * d, (cy - r) * d),
            size = Area(2 * r * d, 2 * r * d),
            alpha = opacity,
            style = Outline(width * d, cap = if (roundEnds) StrokeCap.Round else StrokeCap.Butt),
        )
    }

    fun line(x0: Float, y0: Float, x1: Float, y1: Float, width: Float, color: Color, roundEnds: Boolean = true) {
        val cap = if (roundEnds) StrokeCap.Round else StrokeCap.Butt
        scope.drawLine(color, Offset(x0 * d, y0 * d), Offset(x1 * d, y1 * d), width * d, cap, alpha = opacity)
    }

    // One way through all of these, so that lines and gaps go on from one to the next: so much line, so much of nothing, and so on. Without lengths it has no gaps
    fun way(points: List<Pair<Float, Float>>, width: Float, color: Color, lengths: List<Float> = emptyList()) {
        if (points.size < 2) return
        val path = Path().apply { points.forEachIndexed { i, (x, y) -> if (i == 0) moveTo(x * d, y * d) else lineTo(x * d, y * d) } }
        val gaps = if (lengths.isEmpty()) null else PathEffect.dashPathEffect(FloatArray(lengths.size) { max(0.01f, lengths[it] * d) })
        scope.drawPath(path, color, opacity, Outline(width * d, cap = if (gaps == null) StrokeCap.Round else StrokeCap.Butt, join = StrokeJoin.Round, pathEffect = gaps))
    }

    // A point of a line, in its shape. A ring shows what is behind it
    fun dot(shape: Series.Dot, x: Float, y: Float, radius: Float, color: Color, behind: Color) {
        when (shape) {
            Series.Dot.Disc -> disc(x, y, radius, color)
            Series.Dot.Square -> rect(Box(x - radius, y - radius, 2 * radius, 2 * radius), 0f, color)
            Series.Dot.Triangle -> shape(listOf(x to y - radius - 1, x + radius + 1 to y + radius, x - radius - 1 to y + radius), color)
            Series.Dot.Ring -> {
                disc(x, y, radius, behind)
                circle(x, y, radius, max(1f, radius / 2), color)
            }
        }
    }

    // What is drawn in here is one thing that is seen through, so that nothing in it shows through anything else in it. The box says where it is, with room for what goes beyond
    inline fun faintly(box: Box, share: Float, draw: () -> Unit) {
        val canvas = scope.drawContext.canvas
        val around = box.inset(-theme.px(40))
        canvas.saveLayer(Rect(around.x * d, around.y * d, around.right * d, around.bottom * d), ComposePaint().apply { alpha = share })
        draw()
        canvas.restore()
    }

    // What is drawn in here is cut at the edge of the box
    inline fun within(box: Box, draw: () -> Unit) {
        val canvas = scope.drawContext.canvas
        canvas.save()
        canvas.clipRect(box.x * d, box.y * d, box.right * d, box.bottom * d)
        draw()
        canvas.restore()
    }

    // With Compose itself
    fun draw(draw: DrawScope.() -> Unit) = scope.draw()

    // The same from another corner
    fun from(x: Float, y: Float, draw: Pen.() -> Unit) {
        scope.translate(x * d, y * d) { Pen(this, theme).also { it.opacity = opacity }.draw() }
    }

    // Turned clockwise around a point, by degrees
    fun turned(cx: Float, cy: Float, degrees: Float, draw: Pen.() -> Unit) {
        if (degrees == 0f) return draw()
        scope.rotate(degrees, Offset(cx * d, cy * d)) { Pen(this, theme).also { it.opacity = opacity }.draw() }
    }

    // A shape of curves, given in shares of a size around a middle. Each step is the end of a line, or two points and the end of a curve
    fun curves(cx: Float, cy: Float, size: Float, steps: List<FloatArray>, color: Color) {
        fun x(at: Float) = (cx + at * size) * d
        fun y(at: Float) = (cy + at * size) * d
        val path = Path()
        steps.forEachIndexed { i, one ->
            when {
                i == 0 -> path.moveTo(x(one[0]), y(one[1]))
                one.size == 2 -> path.lineTo(x(one[0]), y(one[1]))
                else -> path.cubicTo(x(one[0]), y(one[1]), x(one[2]), y(one[3]), x(one[4]), y(one[5]))
            }
        }
        path.close()
        scope.drawPath(path, color, opacity)
    }

    // A small triangle on the edge of a box, half as wide as `size` to each side
    fun tip(x: Float, y: Float, size: Float, high: Float, color: Color) {
        val path = Path().apply {
            moveTo((x - size) * d, y * d)
            lineTo((x + size) * d, y * d)
            lineTo(x * d, (y + high) * d)
            close()
        }
        scope.drawPath(path, color, opacity)
    }

    // In whole pixels, or the edges blur. Dark ones beside each other in one go
    fun dots(code: QrCode, side: Float) {
        val each = max(1f, floor(side * d / (code.size + 8)))
        val from = floor((side * d - each * code.size) / 2)
        for (y in 0 until code.size) {
            var x = 0
            while (x < code.size) {
                var run = 0
                while (code.at(x + run, y)) run++
                if (run > 0) scope.drawRect(Color.Black, Offset(from + x * each, from + y * each), Area(run * each, each), opacity)
                x += run + 1
            }
        }
    }

    // What is between a line and the bottom of a chart
    fun below(line: List<Pair<Float, Float>>, bottom: Float, color: Color) {
        if (line.size < 2) return
        val path = Path().apply {
            moveTo(line.first().first * d, bottom * d)
            for ((x, y) in line) lineTo(x * d, y * d)
            lineTo(line.last().first * d, bottom * d)
            close()
        }
        scope.drawPath(path, color, opacity)
    }

    // A shape with these corners
    fun shape(corners: List<Pair<Float, Float>>, color: Color) {
        val path = Path().apply {
            corners.forEachIndexed { i, (x, y) -> if (i == 0) moveTo(x * d, y * d) else lineTo(x * d, y * d) }
            close()
        }
        scope.drawPath(path, color, opacity)
    }

    // What is drawn in here is cut at the edge of a circle
    fun withinCircle(cx: Float, cy: Float, radius: Float, draw: () -> Unit) {
        val circle = Path().apply { addOval(Rect(Offset(cx * d, cy * d), radius * d)) }
        scope.clipPath(circle) { draw() }
    }

    // From the colour at this side to nothing
    fun fade(box: Box, color: Color, from: Side) {
        val clear = color.copy(alpha = 0f)
        val brush = when (from) {
            Side.Top -> Brush.verticalGradient(listOf(color, clear), box.y * d, box.bottom * d)
            Side.Bottom -> Brush.verticalGradient(listOf(clear, color), box.y * d, box.bottom * d)
            Side.Left -> Brush.horizontalGradient(listOf(color, clear), box.x * d, box.right * d)
            Side.Right -> Brush.horizontalGradient(listOf(clear, color), box.x * d, box.right * d)
        }
        scope.drawRect(brush, box.corner(), box.area(), opacity)
    }

    // Colours at equal distances along a box with round corners. Upright, they go from the bottom.
    fun blend(box: Box, radius: Float, colors: List<Color>, upright: Boolean) {
        if (box.w <= 0 || box.h <= 0) return
        val brush = if (upright) {
            Brush.verticalGradient(colors.reversed(), box.y * d, box.bottom * d)
        } else {
            Brush.horizontalGradient(colors, box.x * d, box.right * d)
        }
        scope.drawRoundRect(brush, box.corner(), box.area(), radius(box, radius), alpha = opacity)
    }

    // Colours at their places along a box with round corners, from 0 to 1
    fun blend(box: Box, radius: Float, stops: List<Pair<Float, Color>>) {
        if (box.w <= 0 || box.h <= 0) return
        val brush = Brush.horizontalGradient(*stops.toTypedArray(), startX = box.x * d, endX = box.right * d)
        scope.drawRoundRect(brush, box.corner(), box.area(), radius(box, radius), alpha = opacity)
    }

    // Behind what may be transparent
    fun chequers(box: Box, radius: Float, each: Float, colors: List<Color> = CHEQUERS) {
        rect(box, radius, colors[0])
        val clip = Path().apply { addRoundRect(RoundRect(Rect(box.corner(), box.area()), radius(box, radius))) }
        scope.clipPath(clip) {
            for (row in 0..(box.h / each).toInt()) {
                for (column in (row % 2)..(box.w / each).toInt() step 2) {
                    drawRect(colors[1], Offset((box.x + column * each) * d, (box.y + row * each) * d), Area(each * d, each * d), opacity)
                }
            }
        }
    }

    // One line, its capitals in the middle of the box, cut if it is too long
    fun text(face: Face, text: String, box: Box, align: Align, color: Color) {
        if (text.isEmpty() || box.w <= 0) return
        val shown = face.fit(text, box.w)
        if (shown.isEmpty()) return
        val left = when (align) {
            Align.Left -> box.x
            Align.Right -> box.right - face.width(shown)
            Align.Center -> box.x + (box.w - face.width(shown)) / 2
        }
        with(face) { scope.write(shown, left, box.cy + cap / 2, color, opacity) }
    }

    // The same for a value, which isn't one any more with its end cut off: where letters are large it is drawn smaller
    fun whole(face: Face, text: String, box: Box, align: Align, color: Color) {
        val wide = face.width(text)
        if (box.w <= 0 || wide <= box.w + 1) return text(face, text, box, align, color)
        val by = max(box.w / wide, LEAST_SCALE)
        val x = when (align) {
            Align.Left -> box.x
            Align.Right -> box.right
            Align.Center -> box.cx
        }
        val room = box.w / by
        val from = x - (x - box.x) / by
        scope.scale(by, Offset(x * d, box.cy * d)) { Pen(this, theme).also { it.opacity = opacity }.text(face, text, box.copy(x = from, w = room), align, color) }
    }

    // The same around a point, no wider and with capitals no higher than this
    fun within(face: Face, text: String, cx: Float, cy: Float, wide: Float, high: Float, color: Color) {
        val room = face.width(text) + 1
        val by = min(1f, min(wide / room, high / face.cap))
        scope.scale(by, Offset(cx * d, cy * d)) {
            Pen(this, theme).also { it.opacity = opacity }.text(face, text, Box(cx - room, cy - face.cap / 2, 2 * room, face.cap), Align.Center, color)
        }
    }

    // Lines from wrap(), from the top of the box
    fun lines(face: Face, lines: List<String>, box: Box, align: Align, color: Color) {
        lines.forEachIndexed { i, line -> text(face, line, Box(box.x, box.y + i * face.line, box.w, face.cap), align, color) }
    }

    // Scaled to fill the box, from its middle
    fun picture(picture: Painter, box: Box, radius: Float) {
        val area = box.area()
        val own = picture.intrinsicSize
        val known = own.isSpecifiedAndSolid()
        val by = if (known) max(area.width / own.width, area.height / own.height) else 1f
        val size = if (known) Area(own.width * by, own.height * by) else area
        val clip = Path().apply { addRoundRect(RoundRect(Rect(box.corner(), area), radius(box, radius))) }
        scope.clipPath(clip) {
            translate(box.x * d + (area.width - size.width) / 2, box.y * d + (area.height - size.height) / 2) {
                with(picture) { draw(size, opacity) }
            }
        }
    }

    private fun Area.isSpecifiedAndSolid() = this != Area.Unspecified && width.isFinite() && height.isFinite() && !isEmpty()

    fun icon(icon: Icon, cx: Float, cy: Float, size: Float, color: Color, weight: Float = 1f) {
        val thin = (if (theme.tiny) 1f else max(1f, theme.stroke)) * weight * if (size > theme.px(52)) 1.6f else 1f
        val each = size / ICON_GRID
        fun x(at: Int) = cx + (at - ICON_GRID / 2) * each
        fun y(at: Int) = cy + (at - ICON_GRID / 2) * each
        for (one in icon.strokes) {
            when (one) {
                is Stroke.Line -> {
                    val width = if (one.wide) max(2f, ICON_WIDE * each) else thin
                    val at = one.points
                    for (i in 2 until at.size step 2) line(x(at[i - 2]), y(at[i - 1]), x(at[i]), y(at[i + 1]), width, color)
                }
                is Stroke.Arc -> {
                    val radius = one.radius * each + thin / 2
                    arc(x(one.x), y(one.y), radius, thin, one.from.toFloat(), one.to.toFloat(), color, true)
                }
                is Stroke.Dot -> disc(x(one.x), y(one.y), max(0.75f, one.radius * each), color)
            }
        }
    }

    // Light or shade around a box
    private fun glow(box: Box, radius: Float, color: Color, spread: Float, percent: Int) {
        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = color.copy(alpha = opacity * percent / 100).toArgb()
            maskFilter = BlurMaskFilter(max(0.5f, spread * d / 2), BlurMaskFilter.Blur.NORMAL)
        }
        val round = radius(box, radius)
        scope.drawIntoCanvas {
            it.nativeCanvas.drawRoundRect(box.x * d, box.y * d, box.right * d, box.bottom * d, round.x, round.y, paint)
        }
    }

    // Returns where the content goes: a pushed box moves
    fun box(box: Box, radius: Float, look: Drawn): Box {
        val edge = if (look.deep && look.edge.isSpecified) theme.edge else 0f
        val lowered = edge > 0 && look.filled && look.pushed
        val face = Box(box.x, box.y + if (lowered) edge else 0f, box.w, box.h - edge)
        if (edge > 0 && look.filled) {
            rect(box, radius, look.edge)
        }
        if (look.filled) {
            val shade = theme.skin.anywhere.shade
            // One of its own colour shines, and any other is a shadow
            val own = shade?.color?.isSpecified == false
            if (shade != null && opacity == 1f && (if (own) look.shines else look.deep && !look.pushed)) {
                val under = face.copy(y = face.y + theme.px(shade.down))
                glow(under, radius, if (own) look.fill else shade.color, theme.px(shade.width), shade.percent)
            }
            rect(face, radius, look.fill)
        }
        if (look.border > 0) frame(face, radius, look.line, look.border)
        return face
    }

    // Fractions. From the bottom if it is higher than wide.
    fun track(box: Box, start: Float, end: Float, color: Color) {
        val from = start.coerceIn(0f, 1f)
        val to = end.coerceIn(from, 1f)
        val empty = theme.skin.trackEmpty
        val upright = box.h > box.w
        val long = if (upright) box.h else box.w
        val across = if (upright) box.w else box.h
        fun part(a: Float, b: Float) =
            if (upright) Box(box.x, box.bottom - b * box.h, box.w, (b - a) * box.h) else Box(box.x + a * box.w, box.y, (b - a) * box.w, box.h)
        when (theme.skin.track) {
            Track.Segments -> {
                val step = if (theme.tiny) 4f else max(3f, theme.px(12))
                val count = max(1, ((long + step / 3) / step).toInt())
                for (i in 0 until count) {
                    val middle = (i + 0.5f) / count
                    val cell = part(i.toFloat() / count, (i + 1f) / count)
                    val lit = if (upright) cell.copy(h = cell.h - step / 3) else cell.copy(w = cell.w - step / 3)
                    rect(lit, 1f, if (middle in from..to) color else empty)
                }
            }
            Track.Hatched -> {
                frame(box, 0f, theme.colors.outline, if (theme.tiny) 1f else theme.px(2))
                rect(part(from, to), 0f, color)
            }
            else -> {
                val radius = if (theme.skin.controlRound >= 30) across / 2 else 1f
                rect(box, radius, empty)
                val lit = part(from, to)
                // Never smaller than its round end
                rect(if (to > from && (to - from) * long < across && from <= 0) part(0f, min(1f, across / long)) else lit, radius, color)
            }
        }
    }

    fun arcTrack(cx: Float, cy: Float, radius: Float, width: Float, start: Float, sweep: Float, begin: Float, end: Float, color: Color) {
        val from = begin.coerceIn(0f, 1f)
        val to = end.coerceIn(from, 1f)
        fun across(angle: Float, thick: Float, ink: Color) = line(
            circleX(cx, radius, angle),
            circleY(cy, radius, angle),
            circleX(cx, radius - width, angle),
            circleY(cy, radius - width, angle),
            thick,
            ink,
            false,
        )
        when (theme.skin.track) {
            Track.Segments -> {
                val around = 2 * PI.toFloat() * radius * sweep / 360
                val count = max(6, (around / if (theme.tiny) 5f else theme.px(13)).toInt())
                for (i in 0..count - if (sweep >= 360) 1 else 0) {
                    val at = i.toFloat() / count
                    val lit = to > from && at >= from - 0.001f && at <= to + 0.001f
                    across(start + sweep * at, if (theme.tiny) 2f else theme.px(7), if (lit) color else theme.skin.trackEmpty)
                }
            }
            Track.Hatched -> {
                val stroke = if (theme.tiny) 1f else theme.px(2)
                arc(cx, cy, radius, stroke, start, start + sweep, color, false)
                arc(cx, cy, radius - width + stroke, stroke, start, start + sweep, color, false)
                if (sweep < 360) {
                    across(start, stroke, color)
                    across(start + sweep, stroke, color)
                }
                arc(cx, cy, radius, width, start + sweep * from, start + sweep * to, color, false)
            }
            else -> {
                val round = theme.skin.controlRound >= 30
                arc(cx, cy, radius, width, start, start + sweep, theme.skin.trackEmpty, round)
                arc(cx, cy, radius, width, start + sweep * from, start + sweep * to, color, round)
            }
        }
    }

    fun thumb(cx: Float, cy: Float, size: Float, color: Color) {
        val half = size / 2
        val colors = theme.colors
        when (theme.skin.thumb) {
            Thumb.Round -> {
                theme.skin.anywhere.thumbShade?.let { disc(cx, cy + theme.px(it.down), half, it.color, it.percent) }
                disc(cx, cy, half, Color.White)
                if (theme.skin.surface == Surface.Chunky) disc(cx, cy, half / 3, color)
            }
            Thumb.Ring -> {
                disc(cx, cy, half, color)
                disc(cx, cy, half - max(2f, theme.px(5)), colors.surface.color)
            }
            Thumb.Bar -> {
                val thick = max(3f, size / 3)
                val ink = if (theme.skin.surface == Surface.Glow) colors.focus else colors.background.on
                rect(Box(cx - thick / 2, cy - half, thick, size), theme.px(2), ink)
            }
            Thumb.Square -> {
                val thick = max(5f, size * 2 / 3)
                val block = Box(cx - thick / 2, cy - half, thick, size)
                rect(block, 0f, colors.background.color)
                rect(block.inset(theme.line), 0f, colors.background.on)
                if (!theme.tiny) rect(block.inset(2 * theme.line), 0f, colors.background.color)
            }
        }
    }

    // `turn` goes from 0 to 1 once around
    fun spinner(cx: Float, cy: Float, radius: Float, color: Color, turn: Float) {
        val width = max(1f, radius / if (theme.skin.surface == Surface.Chunky) 3 else 5)
        if (theme.skin.track == Track.Segments || theme.skin.oneBit) { // Steps, as in a terminal
            val now = (turn * 8).toInt() and 7
            val before = opacity
            for (i in 0 until 8) {
                val age = (now - i + 8) and 7
                opacity = if (theme.skin.oneBit) (if (age > 4) 0f else before) else before * (100 - age * 11) / 100
                val angle = i * 45f
                line(
                    circleX(cx, radius, angle),
                    circleY(cy, radius, angle),
                    circleX(cx, radius * 0.55f, angle),
                    circleY(cy, radius * 0.55f, angle),
                    width,
                    color,
                    false,
                )
            }
            opacity = before
            return
        }
        arc(cx, cy, radius, width, turn * 360, turn * 360 + 270, color, theme.skin.controlRound >= 30)
    }

    fun focus(box: Box, radius: Float, held: Boolean) {
        val color = theme.colors.focus
        val tiny = theme.tiny
        val gap = if (tiny) Sizes.TINY_FOCUS_GAP else theme.metrics.px(Sizes.FOCUS_GAP)
        val width = if (tiny) {
            if (held) Sizes.TINY_FOCUS_WIDTH_HELD else Sizes.TINY_FOCUS_WIDTH
        } else {
            theme.metrics.px(if (held) Sizes.FOCUS_WIDTH_HELD else Sizes.FOCUS_WIDTH)
        }
        val around = box.inset(-gap - width)
        val round = if (radius > 0) min(radius, min(box.w, box.h) / 2) + gap + width else 0f
        when (theme.skin.states.focus) {
            FocusMark.Ring -> frame(around, round, color, width)
            FocusMark.Glow -> {
                val glow = theme.skin.anywhere.focusGlow ?: return frame(around, round, color, width)
                val line = if (tiny) width else theme.px(if (held) glow.lineHeld else glow.line)
                val hole = Path().apply { addRoundRect(RoundRect(Rect(around.corner(), around.area()), radius(around, round))) }
                val spread = theme.px(if (held) glow.widthHeld else glow.width)
                scope.clipPath(hole, ClipOp.Difference) { // Not over what is in it
                    glow(around, round, glow.color, spread, if (held) glow.percentHeld else glow.percent)
                }
                frame(around, round, color, line)
            }
            FocusMark.Corners -> {
                val thick = if (tiny) 1f else theme.px(3)
                if (held) return frame(around, 0f, color, thick)
                val arm = min(min(around.w, around.h) / 3, if (tiny) 4f else theme.px(16))
                for (x in listOf(around.x, around.right - arm)) {
                    for (y in listOf(around.y, around.bottom - thick)) rect(Box(x, y, arm, thick), 0f, color)
                }
                for (x in listOf(around.x, around.right - thick)) {
                    for (y in listOf(around.y, around.bottom - arm)) rect(Box(x, y, thick, arm), 0f, color)
                }
            }
        }
    }

    // For disabled things on displays of one bit
    fun veil(box: Box) {
        val step = if (theme.tiny) 1f else 2f
        if (box.h < 4 * step && box.w > box.h) { // Lines along something so low would leave it as it is, or take it away
            for (i in 0 until (box.w / step / 2).roundToInt()) rect(Box(box.x + 2 * i * step, box.y, step, box.h), 0f, theme.colors.background.color)
            return
        }
        for (i in 0 until (box.h / step / 2).roundToInt()) {
            rect(Box(box.x, box.y + 2 * i * step, box.w, step), 0f, theme.colors.background.color)
        }
    }
}
