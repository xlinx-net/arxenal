// swift-tools-version: 6.0
import PackageDescription

// The one manifest of the repository, at its root because SwiftPM only looks there when a package is fetched by its Git
// address. The code is in swift/.
let package = Package(
    name: "Arxenal",
    platforms: [.iOS(.v18), .macOS(.v15), .watchOS(.v11), .visionOS(.v2)],
    products: [.library(name: "Arxenal", targets: ["Arxenal"]), .library(name: "ArxenalMath", targets: ["ArxenalMath"]),
               .library(name: "ArxenalA2UI", targets: ["ArxenalA2UI"])],
    targets: [
        .target(name: "ArxenalMath", path: "swift/Sources/ArxenalMath"),
        .target(name: "Arxenal", dependencies: ["ArxenalMath"], path: "swift/Sources/Arxenal", resources: [.process("Resources")]),
        .target(name: "ArxenalA2UI", dependencies: ["Arxenal", "ArxenalMath"], path: "swift/Sources/ArxenalA2UI",
                resources: [.process("Resources")]),
        .testTarget(name: "ArxenalMathTests", dependencies: ["ArxenalMath"], path: "swift/Tests/ArxenalMathTests"),
        .testTarget(name: "ArxenalTests", dependencies: ["Arxenal", "ArxenalMath"], path: "swift/Tests/ArxenalTests"),
        .testTarget(name: "ArxenalA2UITests", dependencies: ["ArxenalA2UI", "Arxenal", "ArxenalMath"],
                    path: "swift/Tests/ArxenalA2UITests")
    ],
    swiftLanguageModes: [.v6]
)
