import SwiftUI

extension View {
    /// For what goes the same way in every language: numbers with what is between their digits and behind them, scales, keys and what plays. What is around it is mirrored
    /// for languages that are written from the right, as the system does it.
    func leftToRight() -> some View { environment(\.layoutDirection, .leftToRight) }
}

struct TakesNoRoom: LayoutValueKey {
    static let defaultValue = false
}

/// Things below each other, in the middle. What is hidden takes no room, not even a gap.
struct ColumnLayout: Layout {
    var gap: Double

    private func shown(_ subviews: Subviews) -> [LayoutSubview] { subviews.filter { !$0[TakesNoRoom.self] } }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let sizes = shown(subviews).map { $0.sizeThatFits(ProposedViewSize(width: proposal.width, height: nil)) }
        let wide = sizes.map(\.width).max() ?? 0
        let given = proposal.width.flatMap { $0.isFinite ? $0 : nil }
        return CGSize(width: given ?? wide, height: sizes.map(\.height).reduce(0, +) + gap * Double(max(0, sizes.count - 1)))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var y = bounds.minY
        for one in subviews {
            guard !one[TakesNoRoom.self] else {
                one.place(at: CGPoint(x: bounds.midX, y: y), proposal: .zero)
                continue
            }
            let size = one.sizeThatFits(ProposedViewSize(width: bounds.width, height: nil))
            one.place(at: CGPoint(x: bounds.midX, y: y), anchor: .top, proposal: ProposedViewSize(width: bounds.width, height: size.height))
            y += size.height + gap
        }
    }
}

/// Things beside each other, in the middle or at a side, in as many lines as they need.
struct FlowLayout: Layout {
    var gap: Double
    var align = HorizontalAlignment.center

    private func lines(_ subviews: Subviews, _ width: Double) -> [(size: CGSize, all: [(LayoutSubview, CGSize)])] {
        var lines: [(size: CGSize, all: [(LayoutSubview, CGSize)])] = []
        for one in subviews where !one[TakesNoRoom.self] {
            var size = one.sizeThatFits(.unspecified)
            if size.width > width { size = one.sizeThatFits(ProposedViewSize(width: width, height: nil)) }
            if let last = lines.last, last.size.width + gap + size.width <= width {
                let index = lines.count - 1
                lines[index].size = CGSize(width: last.size.width + gap + size.width, height: max(last.size.height, size.height))
                lines[index].all.append((one, size))
            } else {
                lines.append((size, [(one, size)]))
            }
        }
        return lines
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width ?? .infinity, lines = lines(subviews, width)
        return CGSize(width: width.isFinite ? width : lines.map(\.size.width).max() ?? 0,
                      height: lines.map(\.size.height).reduce(0, +) + gap * Double(max(0, lines.count - 1)))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var y = bounds.minY
        for line in lines(subviews, bounds.width) {
            var x = align == .leading ? bounds.minX : align == .trailing ? bounds.maxX - line.size.width : bounds.midX - line.size.width / 2
            for (one, size) in line.all {
                one.place(at: CGPoint(x: x, y: y + line.size.height / 2), anchor: .leading, proposal: ProposedViewSize(size))
                x += size.width + gap
            }
            y += line.size.height + gap
        }
        for one in subviews where one[TakesNoRoom.self] {
            one.place(at: bounds.origin, proposal: .zero)
        }
    }
}

/// A label that takes what a value at its end leaves. The value gets at most three fifths.
struct LabelAndValue: Layout {
    var gap: Double
    /// Below each other, if both don't fit as they are.
    var stacks = false

    private func isStacked(_ subviews: Subviews, _ width: Double) -> Bool {
        stacks && subviews.count > 1 && subviews.map { $0.sizeThatFits(.unspecified).width }.reduce(0, +) + gap > width
    }

