package net.arxenal.demo

import android.graphics.Bitmap
import androidx.core.graphics.scale
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import java.io.File
import org.junit.Assume.assumeNotNull
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Pictures of every page of the demo as they are on the glass, for somebody to look at. Only made when asked for:
 * `adb shell am instrument -w -e class net.arxenal.demo.PicturesTest -e pictures light -e skin Paper -e screen Whole ...`
 * With `-e pages Slider,Dial` only of those.
 * They go to `files/pictures/light` in what the app has on the shared storage.
 */
@RunWith(AndroidJUnit4::class)
class PicturesTest {
    private val phone = Phone()

    @Test
    fun everyPage() {
        val asked = InstrumentationRegistry.getArguments()
        val name = asked.getString("pictures")
        assumeNotNull(name)
        val into = File(InstrumentationRegistry.getInstrumentation().targetContext.getExternalFilesDir("pictures"), name!!).apply { mkdirs() }
        val only = asked.getString("pages")?.split(',')
        for (one in examples.filter { only == null || it.name in only }) {
            phone.open(one.name, asked.getString("screen") ?: "Whole", asked.getString("skin") ?: "Graphite")
            val whole = phone.picture()
            val small = whole.scale(whole.width / 3, whole.height / 3)
            File(into, "${one.name}.png").outputStream().use { small.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
    }
}
