package net.arxenal.math

import kotlin.math.abs
import kotlin.math.floor

/** How a latitude and a longitude are written. */
public enum class PlaceForm {
    /** 52.51630° */
    Decimal,

    /** 52° 30.978', as on charts. */
    Minutes,

    /** 52° 30' 58.7", as on maps. */
    Seconds,
}

/** Latitude and longitude as people write them. */
public object Places {
    /** One number without its direction. What doesn't fit rounds up into the next part, so that there are never 60 minutes. */
    public data class Parts(
        /** South, or west. Never of what is written as 0. */
        val negative: Boolean = false,
        /** Whole degrees. */
        val degrees: Int = 0,
        /** Whole minutes, if the form has them. */
        val minutes: Int = 0,
        /** The last part with its digits: all of it, its minutes or its seconds. Empty if it is no angle. */
        val rest: String = "",
    )

    private fun digits(units: Long, each: Long, digits: Int, whole: Int) =
        "${(units / each).toString().padStart(whole, '0')}.${(units % each).toString().padStart(digits, '0')}"

    /** About 1 m exact: 5, 3 and 1 digits. */
    public fun partsOf(degrees: Double, form: PlaceForm): Parts {
        if (!degrees.isFinite() || abs(degrees) > 360) return Parts()
        fun units(each: Int) = floor(abs(degrees) * each + 0.5).toLong()
        return when (form) {
            PlaceForm.Decimal -> units(100_000).let { Parts(degrees < 0 && it > 0, (it / 100_000).toInt(), 0, digits(it, 100_000, 5, 1)) }
            PlaceForm.Minutes -> units(60_000).let {
                Parts(degrees < 0 && it > 0, (it / 60_000).toInt(), (it % 60_000 / 1000).toInt(), digits(it % 60_000, 1000, 3, 2))
            }
            PlaceForm.Seconds -> units(36_000).let {
                Parts(degrees < 0 && it > 0, (it / 36_000).toInt(), (it % 36_000 / 600).toInt(), digits(it % 600, 10, 1, 2))
            }
        }
    }

    /** With ° ' " and without a direction, as that is a word of a language. */
    public fun textOf(degrees: Double, form: PlaceForm): String {
        val all = partsOf(degrees, form)
        return when {
            all.rest.isEmpty() -> ""
            form == PlaceForm.Decimal -> "${all.rest}\u00B0"
            form == PlaceForm.Minutes -> "${all.degrees}\u00B0 ${all.rest}'"
            else -> "${all.degrees}\u00B0 ${all.minutes.toString().padStart(2, '0')}' ${all.rest}\""
        }
    }

    /** From -90 to 90, and from -180 to 180. */
    public fun isPlace(latitude: Double, longitude: Double): Boolean = abs(latitude) <= 90 && abs(longitude) <= 180
}
