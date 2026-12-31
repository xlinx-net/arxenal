import { type ReactNode, StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Page, type SkinId, skinIds, skins, Stage, type StageCore } from "../src/index.ts";
import { groups } from "../src/generated/groups.ts";
import "../src/styles.css";
import "./index.css";
import { A2uiPage } from "./a2ui.tsx";
import { groupPages, type Specimen, specimens, wholePages } from "./specimens.tsx";

function Frame({ skin, one, round, frame, keyboard }: { skin: SkinId; one: Specimen; round: boolean; frame?: React.Ref<StageCore>; keyboard?: "platform" | "arx" }): ReactNode {
  return (
    <Stage skin={skin} keyboard={keyboard} width={round ? 466 : 390} height={round ? 466 : 640} scale={round ? 1 : 0.8} round={round} app="demo" title="Demo" ref={frame}>
      {one.screen ? one.view() : <Page centered>{one.view()}</Page>}
    </Stage>
  );
}

/** Once, as the address follows what is shown. */
const asked = new URLSearchParams(location.search);

function Demo(): ReactNode {
  const [skin, setSkin] = useState<SkinId>(skinIds.find((id) => id === asked.get("skin")) ?? "graphite");
  const [name, setName] = useState(asked.get("one") ?? "page");
  const [all, setAll] = useState(asked.has("all"));
  const [keys, setKeys] = useState(asked.has("keys"));
  const keyboard = keys ? "arx" : "platform";
  const [offered, setOffered] = useState("");
  const round = useRef<StageCore>(null);
  const flat = useRef<StageCore>(null);
  const page = groupPages[name] ?? wholePages[name];
  const one = page ? { name, screen: true, view: page } : specimens.find((specimen) => specimen.name === name);

  useEffect(() => {
    const { current } = round;
    if (!current) {
      return;
    }
    const tell = () => setOffered(JSON.stringify(current.registry, null, 2));
    tell();
    return current.registry.onChange(tell);
  }, [name]);
  useEffect(() => {
    history.replaceState(null, "", `?one=${encodeURIComponent(name)}&skin=${skin}${all ? "&all" : ""}${keys ? "&keys" : ""}`);
  }, [name, skin, all, keys]);

  useEffect(() => {
    window.arx = [round.current, flat.current].filter((stage) => stage !== null);
  });
  const agent = name === "a2ui";
  if (!one && !agent) {
    return null;
  }
  const dial = (use: (stage: StageCore) => void) => () => {
    for (const stage of [round.current, flat.current]) {
      if (stage) {
        use(stage);
      }
    }
  };
  if (one && asked.get("sheet") === "tiny") {
    // As on an OLED, four times as large. One with a dial and one that a pointer can use
    return (
      <div className="demo-sheet" style={{ zoom: 4 }}>
        {(["ink", "graphite"] as const).map((id) => (
          <Stage key={id} skin={id} width={128} height={64} input={id === "ink" ? "dial" : "touch"} ref={id === "ink" ? round : flat}>
            {one.screen ? one.view() : <Page>{one.view()}</Page>}
          </Stage>
        ))}
      </div>
    );
  }
  if (one && asked.get("sheet") === "wide") {
    return (
      <Stage skin={skin} width={800} height={480} keyboard={keyboard} ref={flat}>
        {one.screen ? one.view() : <Page>{one.view()}</Page>}
      </Stage>
    );
  }
  if (one && asked.has("sheet")) {
    return (
      <div className="demo-sheet" style={{ "--arx-font": "Poppins, system-ui" } as React.CSSProperties}>
        {skinIds.map((id) => (
          <Frame key={id} skin={id} keyboard={keyboard} one={one} round={asked.get("sheet") !== "flat"} />
        ))}
      </div>
    );
  }
  return (
    <div className="demo">
      <nav>
        <h2>From an agent</h2>
        <button type="button" aria-current={agent || undefined} onClick={() => setName("a2ui")}>
          Messages of A2UI
        </button>
        <h2>Together</h2>
        {Object.keys(wholePages).map((whole) => (
          <button key={whole} type="button" aria-current={whole === name || undefined} onClick={() => setName(whole)}>
            {whole}
          </button>
        ))}
        {Object.entries(groups).map(([group, names]) => (
          <section key={group}>
            <h2>{group}</h2>
            {groupPages[group] && (
              <button type="button" aria-current={group === name || undefined} onClick={() => setName(group)}>
                <em>a whole page</em>
              </button>
            )}
            {names.map((component) => (
              <button key={component} type="button" aria-current={component === name || undefined} onClick={() => setName(component)}>
                {component}
              </button>
            ))}
          </section>
        ))}
      </nav>
      <main>
        <div className="demo-bar">
          {skinIds.map((id) => (
            <button key={id} type="button" aria-pressed={id === skin} onClick={() => setSkin(id)}>
              {skins[id].name}
            </button>
          ))}
          {one && (
            <>
              <button type="button" aria-pressed={all} onClick={() => setAll(!all)}>
                All six
              </button>
              <button type="button" aria-pressed={keys} onClick={() => setKeys(!keys)}>
                The kit's keyboard
              </button>
              <hr />
              <button type="button" onClick={dial((stage) => stage.turn(-1))}>
                Turn back
              </button>
              <button type="button" onClick={dial((stage) => stage.turn(1))}>
                Turn on
              </button>
              <button type="button" onClick={dial((stage) => stage.press())}>
                Press
              </button>
              <button type="button" onClick={dial((stage) => stage.back())}>
                Back
              </button>
            </>
          )}
        </div>
        {agent && <A2uiPage skin={skin} />}
        {one && (
          <>
            <div className="demo-frames">
              <Frame key={`round ${name}`} skin={skin} keyboard={keyboard} one={one} round frame={round} />
              <Frame key={`flat ${name}`} skin={skin} keyboard={keyboard} one={one} round={false} frame={flat} />
              {all && skinIds.map((id) => id !== skin && <Frame key={`${id} ${name}`} skin={id} keyboard={keyboard} one={one} round />)}
            </div>
            <h2>What it offers others</h2>
            <pre>{offered}</pre>
          </>
        )}
      </main>
    </div>
  );
}

/** For trying things from the browser's console: arx.turn(1), arx.press(). */
declare global {
  interface Window {
    arx?: StageCore[];
  }
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <Demo />
    </StrictMode>,
  );
}
