import org.gradle.api.DefaultTask
import org.gradle.api.file.DirectoryProperty
import org.gradle.api.file.RegularFileProperty
import org.gradle.api.tasks.CacheableTask
import org.gradle.api.tasks.InputFile
import org.gradle.api.tasks.OutputDirectory
import org.gradle.api.tasks.PathSensitive
import org.gradle.api.tasks.PathSensitivity
import org.gradle.api.tasks.TaskAction

/** Puts a page of the catalogue where an app can read it. */
@CacheableTask
abstract class TakePage : DefaultTask() {
    /** A file of `pages/`. */
    @get:InputFile
    @get:PathSensitive(PathSensitivity.NAME_ONLY)
    abstract val page: RegularFileProperty

    /** The folder that it goes to, with its name. */
    @get:OutputDirectory
    abstract val into: DirectoryProperty

    /** Copies it. */
    @TaskAction
    fun take() {
        val file = page.get().asFile
        file.copyTo(into.get().file(file.name).asFile, overwrite = true)
    }
}
