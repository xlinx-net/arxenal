import groovy.json.JsonOutput
import org.gradle.api.DefaultTask
import org.gradle.api.file.DirectoryProperty
import org.gradle.api.tasks.CacheableTask
import org.gradle.api.tasks.InputDirectory
import org.gradle.api.tasks.OutputDirectory
import org.gradle.api.tasks.PathSensitive
import org.gradle.api.tasks.PathSensitivity
import org.gradle.api.tasks.TaskAction

/** What a renderer of A2UI goes by, in one file without what is only for people to read. It is read when the first renderer is made. */
@CacheableTask
abstract class GenerateA2ui : DefaultTask() {
    @get:InputDirectory
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val catalogue: DirectoryProperty

    @get:OutputDirectory
    abstract val resources: DirectoryProperty

    @TaskAction
    fun write() {
        resources.get().asFile.deleteRecursively()
        fun from(name: String) = read(catalogue.file(name).get().asFile)
        val components = from("components.json")
        val all = mapOf(
            "components" to components["components"].all().associate { one -> one.text("name") to one.filterKeys { it in OF_COMPONENTS } + ("options" to options(one["options"])) },
            "common" to components["common_options"].fields().mapValues { options(it.value) },
            "icons" to from("icons.json")["icons"].fields().keys,
            "renderer" to from("a2ui/renderer.json"),
        )
        resources.file("net/arxenal/a2ui/tables.json").get().asFile.apply { parentFile.mkdirs() }.writeText(JsonOutput.toJson(all))
    }

    // Without those that an agent can't say, such as a mark that a person goes by when they press
    private fun options(all: Any?): List<Fields> = all.all().filter { it["agents"] != false }.map { one ->
        one.filterKeys { it in OF_OPTIONS }.mapValues { (name, value) ->
            when (name) {
                "fields", "args" -> options(value)
                "as_data" -> value.fields().filterKeys { it in OF_OPTIONS }
                else -> value
            }
        }
    }

    private companion object {
        val OF_COMPONENTS = setOf("children", "over", "also")
        val OF_OPTIONS = setOf("name", "type", "required", "nullable", "null_for_agents", "can_be_none", "holes", "values", "fields", "of", "args", "returns", "as_data")
    }
}
