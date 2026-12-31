package net.arxenal.demo

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge

/**
 * Shows every component, in every skin, on a round and a rectangular screen. It can be told where to start:
 * `adb shell am start -n net.arxenal.demo/.GalleryActivity --es open Slider --es skin Paper --es screen Whole`.
 */
class GalleryActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val start = Start.of(intent.getStringExtra("open"), intent.getStringExtra("skin"), intent.getStringExtra("screen"))
        setContent { Gallery(start) }
    }
}
