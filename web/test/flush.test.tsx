// When the kit asks React to draw at once, in the middle of its own work (A8), and the one place where React complains about that
import { act, fireEvent } from "@testing-library/react";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button, Fader, type FaderHandle, Toast, useStage } from "../src/index.ts";
import { query, show, tap } from "./help.tsx";

describe("drawing at once", () => {
  const complaints = vi.fn();
  beforeEach(() => {
    complaints.mockReset();
    vi.spyOn(console, "error").mockImplementation((...all: unknown[]) => complaints(String(all[0])));
  });
  afterEach(() => void vi.restoreAllMocks());

  /** Undo closes the toast, and is told before that is done: one of the callbacks that something comes after. */
  function Undoing({ how }: { how: "effect" | "layout" | "later" | "none" }): ReactNode {
    const stage = useStage();
    const [undone, setUndone] = useState(0);
    const use = () => stage.operate("undo", { op: "invoke" });
    useEffect(() => {
      if (how === "effect") {
        use();
      } else if (how === "later") {
        queueMicrotask(use);
      }
    }, []);
    useLayoutEffect(() => {
      if (how === "layout") {
        use();
      }
    }, []);
    return <><Button label={`Undone ${undone}`} /><Toast text="Gone" action="Undo" onAction={() => setUndone((n) => n + 1)} ms={100_000} /></>;
  }

  it("nobody complains when a hand, the dial or another program does it", async () => {
    const shown = show(<Undoing how="none" />);
    tap(query(".arx-toast button"));
    expect(shown.ids().join()).toContain("undone");
    shown.unmount();
    show(<Undoing how="later" />);
    await act(async () => {});
    expect(query(".arx-stage").textContent).toContain("Undone 1");
    expect(complaints).not.toHaveBeenCalled();
  });

  it.each(["effect", "layout"] as const)("React complains when an app does it while an %s of its own runs, and it's done all the same", (how) => {
    show(<Undoing how={how} />);
    expect(query(".arx-stage").textContent).toContain("Undone 1");
    expect(complaints.mock.calls.flat().filter((one) => !String(one).includes("flushSync was called from inside a lifecycle method"))).toEqual([]);
    expect(complaints).toHaveBeenCalledTimes(1);
  });

  it("nobody complains when an app sets something in an effect, through a ref", () => {
    const change = vi.fn();
    function Setting(): ReactNode {
      const fader = useRef<FaderHandle>(null);
      useEffect(() => void fader.current?.setValue(20), []);
      return <Fader label="Level" ref={fader} onChange={change} />;
    }
    show(<Setting />);
    fireEvent.focus(query("input"));
    expect(query("input").getAttribute("value")).toBe("20");
    expect(complaints).not.toHaveBeenCalled();
  });
});
