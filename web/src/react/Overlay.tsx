import { createContext, type ReactNode, useContext, useLayoutEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { type Control, Shown } from "../core/control.ts";
import { Scope, type StageCore } from "../core/stage.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import { GroundContext } from "./ground.ts";
import { LayerContext, ScopeContext } from "./Stage.tsx";

/** Around what a control opens for its own use. It closes when that can't be used any more. */
export const OpenerContext = /* @__PURE__ */ createContext<Control | null>(null);

/** What only the web has: how an app hears that it is over, and stops drawing it. */
export interface ClosedProps {
  /** As on_closed(): called once it was closed, however that happened. */
  onClosed?: (() => void) | null;
}

/** Something over the screen, with what it covers out of reach while it is there. */
export abstract class OverlayModel<O extends ClosedProps> extends Shown<O> {
  readonly scope: Scope;

  constructor(stage: StageCore, options: Complete<O>, common: CommonProps, id: string, owner = "") {
    super(stage, options, common);
    this.scope = new Scope(
      id,
      owner,
      () => this.leave(),
      () => this.canLeave(),
    );
    this.scope.shut = () => this.close();
  }
  override liesOver(): boolean {
    return true;
  }
  override wants(): string {
    return this.scope.id;
  }
  /** Whether back, or a click beside it, closes it. */
  canLeave(): boolean {
    return true;
  }
  leave(): void {
    if (this.canLeave()) {
      this.close();
    }
  }
  close(): void {
    if (!this.removed) {
      this.over = true;
      this.onStage.closeScope(this.scope, true);
      this.onStage.forget(this.scope);
      this.remove();
      this.options.onClosed?.();
    }
  }
  protected override comeBack(): void {
    this.scope.focus = null; // What it had is from the last time
    this.scope.stop = 0;
    super.comeBack();
  }
  onClosed(told: (() => void) | null): void {
    (this.options as ClosedProps).onClosed = told;
  }
  /** It is there now, with everything in it. */
  opened(): void {
    this.scope.begin?.();
  }
}

/** For what is in something open: does this once that is open, and gives how to close it, as back does. */
export function useOpenIn(begin: () => void): () => void {
  const scope = useContext(ScopeContext);
  useLayoutEffect(() => {
    if (scope) {
      scope.begin = begin;
    }
  });
  return () => scope?.leave();
}

interface CoverProps<O extends ClosedProps> {
  model: OverlayModel<O>;
  kind: string;
  label?: string;
  /** The id of what else has to be said when it comes. */
  about?: string;
  alarming?: boolean;
  opaque?: boolean;
  children: ReactNode;
}

/** Draws an overlay over the stage, and tells the stage that it is open for as long as it is there. */
export function Cover<O extends ClosedProps>(props: CoverProps<O>): ReactNode {
  const layer = useContext(LayerContext);
  return layer && createPortal(<Open {...props} />, layer);
}

/** Comes together with what is in it, so that it opens after that is known to the stage. */
function Open<O extends ClosedProps>({ model, kind, label, about, alarming = false, opaque = false, children }: CoverProps<O>): ReactNode {
  const stage = model.onStage;
  const opener = useContext(OpenerContext);
  useSyncExternalStore(stage.subscribe, stage.version, stage.version);
  const hidden = model.hidden();
  useLayoutEffect(() => {
    if (hidden) {
      return; // Or nobody could use what is under it, and see why
    }
    model.scope.opener = opener;
    stage.drawing(() => {
      stage.openScope(model.scope);
      if (stage.isOpen(model.scope)) {
        model.opened();
      }
    });
    return () => stage.drawing(() => stage.closeScope(model.scope, model.hidden()));
  }, [stage, model, hidden, opener]);
  return (
    <ScopeContext value={model.scope}>
      <OpenerContext value={null}>
        <div
          ref={(element) => {
            model.rootRef(element);
            model.scope.element = element;
            return () => {
              model.element = null;
            };
          }}
          className={`arx-cover arx-${kind}`}
          role={alarming ? "alertdialog" : "dialog"}
          aria-modal={stage.wholePage || undefined}
          aria-label={label || model.scope.id}
          aria-describedby={about}
          tabIndex={-1}
          hidden={hidden}
          inert={stage.covered(model.scope)}
          data-arx-opaque={opaque || undefined}
          onKeyDown={(event) => {
            // Without the dial's keys nobody else takes it
            if (!stage.keys && event.key === "Escape" && !event.defaultPrevented && !stage.covered(model.scope)) {
              event.preventDefault();
              event.stopPropagation();
              model.leave();
            }
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget && !stage.covered(model.scope)) {
              event.stopPropagation();
              model.leave();
            }
          }}
        >
          <GroundContext value="background">{children}</GroundContext>
        </div>
      </OpenerContext>
    </ScopeContext>
  );
}
