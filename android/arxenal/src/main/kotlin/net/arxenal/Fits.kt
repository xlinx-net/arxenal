package net.arxenal

import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.min

// Whether the names of a choice are seen whole, asked before there is one. Each goes by the same lines of code as what draws it, so that the two can't differ

// What an app says how wide one is, or the column
private fun Theme.widthOr(width: Dp): Float = if (width > 0.dp) width.value else metrics.column.value

/**
 * Whether every name is seen whole in an [ArxSegmented] that is so wide, by the skin, the letters and the sizes that [on] has, before there is one and before anything is on the screen. It goes by what the component itself is laid out by, and
 * makes nothing. With false show something else, such as an [ArxRow] with the name of the choice and what is chosen. Don't go by the number of letters: an i is much narrower than a W, and each language has its own words.
 *
 * Only its [size][ArxSegmentedOptions.size] and its [choices][ArxSegmentedOptions.choices] matter here. Ask again when these, the width, or something of [on] are others.
 *
 * @param width how wide it will be. 0: as wide as a column.
 */
public fun ArxSegmentedOptions.fits(on: Measurer, width: Dp = 0.dp): Boolean = fits(on.theme, width)

/**
 * The same by what a [stage] has. Asked for in a composition inside of an [ArxStage], with [LocalStage]`.current`, it is asked again by itself when the skin, the letters or the size of the stage are others. Before a stage was on the screen
 * nobody knows its letters: there is a [Measurer] for that.
 */
public fun ArxSegmentedOptions.fits(stage: Stage, width: Dp = 0.dp): Boolean = fits(stage.theme, width)

private fun ArxSegmentedOptions.fits(t: Theme, width: Dp): Boolean {
    val all = Box(0f, 0f, t.widthOr(width), t.control(size))
    return choices.withIndex().all { (i, one) -> t.small.fits(one.label, t.roomForWords(one, t.segment(all, choices.size, i).w - t.besideWords, t.icon(Size.Small), t.iconGap)) }
}

/**
 * The same for an [ArxRadio]: each name has a row. An icon of a choice isn't drawn there, so it takes no room.
 *
 * @param height what there is of that, for one that has to be seen as a whole. 0: it may be as high as it likes, as a page scrolls.
 */
public fun ArxRadioOptions.fits(on: Measurer, width: Dp = 0.dp, height: Dp = 0.dp): Boolean = fits(on.theme, width, height)

/** The same by what a [stage] has that is on the screen. */
public fun ArxRadioOptions.fits(stage: Stage, width: Dp = 0.dp, height: Dp = 0.dp): Boolean = fits(stage.theme, width, height)

private fun ArxRadioOptions.fits(t: Theme, width: Dp, height: Dp): Boolean {
    val room = t.widthOr(width) - t.beforeRadioWords - t.radioPad
    return choices.all { t.text.fits(it.label, room) } && (height <= 0.dp || t.radioHeight(choices.size) <= height.value)
}

/** The same for an [ArxTabs]: whether all of them are seen beside each other. If not they are whole all the same, and move sideways. */
public fun ArxTabsOptions.fits(on: Measurer, width: Dp = 0.dp): Boolean = fits(on.theme, width)

/** The same by what a [stage] has that is on the screen. */
public fun ArxTabsOptions.fits(stage: Stage, width: Dp = 0.dp): Boolean = fits(stage.theme, width)

private fun ArxTabsOptions.fits(t: Theme, width: Dp): Boolean = choices.sumOf { t.tabWide(it).toDouble() } <= t.widthOr(width)

/** The same for an [ArxBottomBar]. On a tiny screen one with an icon has no words there, and fits. */
public fun ArxBottomBarOptions.fits(on: Measurer, width: Dp = 0.dp): Boolean = fits(on.theme, width)

/** The same by what a [stage] has that is on the screen. */
public fun ArxBottomBarOptions.fits(stage: Stage, width: Dp = 0.dp): Boolean = fits(stage.theme, width)

private fun ArxBottomBarOptions.fits(t: Theme, width: Dp): Boolean {
    val all = Box(0f, 0f, t.widthOr(width), 0f)
    return choices.withIndex().all { (i, one) -> t.tiny && one.icon != null || t.small.fits(one.label, t.barRoom(t.barPart(all, choices.size, i))) }
}

/** The same for an [ArxWheel]. It takes any number of items, and only one that is wider than all of it doesn't fit. It looks at the first 200, as the width of one that goes by its items does. */
public fun ArxWheelOptions.fits(on: Measurer, width: Dp = 0.dp): Boolean = fits(on.theme, width)

/** The same by what a [stage] has that is on the screen. */
public fun ArxWheelOptions.fits(stage: Stage, width: Dp = 0.dp): Boolean = fits(stage.theme, width)

private fun ArxWheelOptions.fits(t: Theme, width: Dp): Boolean {
    val room = t.widthOr(width)
    return (0 until min(if (item != null) count else items.size, 200)).all { t.title.fits(item?.invoke(it) ?: items[it], room) }
}
