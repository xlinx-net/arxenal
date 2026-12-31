// What of the page is around something. A stage may be in a shadow root, or be drawn into the page of an iframe by a portal: then the `document` and the classes
// such as `Element` of the window that the code runs in are others than its own.

/** Whether it is an element, of whichever window. */
export const isElement = (one: unknown): one is HTMLElement => typeof one === "object" && one !== null && "nodeType" in one && one.nodeType === 1;

/** What has the page's focus, as seen from there: in a shadow root what has it inside of that. null if only the body has it. */
export function activeFrom(element: Element | null): HTMLElement | null {
  const root = element?.getRootNode() as (Document | ShadowRoot) | undefined;
  const active = root && "activeElement" in root ? root.activeElement : null;
  return isElement(active) && active !== element?.ownerDocument.body ? active : null;
}

/** Whether it can have the page's focus: it is there, on, and nothing hides it or puts it out of reach. */
export const canHaveFocus = (element: HTMLElement): boolean => element.isConnected && !element.matches(":disabled") && element.closest("[hidden], [inert]") === null;

/** What a keyboard's Tab comes to in there, in order. */
export const tabbableIn = (around: HTMLElement): HTMLElement[] =>
  [...around.querySelectorAll<HTMLElement>("a[href], area[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable], [tabindex]")].filter(
    (one) => one.tabIndex >= 0 && canHaveFocus(one) && one.checkVisibility?.({ visibilityProperty: true }) !== false,
  );
