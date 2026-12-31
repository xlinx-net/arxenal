// Surfaces of an agent in a page of an app's own. A test hands in messages, and sees in window.told what would go back
import type { ReactNode } from "react";
import { A2uiRenderer, A2uiSurface } from "../../src/a2ui.ts";

declare global {
  interface Window {
    /** Hands in messages of A2UI. */
    receive: (messages: unknown) => void;
  }
}

const renderer = new A2uiRenderer({ now: () => 0, send: (message, along) => void window.told.push({ ...message, ...along }) });
window.receive = (messages) => renderer.receive(messages);
renderer.receive({ version: "1.0", createSurface: { surfaceId: "main", catalogId: "https://arxenal.net/a2ui/arxenal.catalog.json" } });

export const Agent = (): ReactNode => (
  <div style={{ display: "grid", gap: 12, padding: 12, justifyItems: "start" }}>
    <input id="mine" aria-label="The app's own" />
    <A2uiSurface
      renderer={renderer}
      surfaceId="main"
      width={340}
      height={320}
      app="browsers"
      ref={(stage) => {
        window.stage = stage;
      }}
    />
    <button id="after" type="button" onClick={() => void window.told.push("after")}>
      The app's own
    </button>
  </div>
);
