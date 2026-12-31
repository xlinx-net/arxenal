// One stage and nothing else, as large as the window. What is on it, and how, is in the address:
//   ?one=slider            a specimen of the demo, a group's page, or one of pages.tsx
//   &round &skin=paper     the screen
//   &px=240                so many pixels across, and as many high
//   &fluid                 a stage without a size, in a column of the page
//   &sheet                 all six skins on round screens, and two tiny ones
//   &dir=rtl &keyboard=arx &keys=off &dial=none
//   &in=shadow, &in=frame  in a shadow root, or in the page of an iframe
//   ?one=a2ui             what an agent made, beside an app's own things: agent.tsx
//   &beside                something of the app's own before and after the stage
import { StrictMode } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { groupPages, specimens, wholePages } from "../../demo/specimens.tsx";
import { Page, skinIds, skins, Stage, type StageCore } from "../../src/index.ts";
import "../../src/styles.css";
import { Agent } from "./agent.tsx";
import { pages } from "./pages.tsx";

declare global {
  interface Window {
    stage: StageCore | null;
    /** What the pages of pages.tsx were told, in order. */
    told: unknown[];
    /** All there is to show, for a test that goes through it. */
    names: { specimens: string[]; pages: string[] };
    /** Puts the stylesheet of another skin on what is there, without drawing it anew. */
    wear: (skin: string) => void;
  }
}

const asked = new URLSearchParams(location.search);
const name = asked.get("one") ?? "slider";
const specimen = specimens.find((one) => one.name === name);
const whole = pages[name] ?? groupPages[name] ?? wholePages[name];
window.told = [];
window.names = { specimens: specimens.map((one) => one.name), pages: [...Object.keys(groupPages), ...Object.keys(wholePages)] };

window.wear = (id) => {
  const [stage, skin] = [document.querySelector<HTMLElement>(".arx-stage"), skins[skinIds.find((one) => one === id) ?? "graphite"]];
  if (stage) {
    Object.assign(stage.dataset, { arxSkin: skin.id, arxSurface: skin.surface, arxTrack: skin.track, arxThumb: skin.thumb, arxFocus: skin.states.focus });
    stage.toggleAttribute("data-arx-bit", skin.one_bit);
    stage.toggleAttribute("data-arx-capitals", skin.capitals);
  }
};

const dir = asked.get("dir");
if (dir) {
  document.documentElement.dir = dir;
}
const px = Number(asked.get("px"));
const size = px ? { width: px, height: px } : asked.has("fluid") ? {} : asked.has("part") ? { width: window.innerWidth, height: 96, partOfPage: true } : { width: window.innerWidth, height: window.innerHeight };
/** With the stylesheets of this page. */
const dress = (into: ParentNode) => into.append(...[...document.querySelectorAll("link[rel=stylesheet], style")].map((one) => one.cloneNode(true)));
/** Where React draws, and for an iframe where a portal leads: then the code runs in another window than what it draws. */
function whereTo(): { root: HTMLElement | null; portal: HTMLElement | null } {
  const own = document.getElementById("root");
  if (own && asked.get("in") === "shadow") {
    const shadow = own.attachShadow({ mode: "open" });
    dress(shadow);
    return { root: shadow.appendChild(document.createElement("div")), portal: null };
  }
  if (own && asked.get("in") === "frame") {
    const frame = document.body.appendChild(document.createElement("iframe"));
    Object.assign(frame.style, { position: "fixed", inset: "0", width: "100%", height: "100%", border: "0" });
    const inside = frame.contentDocument as Document;
    dress(inside.head);
    inside.body.style.margin = "0";
    return { root: own, portal: inside.body };
  }
  return { root: own, portal: null };
}
const { root, portal } = whereTo();
if (root && name === "a2ui") {
  createRoot(root).render(<StrictMode><Agent /></StrictMode>);
}
const shown = (tiny = false) => (whole ? whole() : specimen?.screen ? specimen.view() : <Page centered={!tiny}>{specimen?.view()}</Page>);
if (root && asked.has("sheet")) {
  createRoot(root).render(
    <StrictMode>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, max-content)" }}>
        {skinIds.map((id, i) => (
          <Stage
            key={id}
            skin={id}
            width={466}
            height={466}
            round
            ref={(stage) => {
              if (i === 0) {
                window.stage = stage;
              }
            }}
          >
            {shown()}
          </Stage>
        ))}
        {(["ink", "graphite"] as const).map((id) => (
          <Stage key={`tiny ${id}`} skin={id} width={128} height={64}>
            {shown(true)}
          </Stage>
        ))}
      </div>
    </StrictMode>,
  );
} else if (root && (specimen || whole)) {
  const stage = (
      <Stage
        {...size}
        round={asked.has("round")}
        skin={skinIds.find((id) => id === asked.get("skin")) ?? "graphite"}
        keyboard={asked.get("keyboard") === "arx" ? "arx" : undefined}
        keys={asked.get("keys") !== "off"}
        dial={asked.get("dial") === "none" ? "none" : undefined}
        app="browsers"
        title={name}
        ref={(stage) => {
          window.stage = stage;
        }}
      >
        {shown()}
      </Stage>
  );
  createRoot(root).render(
    <StrictMode>
      {asked.has("beside") && <input id="before" />}
      {portal ? createPortal(stage, portal) : stage}
      {asked.has("beside") && <input id="after" />}
    </StrictMode>,
  );
}
