import com.vanniktech.maven.publish.JavadocJar
import com.vanniktech.maven.publish.SourcesJar

plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.compose.compiler)
    alias(libs.plugins.maven.publish)
    id("arxenal.published")
}

description = "Arxenal for Jetpack Compose: components for screens that may be small, round, and used with a dial."

// Another state of the catalogue, such as that of an older round: -Parxenal.catalogue=/where/it/is
val catalogue = layout.settingsDirectory.dir(providers.gradleProperty("arxenal.catalogue").getOrElse("../catalogue"))
extra["arxenal.catalogue"] = catalogue

// Skins, icons, sizes, reasons, and the options of the later components are data that all platforms share. Nobody types them
// here.
val generateFromCatalogue = tasks.register<GenerateFromCatalogue>("generateFromCatalogue") {
    catalogue = project.extra["arxenal.catalogue"] as Directory
    sources = layout.buildDirectory.dir("generated/catalogue/kotlin")
    resources = layout.buildDirectory.dir("generated/catalogue/res")
}

androidComponents {
    onVariants { variant ->
        variant.sources.kotlin?.addGeneratedSourceDirectory(generateFromCatalogue, GenerateFromCatalogue::sources)
        variant.sources.res?.addGeneratedSourceDirectory(generateFromCatalogue, GenerateFromCatalogue::resources)
    }
}

android {
    namespace = "net.arxenal"
    compileSdk {
        version = release(37) { minorApiLevel = 2 }
    }
    buildToolsVersion = "36.0.0"
    defaultConfig { minSdk = 26 }
    buildFeatures { compose = true }
    resourcePrefix = "arxenal_"
    lint { checkGeneratedSources = true }
    testOptions {
        unitTests {
            isIncludeAndroidResources = true
            all { test ->
                test.systemProperty("arxenal.catalogue", catalogue.asFile.absolutePath)
                test.systemProperty("arxenal.missing", rootProject.file("missing.json").absolutePath)
                test.systemProperty("arxenal.pictures", layout.buildDirectory.dir("pictures").get().asFile.absolutePath)
                test.inputs.dir(catalogue)
                test.inputs.file(rootProject.file("missing.json"))
                // A runner with little memory says less: -Parxenal.testHeap=1536m
                test.maxHeapSize = providers.gradleProperty("arxenal.testHeap").getOrElse("3g")
                // For FuzzTest: -Parxenal.fuzz.seed=7 -Parxenal.fuzz.steps=300. For SetIsMadeScreenTest and SaysNoTest: -Parxenal.only=slider -Parxenal.look=/a/folder
                for (name in listOf("arxenal.fuzz.seed", "arxenal.fuzz.steps", "arxenal.only", "arxenal.look")) providers.gradleProperty(name).orNull?.let { test.systemProperty(name, it) }
            }
        }
    }
}

kotlin {
    explicitApi()
    jvmToolchain(21)
    compilerOptions { allWarningsAsErrors = true }
}

composeCompiler {
    stabilityConfigurationFiles.add(rootProject.layout.projectDirectory.file("stability.conf"))
}

mavenPublishing {
    // Sources and an empty javadoc jar, which Maven Central asks for. What there is to say is in the sources and the README
    configureBasedOnAppliedPlugins(javadocJar = JavadocJar.Empty(), sourcesJar = SourcesJar.Sources())
}

dependencies {
    api(project(":arxenal-math"))
    val bom = platform(libs.compose.bom)
    api(bom)
    api(libs.compose.foundation)
    api(libs.compose.ui)
    implementation(libs.compose.animation.core)
    api(libs.serialization.json)

    testImplementation(bom)
    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(libs.compose.ui.test.junit4)
    testImplementation(libs.kotlin.reflect)
    testImplementation(libs.kotlin.metadata)
    debugImplementation(libs.compose.ui.test.manifest)
}
