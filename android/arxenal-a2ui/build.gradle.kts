import com.vanniktech.maven.publish.JavadocJar
import com.vanniktech.maven.publish.SourcesJar

// What an agent says in A2UI's messages, drawn with the kit's components. An app that has no agent doesn't take this, and has nothing of it
plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.compose.compiler)
    alias(libs.plugins.maven.publish)
    id("arxenal.published")
}

description = "What an agent says in A2UI's messages, drawn with Arxenal's components."

// Another state of the catalogue: -Parxenal.catalogue=/where/it/is
val catalogue = layout.settingsDirectory.dir(providers.gradleProperty("arxenal.catalogue").getOrElse("../catalogue"))

val generateA2ui = tasks.register<GenerateA2ui>("generateA2ui") {
    this.catalogue = project.layout.settingsDirectory.dir(project.providers.gradleProperty("arxenal.catalogue").getOrElse("../catalogue"))
    resources = layout.buildDirectory.dir("generated/a2ui/resources")
}

androidComponents {
    onVariants { it.sources.resources?.addGeneratedSourceDirectory(generateA2ui, GenerateA2ui::resources) }
}

android {
    namespace = "net.arxenal.a2ui"
    compileSdk {
        version = release(37) { minorApiLevel = 2 }
    }
    buildToolsVersion = "36.0.0"
    defaultConfig { minSdk = 26 }
    buildFeatures { compose = true }
    testOptions {
        unitTests {
            isIncludeAndroidResources = true
            all { test ->
                test.systemProperty("arxenal.catalogue", catalogue.asFile.absolutePath)
                test.systemProperty("arxenal.missing", rootProject.file("missing.json").absolutePath)
                test.systemProperty("arxenal.tally", layout.buildDirectory.file("cases.txt").get().asFile.absolutePath)
                test.inputs.dir(catalogue)
                test.inputs.file(rootProject.file("missing.json"))
                // More messages that nobody would write: -Parxenal.fuzz.seeds=300
                providers.gradleProperty("arxenal.fuzz.seeds").orNull?.let { test.systemProperty("arxenal.fuzz.seeds", it) }
                // A runner with little memory says less: -Parxenal.testHeap=1536m
                test.maxHeapSize = providers.gradleProperty("arxenal.testHeap").getOrElse("2g")
            }
        }
    }
}

kotlin {
    explicitApi()
    jvmToolchain(21)
    compilerOptions { allWarningsAsErrors = true }
}

mavenPublishing {
    // Sources and an empty javadoc jar, which Maven Central asks for. What there is to say is in the sources and the README
    configureBasedOnAppliedPlugins(javadocJar = JavadocJar.Empty(), sourcesJar = SourcesJar.Sources())
}

dependencies {
    api(project(":arxenal"))

    testImplementation(platform(libs.compose.bom))
    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(libs.compose.ui.test.junit4)
    debugImplementation(libs.compose.ui.test.manifest)
}