    private func sizes(_ subviews: Subviews, _ width: Double) -> [CGSize] {
        guard let label = subviews.first else { return [] }
        if isStacked(subviews, width) { return subviews.prefix(2).map { $0.sizeThatFits(ProposedViewSize(width: width, height: nil)) } }
        let value = subviews.dropFirst().first.map { one in
            one.sizeThatFits(ProposedViewSize(width: min(one.sizeThatFits(.unspecified).width, width * 0.6), height: nil))
        }
        return [label.sizeThatFits(ProposedViewSize(width: max(0, width - (value.map { $0.width + gap } ?? 0)), height: nil))] + (value.map { [$0] } ?? [])
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let ideal = subviews.map { $0.sizeThatFits(.unspecified).width }.reduce(0, +) + gap
        let width = proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? ideal
        let heights = sizes(subviews, width).map(\.height)
        return CGSize(width: width, height: isStacked(subviews, width) ? heights.reduce(0, +) : heights.max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let sizes = sizes(subviews, bounds.width)
        if isStacked(subviews, bounds.width) {
            var y = bounds.minY
            for (index, size) in sizes.enumerated() {
                subviews[index].place(at: CGPoint(x: index == 0 ? bounds.minX : bounds.maxX, y: y), anchor: index == 0 ? .topLeading : .topTrailing, proposal: ProposedViewSize(size))
                y += size.height
            }
            return
        }
        for (index, size) in sizes.enumerated() {
            let at = CGPoint(x: index == 0 ? bounds.minX : bounds.maxX, y: bounds.midY)
            subviews[index].place(at: at, anchor: index == 0 ? .leading : .trailing, proposal: ProposedViewSize(size))
        }
    }
}

/// What is in a row: its name, its value and what is said below them. The value is across from the name where both are whole beside each other, and else below it. So the name gives way first, and nothing of
/// a value is ever cut.
struct RowWords: Layout {
    enum Part { case name, value, detail }
    struct Which: LayoutValueKey { static let defaultValue = Part.name }
    /// Between the name and a value beside it.
    var gap: Double
    /// Between what is below each other.
    var below: Double

    private struct Placed {
        var one: LayoutSubview
        var at: CGPoint
        var size: CGSize
        /// Across from the name, in the middle of all of it.
        var isAcross = false
    }

    private func placed(_ subviews: Subviews, _ width: Double) -> (all: [Placed], high: Double) {
        let value = subviews.first { $0[Which.self] == .value }, name = subviews.first { $0[Which.self] == .name }
        let wants = value?.sizeThatFits(.unspecified) ?? .zero, isBelow = value != nil && (name?.sizeThatFits(.unspecified).width ?? 0) + gap + wants.width > width + 0.01
        let room = isBelow || value == nil ? width : max(0, width - gap - wants.width)
        var y = 0.0
        var all: [Placed] = []
        for one in subviews where isBelow || one[Which.self] != .value {
            let size = one.sizeThatFits(ProposedViewSize(width: room, height: nil))
            if !all.isEmpty { y += below }
            all.append(Placed(one: one, at: CGPoint(x: 0, y: y), size: size))
            y += size.height
        }
        if let value, !isBelow {
            y = max(y, wants.height)
            all.append(Placed(one: value, at: CGPoint(x: width - wants.width, y: 0), size: wants, isAcross: true))
        }
        return (all, y)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let ideal = subviews.filter { $0[Which.self] != .detail }.map { Double($0.sizeThatFits(.unspecified).width) }.reduce(0, +) + (subviews.contains { $0[Which.self] == .value } ? gap : 0)
        let width = proposal.width.flatMap { $0.isFinite ? Double($0) : nil } ?? ideal
        return CGSize(width: width, height: placed(subviews, width).high)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for one in placed(subviews, bounds.width).all {
            let y = one.isAcross ? (bounds.height - one.size.height) / 2 : one.at.y
            one.one.place(at: CGPoint(x: bounds.minX + one.at.x, y: bounds.minY + y), proposal: ProposedViewSize(one.size))
        }
    }
}

/// A value in small letters with as many lines as it needs. Where it has no spaces it goes on after one of its signs, as an address does.
struct WholeValue: View {
    @Environment(\.arxTheme) private var theme
    let text: String
    let color: ArxRGB

