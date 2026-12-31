import Foundation

/// Three values that belong together, such as those of an accelerometer.
///
/// Axes are as aircraft and phones have them: x goes forward, or to the upper edge of a screen, y to the right, and z down, out of its back. Lying still and flat an
/// accelerometer says 1 g on z. One that is mounted another way, or says the opposite, has to be turned to that first.
public struct Vector: Hashable, Sendable {
    /// Forward.
    public var x: Double
    /// To the right.
    public var y: Double
    /// Down.
    public var z: Double

    /// Makes one.
    public init(_ x: Double, _ y: Double, _ z: Double) {
        self.x = x
        self.y = y
        self.z = z
    }

    var isFinite: Bool { x.isFinite && y.isFinite && z.isFinite }
    /// How much it is in all, whichever way.
    public var magnitude: Double { (x * x + y * y + z * z).squareRoot() }
}

/// How something lies and where it points. All angles are in degrees.
public enum Orientation {
    /// How something is tilted.
    public struct Tilt: Hashable, Sendable {
        /// Its front, or its upper edge, is so much higher. From -90 to 90.
        public var pitch: Double
        /// Its right side is so much lower. From -180 to 180.
        public var roll: Double

        /// Makes one.
        public init(pitch: Double, roll: Double) {
            self.pitch = pitch
            self.roll = roll
        }

        /// How far it is from lying flat, whichever way.
        public var offLevel: Double { acos(max(-1, min(1, cos(pitch / degrees) * cos(roll / degrees)))) * degrees }
    }

    private static let degrees = 180 / Double.pi

    /// In radians.
    private static func angles(_ gravity: Vector) -> (roll: Double, pitch: Double)? {
        guard gravity.isFinite, gravity.magnitude >= 1e-6 else { return nil }
        // Straight up or down there is no left and right
        let roll = hypot(gravity.y, gravity.z) < 1e-6 * gravity.magnitude ? 0 : atan2(gravity.y, gravity.z)
        return (roll, atan2(-gravity.x, gravity.y * sin(roll) + gravity.z * cos(roll)))
    }

    /// From gravity, in any unit: Freescale AN4248, equations 13 and 15. Right only while nothing else moves it. Nothing if there is no gravity at all.
    public static func tilt(gravity: Vector) -> Tilt? { angles(gravity).map { Tilt(pitch: $0.pitch * degrees, roll: $0.roll * degrees) } }

    /// Where its front points, from 0 to 360 clockwise from magnetic north, however it is tilted: Freescale AN4248, equation 22. Nothing near a magnetic pole, or
    /// without a field. The magnet's own offset (hard iron) has to be taken away before.
    public static func heading(gravity: Vector, field: Vector) -> Double? {
        guard let (roll, pitch) = angles(gravity), field.isFinite else { return nil }
        let right = field.z * sin(roll) - field.y * cos(roll), front = field.x * cos(pitch) + (field.y * sin(roll) + field.z * cos(roll)) * sin(pitch)
        guard hypot(right, front) > 1e-3 * field.magnitude else { return nil }
        return around(atan2(right, front) * degrees)
    }

    /// From 0 to 360, without 360 itself.
    public static func around(_ angle: Double) -> Double {
        guard angle.isFinite else { return 0 }
        let all = angle.truncatingRemainder(dividingBy: 360), up = all < 0 ? all + 360 : all
        return up >= 360 || up == 0 ? 0 : up         // Neither 360 nor -0
    }

    /// The shorter way: from -180 to 180, to the right if it is more than 0. The opposite is 180.
    public static func turn(from: Double, to: Double) -> Double {
        let all = around(to - from)
        return all > 180 ? all - 360 : all
    }

    /// Which of the 4, 8 or 16 points of the compass is nearest, by its number among the 16: 0 is north, 4 east. From the middle between two on it is the next one.
    public static func point(of angle: Double, among points: Int = 8) -> Int {
        let points = points == 4 || points == 16 ? points : 8
        return Int((around(angle) / (360 / Double(points)) + 0.5).rounded(.down)) % points * (16 / points)
    }
}
