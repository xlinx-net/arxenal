package net.arxenal

import android.content.Context
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Typeface
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.createFontFamilyResolver
import androidx.compose.ui.text.intl.LocaleList
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.sp

/**
 * What names are measured with before there is anything on the screen: a skin, the sizes of a screen, and the letters in the size that a person has set. An app has all of these before it shows anything, so it can ask whether the names of a
 * choice [fit][fits] without a stage, for a screen that isn't there yet, and for one that isn't this one. What it says is what a stage with the same says, as both make their letters with the same lines of code.
 *
 * It remembers what it has measured, so keep one for as long as nothing of it is another. Use one of them on one thread at a time, whichever that is. In a composition inside of an [ArxStage] there is [LocalStage] for the same, which is asked
 * again by itself.
 */
public class Measurer(
    /** How everything looks: how round and how high controls are goes into what fits. */
    public val skin: Skin,
    /** The screen, or the part of a page, as the stage has it: see [Metrics.page]. */
    public val metrics: Metrics,
    /** The letters, as the stage has them. */
    public val fonts: Fonts,
    /** How many pixels there are for a dp, and how large the person wants letters: [Density.fontScale]. */
    public val density: Density,
    resolver: FontFamily.Resolver,
    // Of two fonts for one letter it says which
    locales: LocaleList = LocaleList(java.util.Locale.getDefault().toLanguageTag()),
) {
    /**
     * With what the system has for this [context]: its fonts, and the size of letters that the person has set for the device.
     *
     * @param density another one than that, such as `Density(2.75f, fontScale = 1.5f)`.
     */
    public constructor(context: Context, skin: Skin, metrics: Metrics, fonts: Fonts = Fonts(), density: Density = Density(context)) :
        this(skin, metrics, fonts, density, createFontFamilyResolver(context), LocaleList(context.resources.configuration.locales.toLanguageTags()))

    internal val theme: Theme by lazy(LazyThreadSafetyMode.NONE) {
        fun of(family: FontFamily) = facesOf(family, metrics, TextMeasurer(resolver, locales, density, LayoutDirection.Ltr, CACHED), density, resolver.resolve(family).value)
        lettersOf(fonts, of(fonts.family), of(fonts.mono)).run { Theme(skin, metrics, small, text, title, display, mono) }
    }
}

// How many texts are remembered
internal const val CACHED = 256

internal fun lettersOf(fonts: Fonts, family: (Float) -> Face, mono: (Float) -> Face): Letters =
    Letters(family(fonts.small), family(fonts.text), family(fonts.title), family(fonts.display), mono(fonts.small))

// The letters of one font in any size
internal fun facesOf(family: FontFamily, metrics: Metrics, measurer: TextMeasurer, density: Density, typeface: Any): (Float) -> Face {
    val paint = Paint().apply {
        setTypeface(typeface as? Typeface)
        textSize = 1000f
    }
    val high = Rect().also { paint.getTextBounds("H", 0, 1, it) }.height()
    val capitals = if (high > 0) high / 1000f else 0.711f
    return { size ->
        // On a tiny screen there is room for one size, whose capitals are so high
        val real = if (metrics.tiny) Sizes.TINY_CAPITALS / capitals else metrics.px(size)
        // A text goes the way of its own letters. Where the device writes from right to left, -3 would be 3- otherwise
        val style = TextStyle(fontFamily = family, fontSize = real.sp, textDirection = TextDirection.ContentOrLtr)
        MeasuredFace(measurer, style, density, capitals)
    }
}
