import org.gradle.api.DefaultTask
import org.gradle.api.file.DirectoryProperty
import org.gradle.api.tasks.CacheableTask
import org.gradle.api.tasks.InputDirectory
import org.gradle.api.tasks.OutputDirectory
import org.gradle.api.tasks.PathSensitive
import org.gradle.api.tasks.PathSensitivity
import org.gradle.api.tasks.TaskAction

/** Writes what all platforms share as Kotlin, at each build that needs it. So it is never older than the catalogue. */
@CacheableTask
abstract class GenerateFromCatalogue : DefaultTask() {
    @get:InputDirectory
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val catalogue: DirectoryProperty

    @get:OutputDirectory
    abstract val sources: DirectoryProperty

    @get:OutputDirectory
    abstract val resources: DirectoryProperty

    @TaskAction
    fun write() {
        // What an older version wrote under another name would be compiled as well, and kept in Gradle's cache
        for (all in listOf(sources, resources)) all.get().asFile.deleteRecursively()
        fun from(name: String) = catalogue.file(name).get().asFile
        fun to(name: String, text: String) = sources.file("net/arxenal/$name.kt").get().asFile.apply { parentFile.mkdirs() }.writeText(text)
        to("Skins", skins(from("skins.json")))
        to("Icons", icons(from("icons.json")))
        to("Sizes", sizes(from("metrics.json")))
        to("Reasons", reasons(from("cases/reasons.json")))
        to("Words", words(from("cases/words.json")))
        to("ShownAsTable", shownAs(from("shown_as.json")))
        to("ArxCatalogue", round(from("shown_as.json")))
        to("Generated", components(from("components.json"), from("cases/words.json"), from("cases/measures.json")))
        for ((name, text) in listOf("reasons" to reasonStrings(from("cases/reasons.json")), "words" to wordStrings(from("cases/words.json")))) {
            resources.file("values/arx_$name.xml").get().asFile.apply { parentFile.mkdirs() }.writeText(text)
        }
    }
}
