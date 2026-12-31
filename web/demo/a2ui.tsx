// What an agent would send, pasted or typed, and what comes of it. Nothing here goes over a network
import { type ReactNode, useState } from "react";
import { A2uiRenderer, A2uiSurfaces } from "../src/a2ui.ts";
import type { SkinId } from "../src/index.ts";

const ours = "https://arxenal.net/a2ui/arxenal.catalog.json";
const basic = "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json";
const lines = (...all: object[]) => all.map((one) => JSON.stringify(one, null, 1).replace(/\n\s*/g, " ")).join("\n");
const examples: Readonly<Record<string, string>> = {
  "A greenhouse": lines(
    { version: "1.0", createSurface: { surfaceId: "house", catalogId: ours, sendDataModel: true, dataModel: { heat: 21, fan: null, room: 19.5, past: [18, 18.5, null, 19, 19.5], beds: [{ id: "tomatoes", name: "Tomatoes", wet: true }, { id: "basil", name: "Basil", wet: false }] } } },
    { version: "1.0", updateComponents: { surfaceId: "house", components: [
      { id: "root", component: "Page", title: "Greenhouse", children: ["room", "heat", "fan", "beds", "save"] },
      { id: "room", component: "Reading", label: "Inside", value: { "@path": "/room" }, step: 0.5, unit: "°C", past: { "@path": "/past" } },
      { id: "heat", component: "Slider", label: "Heat to", value: { "@path": "/heat" }, min: 5, max: 30, unit: "°C" },
      { id: "fan", component: "Toggle", label: "Fan", on: { "@path": "/fan" } },
      { id: "beds", component: "Card", title: "Water", children: { componentId: "bed", path: "/beds" } },
      { id: "bed", component: "Toggle", label: { "@path": "name" }, on: { "@path": "wet" } },
      { id: "save", component: "Button", label: "Save", primary: true, onPress: { event: { name: "save", context: { heat: { "@path": "/heat" } } } } },
    ] } },
  ),
  "A form in A2UI's basic catalog": lines({ version: "1.0", createSurface: { surfaceId: "form", catalogId: basic, components: [
    { id: "root", component: "Column", children: ["head", "mail", "by", "news", "send"] },
    { id: "head", component: "Text", text: "# Write to us" },
    { id: "mail", component: "TextField", label: "Email", value: { "@path": "/mail" }, "@checks": [{ condition: { "@call": "email", args: { value: { "@path": "/mail" } } } }] },
    { id: "by", component: "ChoicePicker", label: "Answer by", options: [{ label: "Email", value: "email" }, { label: "Phone", value: "phone" }], value: { "@path": "/by" } },
    { id: "news", component: "CheckBox", label: "News", value: { "@path": "/news" } },
    { id: "send_words", component: "Text", text: "Send" },
    { id: "send", component: "Button", child: "send_words", variant: "primary", action: { event: { name: "send", context: { mail: { "@path": "/mail" }, by: { "@path": "/by" } } } }, "@checks": [{ condition: { "@call": "email", args: { value: { "@path": "/mail" } } }, message: "An email address first" }] },
  ] } }),
  "Another value": lines({ version: "1.0", updateDataModel: { surfaceId: "house", path: "/room", value: 23 } }),
  "A mistake": lines({ version: "1.0", updateComponents: { surfaceId: "house", components: [{ id: "x", component: "Slider", label: "Heat", colour: "red" }] } }),
  "Take it away": lines({ version: "1.0", deleteSurface: { surfaceId: "house" } }, { version: "1.0", deleteSurface: { surfaceId: "form" } }),
};

/** One message, a list of them, or one in each line. */
function messagesIn(text: string): unknown[] {
  try {
    return [JSON.parse(text)];
  } catch {
    return text.split("\n").filter((line) => line.trim()).map((line) => JSON.parse(line) as unknown);
  }
}

export function A2uiPage({ skin }: { skin: SkinId }): ReactNode {
  const [text, setText] = useState(examples["A greenhouse"] ?? "");
  const [wrong, setWrong] = useState("");
  const [sent, setSent] = useState<readonly string[]>([]);
  const [renderer] = useState(() => new A2uiRenderer({ send: (message, along) => setSent((all) => [JSON.stringify({ message, ...along }, null, 2), ...all].slice(0, 20)) }));
  const send = () => {
    try {
      renderer.receive(messagesIn(text));
      setWrong("");
    } catch (error) {
      setWrong(String(error));
    }
  };
  return (
    <>
      <div className="demo-bar">
        {Object.entries(examples).map(([name, example]) => (
          <button key={name} type="button" aria-pressed={text === example} onClick={() => setText(example)}>
            {name}
          </button>
        ))}
      </div>
      <label className="demo-messages">
        A2UI messages from an agent: one, a list, or one in each line
        <textarea value={text} rows={10} spellCheck={false} onChange={(event) => setText(event.target.value)} />
      </label>
      <div className="demo-bar">
        <button type="button" onClick={send}>
          Hand them in
        </button>
        <span role="status">{wrong}</span>
      </div>
      <div className="demo-frames">
        <A2uiSurfaces renderer={renderer} skin={skin} width={390} height={560} scale={0.8} />
      </div>
      <h2>What goes back to the agent, the last one first</h2>
      <pre>{sent.join("\n\n")}</pre>
    </>
  );
}
