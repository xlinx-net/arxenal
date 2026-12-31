import { type ReactNode, useLayoutEffect } from "react";
import { Shown } from "../core/control.ts";
import { type Handle, type PageHandle, type PageOptions } from "../generated/options.ts";
import * as defaults from "../generated/defaults.ts";
import { define, rootProps, type ViewProps } from "../react/define.tsx";
import { GroundContext } from "../react/ground.ts";
import { useSizes } from "../react/parts.tsx";

class PageModel extends Shown<PageOptions> implements PageHandle {
  #content: HTMLElement | null = null;
  /** Whether there is more to see above and below. */
  above = false;
  below = false;
  /** There is a place for a keyboard in it. */
  reached = false;

  override wants(): string {
    return "page";
  }
  inside = (element: HTMLElement | null): void => {
    this.#content = element;
  };
  content(): HTMLElement | null {
    return this.#content;
  }
  setTitle(title: string): void {
    this.options.title = title;
    this.notify();
  }
  #go(top: number, animated: boolean): boolean {
    const { element } = this;
    if (!element) {
      return false;
    }
    const to = Math.min(Math.max(0, top), Math.max(0, element.scrollHeight - element.clientHeight));
    if (Math.abs(to - element.scrollTop) < 1) {
      return false;
    }
    if (animated && this.onStage.metrics.animate && element.scrollTo) {
      element.scrollTo({ top: to, behavior: "smooth" });
    } else {
      element.scrollTop = to;
    }
    return true;
  }
  override scrollBy(pixels: number): boolean {
    return this.#go((this.element?.scrollTop ?? 0) + pixels, true);
  }
  scrollTo(one: Handle, stop: number, animated: boolean): void {
    const element = "stopElement" in one && one instanceof Object ? (one as PageModel).stopElement(stop) : null;
    const to = element ?? one.obj();
    if (to) {
      this.#middle(to, animated);
    }
  }
  scrollToTop(): void {
    this.#go(0, false);
  }
  #middle(to: Element, animated: boolean): void {
    const { element } = this;
    if (element) {
      const [page, box] = [element.getBoundingClientRect(), to.getBoundingClientRect()];
      this.#go(element.scrollTop + box.top + box.height / 2 - page.top - page.height / 2, animated);
    }
  }
  override bringIntoView(to: Element): boolean {
    const { element } = this;
    if (!element || element.scrollHeight <= element.clientHeight) {
      return false;
    }
    this.#middle(to, true);
    return true;
  }
  /** What scrolls off a round screen would be cut at an angle. It fades instead. */
  override look = (): void => {
    const { element } = this;
    if (!element) {
      return;
    }
    const above = element.scrollTop > 0;
    const below = element.scrollHeight - element.clientHeight - element.scrollTop > 1;
    const reached = element.querySelector("button:enabled, input:enabled, [tabindex='0']") !== null;
    if (above !== this.above || below !== this.below || reached !== this.reached) {
      this.above = above;
      this.below = below;
      this.reached = reached;
      this.notify();
    }
  };
}

function PageView({ model, children }: ViewProps<PageModel>): ReactNode {
  const { title, gap, centered, height } = model.options;
  useLayoutEffect(model.look);
  useSizes(model.look, () => [model.element, model.content()]); // What is in it may grow without being drawn, such as a picture
  const page = (
    <div
      {...rootProps(model)}
      className="arx-page"
      tabIndex={model.reached ? -1 : undefined} // Firefox gives whatever scrolls a stop of its own. Where there is only text that is the way to it
      data-arx-centered={centered || undefined}
      data-arx-titled={title ? "" : undefined}
      data-arx-sheet={height > 0 || undefined}
      data-arx-ground={height > 0 ? "surface" : undefined}
      data-arx-above={model.above || undefined}
      data-arx-below={model.below || undefined}
      onScroll={model.look}
      style={height > 0 ? { height } : undefined}
    >
      {height > 0 && <span className="arx-page-handle" />}
      {title && <h1 className="arx-page-title arx-line">{title}</h1>}
      <div className="arx-column arx-page-column" ref={model.inside} style={gap >= 0 ? { gap } : undefined}>
        {height > 0 ? <GroundContext value="surface">{children}</GroundContext> : children}
      </div>
    </div>
  );
  return page;
}
export const Page = /* @__PURE__ */ define<PageOptions, PageHandle, PageModel>("page", PageModel, PageView, defaults.page);

/** Things beside each other, in the middle, on a new line when they don't fit. Has no look, and isn't a component of its own. */
export const InARow = ({ gap, children }: { gap?: number; children?: ReactNode }): ReactNode => (
  <div className="arx-in-a-row" style={gap === undefined ? undefined : { gap }}>
    {children}
  </div>
);
/** Things below each other. */
export const InAColumn = ({ gap, children }: { gap?: number; children?: ReactNode }): ReactNode => (
  <div className="arx-column" style={gap === undefined ? undefined : { gap }}>
    {children}
  </div>
);
