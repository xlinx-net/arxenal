import com.vanniktech.maven.publish.JavadocJar
import com.vanniktech.maven.publish.SourcesJar
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

// The arithmetic of the kit, without Android and without Compose: a program that has neither can use it
plugins {
    id("org.jetbrains.kotlin.jvm")
    alias(libs.plugins.maven.publish)
    id("arxenal.published")
}

description = "The arithmetic of Arxenal: colours, dates, units, charts, QR codes, music and waves, without Android and without Compose."

// Another state of the catalogue: -Parxenal.catalogue=/where/it/is
val catalogue = layout.settingsDirectory.dir(providers.gradleProperty("arxenal.catalogue").getOrElse("../catalogue"))

kotlin {
    explicitApi()
    jvmToolchain(21)
    compilerOptions {
        allWarningsAsErrors = true
        jvmTarget = JvmTarget.JVM_11
    }
}

java {
    sourceCompatibility = JavaVersion.VERSION_11
    targetCompatibility = JavaVersion.VERSION_11
}

tasks.test {
    systemProperty("arxenal.catalogue", catalogue.asFile.absolutePath)
    inputs.dir(catalogue)
}

mavenPublishing {
    // Sources and an empty javadoc jar, which Maven Central asks for. What there is to say is in the sources and the README
    configureBasedOnAppliedPlugins(javadocJar = JavadocJar.Empty(), sourcesJar = SourcesJar.Sources())
}

dependencies {
    testImplementation(libs.junit)
    testImplementation(libs.serialization.json)
}
