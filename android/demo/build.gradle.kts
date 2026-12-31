plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.compose.compiler)
}

// One page of the catalogue, which the demo shows as it is
val takePage = tasks.register<TakePage>("takePage") {
    page = layout.settingsDirectory.dir(providers.gradleProperty("arxenal.catalogue").getOrElse("../catalogue")).file("pages/synth.json")
    into = layout.buildDirectory.dir("generated/catalogue/assets")
}

androidComponents {
    onVariants { it.sources.assets?.addGeneratedSourceDirectory(takePage, TakePage::into) }
}

android {
    namespace = "net.arxenal.demo"
    compileSdk {
        version = release(37) { minorApiLevel = 2 }
    }
    buildToolsVersion = "36.0.0"
    defaultConfig {
        applicationId = "net.arxenal.demo"
        minSdk = 26
        targetSdk = 37
        versionCode = 1
        versionName = "0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
    buildTypes {
        // English with accents, which shows what isn't a resource: en-XA
        debug { isPseudoLocalesEnabled = true }
    }
    buildFeatures { compose = true }
    testOptions { unitTests.isIncludeAndroidResources = true }
}

kotlin { jvmToolchain(21) }

dependencies {
    implementation(project(":arxenal"))
    implementation(project(":arxenal-a2ui"))
    implementation(libs.activity.compose)

    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(libs.compose.ui.test.junit4)

    // On a device or an emulator
    androidTestImplementation(platform(libs.compose.bom))
    androidTestImplementation(libs.test.runner)
    androidTestImplementation(libs.test.junit)
    androidTestImplementation(libs.uiautomator)
    androidTestImplementation(libs.compose.ui.test.junit4)
    androidTestImplementation(libs.compose.ui.test.junit4.accessibility)
}
