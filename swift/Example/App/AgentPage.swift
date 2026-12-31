import Arxenal
import ArxenalA2UI
import SwiftUI

/// Messages of an agent that speaks A2UI, pasted here in place of one that sends them, and the surface that they make. What goes back to the agent is listed below it.
///
/// All around the surface is the app's own, in the looks of the system, so nobody takes what an agent draws for a part of the app.
struct AgentPage: View {
    @State private var agent: Agent
    @State private var text = Example.form.messages
    private let leave: () -> Void

    init(skin: Skin, leave: @escaping () -> Void) {
        _agent = State(initialValue: Agent(skin: skin))
        self.leave = leave
    }

    var body: some View {
        VStack(spacing: 8) {
            HStack {
                Button("Back", systemImage: "chevron.left", action: leave).labelStyle(.iconOnly)
                Spacer()
                #if os(watchOS)
                Button("Next") { say(Example.allCases[agent.shown % Example.allCases.count].messages) }
                #else
                Menu("Examples") { ForEach(Example.allCases, id: \.self) { one in Button(one.rawValue) { text = one.messages } } }
                PasteButton(payloadType: String.self) { all in
                    let pasted = all.joined(separator: "\n")
                    Task { @MainActor in text = pasted }
                }
                .labelStyle(.iconOnly)
                Button("Send") { say(text) }.buttonStyle(.borderedProminent)
                #endif
            }
            #if !os(watchOS)
            TextEditor(text: $text)
                .font(.caption.monospaced())
                .autocorrectionDisabled()
                .frame(minHeight: 60, maxHeight: 140)
                .overlay { RoundedRectangle(cornerRadius: 6).stroke(.secondary) }
                .accessibilityLabel("Messages")
                .accessibilityIdentifier("messages")
            #endif
            surfaces
            #if !os(watchOS)
            List(agent.out.indices.reversed(), id: \.self) { Text(verbatim: agent.out[$0]).font(.caption2.monospaced()) }.listStyle(.plain).frame(height: 120)
            #endif
        }
        .padding(8)
        .onAppear { if agent.shown == 0 { say(text) } }
    }

    @ViewBuilder private var surfaces: some View {
        if agent.stages.surfaces.isEmpty {
            ContentUnavailableView("No surface", systemImage: "rectangle.dashed", description: Text("Messages that make one show it here."))
        } else {
            ForEach(agent.stages.surfaces) { one in
                #if !os(watchOS)
                Text("From the agent: \(one.surfaceID)").font(.caption).foregroundStyle(.secondary)
                #endif
                A2UISurfaceView(agent.stages, one.surfaceID).clipShape(RoundedRectangle(cornerRadius: 12))
            }
        }
    }

    /// Each time it is as if another agent came: what the last one made is gone.
    private func say(_ messages: String) { agent.begin(with: messages) }
}

/// What would be a connection to an agent.
@MainActor @Observable private final class Agent {
    private(set) var stages: A2UIStages
    /// What went to the agent, as text.
    private(set) var out: [String] = []
    /// How often messages were sent.
    private(set) var shown = 0
    @ObservationIgnored private let skin: Skin

    init(skin: Skin) {
        self.skin = skin
        stages = A2UIStages(A2UIRenderer { _, _ in })
    }

    func begin(with messages: String) {
        shown += 1
        out = []
        let renderer = A2UIRenderer { [weak self] message, data in self?.sent(message, data) }
        #if os(watchOS)
        let isAlone = true
        #else
        let isAlone = false
        #endif
        stages = A2UIStages(renderer, isAlone: isAlone, stage: { [skin] _ in Stage(skin: skin) })
        renderer.receive(messages)
    }

    private func sent(_ message: ArxValue, _ data: ArxValue?) {
        let writer = JSONEncoder()
        writer.outputFormatting = [.sortedKeys, .withoutEscapingSlashes]
        for one in [message, data].compactMap(\.self) { if let text = try? writer.encode(one) { out.append(String(decoding: text, as: UTF8.self)) } }
    }
}

/// Messages to begin with, as lines of JSON.
private enum Example: String, CaseIterable {
    case form = "A form, with the basic catalog"
    case room = "A room, with the kit's own"
    case list = "A list, and a question"

    var messages: String {
        switch self {
        case .form: """
            {"version":"1.0","createSurface":{"surfaceId":"form","catalogId":"https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json","dataModel":{"to":{"name":"Ada","mail":""}}}}
            {"version":"1.0","updateComponents":{"surfaceId":"form","components":[{"id":"root","component":"Column","children":["head","name","mail","how","send"]},{"id":"head","component":"Text","text":"# Write to us"},
            {"id":"name","component":"TextField","label":"Name","value":{"@path":"/to/name"}},{"id":"mail","component":"TextField","label":"Email","value":{"@path":"/to/mail"},"@checks":[{"condition":{"@call":"email","args":{"value":{"@path":"/to/mail"}}}}]},
            {"id":"how","component":"ChoicePicker","label":"Answer by","options":[{"label":"Email","value":"mail"},{"label":"Phone","value":"phone"}],"value":{"@path":"/to/how"}},
            {"id":"words","component":"Text","text":"Send"},{"id":"send","component":"Button","child":"words","variant":"primary","action":{"event":{"name":"send","context":{"to":{"@path":"/to"}}}},
            "@checks":[{"condition":{"@call":"email","args":{"value":{"@path":"/to/mail"}}},"message":"An address is missing"}]}]}}
            """
        case .room: """
            {"version":"1.0","createSurface":{"surfaceId":"room","catalogId":"https://arxenal.net/a2ui/arxenal.catalog.json","sendDataModel":true,"dataModel":{"heat":21,"lamp":true},"components":[
            {"id":"root","component":"Page","title":"Attic","children":["lamp","heat","says","keep"]},{"id":"lamp","component":"Toggle","label":"Lamp","on":{"@path":"/lamp"}},
            {"id":"heat","component":"Dial","label":"Heat","min":5,"max":30,"unit":"\\u00B0","value":{"@path":"/heat"}},
            {"id":"says","component":"Text","text":{"@call":"formatString","catalogId":"https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json","args":{"value":"It will be ${/heat} degrees"}}},
            {"id":"keep","component":"Button","label":"Keep it so","primary":true,"onPress":{"event":{"name":"keep"}}}]}}
            """
        case .list: """
            {"version":"1.0","createSurface":{"surfaceId":"list","catalogId":"https://arxenal.net/a2ui/arxenal.catalog.json","dataModel":{"things":[{"id":"rope","name":"Rope"},{"id":"buoy","name":"Buoy"},{"id":"oar","name":"Oar"}]},"components":[
            {"id":"root","component":"Page","title":"To take along","children":["all","ask"]},{"id":"all","component":"Card","flush":true,"gap":0,"children":{"componentId":"one","path":"/things"}},
            {"id":"one","component":"Row","label":{"@path":"name"},"trailing":"switch","on":{"@path":"taken"},"onChange":{"event":{"name":"taken","context":{"what":{"@path":"id"}}}}},
            {"id":"ask","component":"Dialog","title":"Is that all?","text":"There is room for more.","buttons":[{"label":"No"},{"label":"Yes","onPress":{"event":{"name":"all"}}}]}]}}
            """
        }
    }
}
