// What the three libraries have in common as packages on Maven Central: their group, their version, their POM, and who may upload them.
// A module that applies this also applies com.vanniktech.maven.publish, which makes the jars, signs them and uploads them
plugins { `maven-publish` }

val home = "https://github.com/xlinx-net/arxenal"

// It comes from .github/workflows/release.yaml. A desk has none, and what it builds is 0.0.0
val given = providers.gradleProperty("arxenal.version").orNull

group = "net.xlinx"
version = given ?: "0.0.0"

publishing {
    publications.withType<MavenPublication>().configureEach {
        pom {
            name = project.name
            description = provider { project.description }
            url = home
            licenses {
                license {
                    name = "Apache-2.0"
                    url = "https://www.apache.org/licenses/LICENSE-2.0.txt"
                }
            }
            developers {
                developer {
                    name = "The xlinx authors"
                    organization = "xlinx-net"
                    organizationUrl = "https://github.com/xlinx-net"
                }
            }
            scm {
                url = home
                connection = "scm:git:$home.git"
                developerConnection = "scm:git:$home.git"
            }
        }
    }
}

// Said before anything is sent. Publishing to this machine (publishToMavenLocal) goes by no such rule, and signs nothing.
// The names after ORG_GRADLE_PROJECT_ are those of com.vanniktech.maven.publish
fun lacks(name: String) = providers.gradleProperty(name).orNull.isNullOrBlank()
val refusal = when {
    providers.environmentVariable("GITHUB_ACTIONS").orNull != "true" -> "this isn't a run on GitHub"
    given == null -> "-Parxenal.version isn't given"
    !Regex("""\d+\.\d+\.\d+""").matches(given) -> "$given isn't the version of a release"
    lacks("mavenCentralUsername") || lacks("mavenCentralPassword") -> "ORG_GRADLE_PROJECT_mavenCentralUsername or ORG_GRADLE_PROJECT_mavenCentralPassword isn't set"
    lacks("signingInMemoryKey") -> "ORG_GRADLE_PROJECT_signingInMemoryKey isn't set"
    providers.gradleProperty("signAllPublications").orNull != "true" -> "ORG_GRADLE_PROJECT_signAllPublications isn't true"
    else -> null
}
// The plugin's own first task as well: what it was told of is uploaded at the end of the build
tasks.matching { it is PublishToMavenRepository || it.name == "prepareMavenCentralPublishing" }.configureEach {
    val why = refusal
    doFirst { if (why != null) throw GradleException("Not published: $why. Only the repository's own workflow publishes.") }
}
