import ArxenalMath
import SwiftUI

/// What takes the letters of a real keyboard while it has the dial.
@MainActor protocol Entering: Component {
    /// A letter, or what takes one away.
    func enter(_ letter: String)
    func erase()
    /// Taken whole or not at all.
    func paste(_ text: String)
}

extension Entering {
    /// A key of a keyboard. False if it isn't a letter, nor the one that takes one away.
    func typed(_ key: Character) -> Bool {
        if key == "\u{8}" || key == "\u{7F}" {
            erase()
            return true
        }
        let letters = Letters.all(String(key))
        guard !letters.isEmpty, Letters.isText(String(key)) else { return false }
        letters.forEach(enter)
        return true
    }
}

/// What became of a letter that was typed into a part.
enum Entered {
    /// There may be more.
    case more
    /// Nothing fits after it, so the next part is held.
    case full
    /// It is nothing for this part.
    case refused
}

extension Entered {
    /// A number to an end: full once no digit fits after it.
    static func number(_ run: String, most: Int, _ take: (Int) -> Void) -> Entered {
        guard let value = plainNumber(run, most: most) else { return .refused }
        take(value)
        return value == 0 || value * 10 > most ? .full : .more
    }

    /// So many hex digits.
    static func hex(_ run: String, digits: Int, _ take: (Int) -> Void) -> Entered {
        guard run.utf8.count <= digits, Letters.all(run).allSatisfy(Octets.isDigit), let value = Int(run, radix: 16) else { return .refused }
        take(value)
        return run.utf8.count == digits ? .full : .more
    }
}