    var body: some View {
        Text(verbatim: Self.breaking(text)).font(theme.font(.small)).foregroundStyle(color.color).multilineTextAlignment(.leading).fixedSize(horizontal: false, vertical: true)
    }
    /// With a place after each sign where nothing is seen and a line may end.
    static func breaking(_ text: String) -> String {
        text.contains(" ") ? text : text.reduce(into: "") { all, one in
            all.append(one)
            if Sizes.breaksAfter.contains(one) { all.append("\u{200B}") }
        }
    }
}

/// The answers of a dialog: two beside each other if they fit, others below each other.
struct AnswersLayout: Layout {
    var gap: Double

    private func beside(_ subviews: Subviews, _ width: Double) -> Bool {
        subviews.count == 2 && subviews.allSatisfy { $0.sizeThatFits(.unspecified).width <= (width - gap) / 2 }
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let ideal = subviews.map { $0.sizeThatFits(.unspecified) }
        let width = proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? (ideal.map(\.width).max() ?? 0) * 2 + gap
        let highest = ideal.map(\.height).max() ?? 0
        return CGSize(width: width, height: beside(subviews, width) ? highest : ideal.map(\.height).reduce(0, +) + gap * Double(max(0, ideal.count - 1)))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let two = beside(subviews, bounds.width), wide = two ? (bounds.width - gap) / 2 : bounds.width
        var at = bounds.origin
        for one in subviews {
            let size = one.sizeThatFits(ProposedViewSize(width: wide, height: nil))
            one.place(at: at, proposal: ProposedViewSize(width: wide, height: size.height))
            if two { at.x += wide + gap } else { at.y += size.height + gap }
        }
    }
}

/// Above or below something, inside the screen.
struct BesideLayout: Layout {
    var about: CGRect
    var gap: Double
    var theme: Theme

    /// Where something of this size goes, and whether that is below.
    static func place(_ size: CGSize, beside about: CGRect, gap: Double, in screen: CGSize, _ theme: Theme) -> (at: CGPoint, below: Bool) {
        let below = about.minY - gap - size.height < (theme.metrics.round ? theme.px(20) : 2)
        let y = clamp(0, below ? about.maxY + gap : about.minY - gap - size.height, max(0, screen.height - size.height))
        let free = theme.metrics.freeWidth(y, y + size.height), edge = (screen.width - free) / 2 + theme.px(8, tiny: 0)
        let x = clamp(edge, about.midX - size.width / 2, max(edge, screen.width - edge - size.width))
        return (CGPoint(x: free < size.width ? (screen.width - size.width) / 2 : x, y: y), below)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        proposal.replacingUnspecifiedDimensions()
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for one in subviews {
            let size = one.sizeThatFits(ProposedViewSize(width: bounds.width - 2 * theme.px(8, tiny: 0), height: nil))
            let at = Self.place(size, beside: about, gap: gap, in: bounds.size, theme).at
            one.place(at: CGPoint(x: bounds.minX + at.x, y: bounds.minY + at.y), proposal: ProposedViewSize(size))
        }
    }
}

/// Things below each other in the middle, with the gap of the skin.
public struct ArxColumn<Content: View>: View {
    @Environment(\.arxTheme) private var theme
    private let gap: Double?
    private let content: Content

    /// Puts things below each other. Without a gap it is the skin's.
    public init(gap: Double? = nil, @ViewBuilder content: () -> Content) {
        self.gap = gap
        self.content = content()
    }

    public var body: some View {
        ColumnLayout(gap: gap ?? theme.metrics.gap) { content }
    }
}

/// Things beside each other in the middle, in as many lines as they need, with the gap of the skin.
public struct ArxFlow<Content: View>: View {
    @Environment(\.arxTheme) private var theme
    private let gap: Double?
    private let content: Content

    /// Puts things beside each other. Without a gap it is the skin's.
    public init(gap: Double? = nil, @ViewBuilder content: () -> Content) {
        self.gap = gap
        self.content = content()
    }

    public var body: some View {
        FlowLayout(gap: gap ?? theme.metrics.gap) { content }
    }
}
