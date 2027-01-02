import { flushSync } from "react-dom";
import {
  type CSSProperties,
  createContext,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { type SkinId, skins } from "../generated/skins.ts";
import { dialKinds, dialTurnsOnly as turnsOnly } from "../generated/metrics.ts";
import type { ReasonWords } from "../core/reasons.ts";
import type { Words } from "../core/words.ts";
import { type Clock, realClock, type Scope, StageCore } from "../core/stage.ts";
import type { Arrow } from "../core/control.ts";
import { isElement, tabbableIn } from "../core/dom.ts";
import type { DocumentGroup, DocumentOptions } from "../core/semantics.ts";
import { columnOf, metricsOf, type Skin, skinFor, skinProperties, stronger, tinyRow } from "../core/theme.ts";

export interface StageProps {
  /**
   * One of the kit's six skins, or your own. Of several, such as all that `loadSkins()` gives, it is the first that is as dark or as light as the system, and another one once that changes. Without one
   * of that form it is the first of all. Who asked the system for more contrast gets stronger lines in any skin.
   */
  skin?: SkinId | Skin | readonly (SkinId | Skin)[];
  /** Pixels. Left out, it is as wide as what it is in, and as high as what is in it. */
  width?: number;
  height?: number;
  /** The screen is a circle. */
  round?: boolean;
  /** `dial`: a screen without touch, on which a pointer does nothing. What a tiny one is, unless this says otherwise. */
  input?: "touch" | "dial";
  /** `auto` follows what the person set for reduced motion. */
  motion?: "auto" | "none";
  /** Of all sizes, which also grow with the text size that a person set in the browser. 1 is a screen of 466 pixels; left out, it follows the shorter side, or is 0.7 without a size. */
  scale?: number;
  /** What the system draws over at the edges, in pixels. */
  insetTop?: number;
  insetBottom?: number;
  /**
   * Which page of the app this is. Its key in the affordance document is another one whenever this changes, so that what
   * somebody wanted on the last page isn't done on this one. Left out, a page is another one only once nothing is left of
   * what was on it.
   */
  page?: string;
  /** The app's id and its name for the affordance document. */
  app?: string;
  title?: string;
  /** The sections of this page for that document, and what each control in them is called there. The page itself doesn't change by it. */
  groups?: readonly DocumentGroup[];
  /** Something that is different after each start, so that keys from before it aren't taken for those of now. */
  boot?: string;
  /**
   * The stage is all that there is on the page, as on a device, and not a part of it. Then what opens says so to a screen reader (`aria-modal`), which leaves out
   * everything else. A dialog holds a keyboard's Tab either way.
   */
  wholePage?: boolean;
  /** Whether arrows, Enter, Space and Escape are the dial while the page's focus is in here. */
  keys?: boolean;
  /**
   * What is turned. By this the kit knows whether it can be pressed: a watch's crown and bezel only turn. `none`: this device has nothing of the kind, such as a phone. Then no
   * mark of the dial is drawn after a touch or a click, and nothing looks as if it waited to be turned. A keyboard has its mark all the same, from the first key on.
   */
  dial?: keyof typeof dialKinds | null;
  /**
   * It is a part of a page that isn't the kit's, such as one control among what the app draws itself, and no small screen: it is never tiny because it is low. Its sizes are those
   * of the screen that the page is on, which is the window here, and only its width and height are its own. `scale` goes before that.
   */
  partOfPage?: boolean;
  /** The dial can't be pressed: then a click beside all controls presses the one with the mark. Left out, it goes by `dial`. */
  dialTurnsOnly?: boolean;
  /**
   * What a person types with. `platform`: a real keyboard, or the one that the system shows. `arx`: there is none, so fields open the
   * kit's own. Left out, it is `arx` for a screen without touch, such as a kiosk with a knob.
   */
  keyboard?: "platform" | "arx";
  /** Other words for the reasons why a field won't do, by their ids in `reasonWords`: another language. {now} is where a value goes. */
  reasons?: ReasonWords;
  /** Other words for all else that the kit says itself, by their ids in `words`. One that is counted can have a form for each number. */
  words?: Words;
  /** Which language `words` are in, as HTML's `lang` says it, for its forms of numbers. */
  language?: string;
  /** What tells how long something is held. For tests, which hand in their own instead of waiting. */
  clock?: Clock;
  children?: ReactNode;
  ref?: Ref<StageCore>;
}

const StageContext = /* @__PURE__ */ createContext<StageCore | null>(null);
export const ScopeContext = /* @__PURE__ */ createContext<Scope | null>(null);
/** Where what lies over the rest is drawn. null until the page is there. */
export const LayerContext = /* @__PURE__ */ createContext<HTMLElement | null>(null);

/** The stage around a component. */
export function useStage(): StageCore {
  const stage = useContext(StageContext);
  if (!stage) {
    throw new Error("The kit's components have to be inside a <Stage>");
  }
  return stage;
}

const arrows: Record<string, Arrow> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };

/** Old browsers only say 229. */
export const isComposing = (event: KeyboardEvent): boolean => event.nativeEvent.isComposing || event.keyCode === 229;
/** Drawn by the kit, and not by the app in one of its pages. */
const isArx = (element: Element): boolean => /(^|\s)arx-/.test(element.getAttribute("class") ?? "");

const typesText = (element: HTMLElement) =>
  (element.isContentEditable || element.matches("textarea, select, input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button])"));

const isServer = () => false;
/** Whether the system says so, such as that it is dark. It may say something else later. A server knows nothing of it. */
function useAsked(what: string): boolean {
  const follow = useCallback((changed: () => void) => {
    const query = window.matchMedia?.(what);
    query?.addEventListener("change", changed);
    return () => query?.removeEventListener("change", changed);
  }, [what]);
  return useSyncExternalStore(follow, () => window.matchMedia?.(what).matches ?? false, isServer);
}

/** One screen of components: its skin, its dial, and what is on it. */
export function Stage({ skin = "graphite", ...props }: StageProps): ReactNode {
  const dark = useAsked("(prefers-color-scheme: dark)");
  const all = (Array.isArray(skin) ? skin : [skin]) as readonly (SkinId | Skin)[];
  const own = all.map((one) => (typeof one === "string" ? skins[one] : one));
  const one = skinFor(own, dark) ?? skins.graphite;
  return <SkinStage {...props} skin={one} styled={typeof all[own.indexOf(one)] !== "object"} />;
}

export interface SkinStageProps extends Omit<StageProps, "skin"> {
  /** The skin itself, such as `paper` from `@xlinx/arxenal/skins/paper`, or several: one for the dark and one for the light. */
  skin: Skin | readonly Skin[];
  /** Its colours are in a stylesheet of the page, as those of the kit are in `styles.css`, or in `skins/paper.css`. Left out, the stage brings them along. */
  styled?: boolean;
}
/**
 * The same for a page that only ships the one skin that it uses: `Stage` knows all six by their names, so they are all in it. With `base.css` in place of
 * `styles.css` the page has the styles of none but that one.
 */
export function SkinStage({ styled: isStyled = false, ...props }: SkinStageProps): ReactNode {
  const dark = useAsked("(prefers-color-scheme: dark)");
  const more = useAsked("(prefers-contrast: more)");
  const given = ("id" in props.skin ? props.skin : skinFor(props.skin, dark)) as Skin;
  const skin = useMemo(() => (more ? stronger(given) : given), [given, more]);
  const styled = isStyled && !more; // No stylesheet has the stronger ones
  const { width, height, page, app, title, groups, boot, keys = true, wholePage = false, dial, partOfPage = false, reasons, words, language = "en", clock = realClock, children, ref } = props;
  const noDial = dial === "none";
  const dialTurnsOnly = !noDial && (props.dialTurnsOnly ?? (dial ? dialKinds[dial] : turnsOnly));
  const [measured, setMeasured] = useState(360);
  const still = useAsked("(prefers-reduced-motion: reduce)");
  const [text, setText] = useState(1);
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  const [screen, setScreen] = useState<number | null>(null);
  const metrics = metricsOf(props, measured, still, text, screen);
  const keyboard = props.keyboard ?? (metrics.input === "dial" ? "arx" : "platform");
  const [stage] = useState(() => Object.assign(new StageCore(skin, metrics, page), { keys, noDial, wholePage, keyboard, reasons: reasons ?? {}, words: words ?? {}, language, clock, flush: flushSync }));
  const pointing = useRef(false);
  /** What came down last was a finger, and no mouse. */
  const byFinger = useRef(false);
  /** The key that is the dial held down. */
  const pressing = useRef("");
  const version = useSyncExternalStore(stage.subscribe, stage.version, stage.version);
  useImperativeHandle(ref, () => stage, [stage]);

  // Components draw with the skin and the sizes, so they get them before they are drawn
  const look = JSON.stringify([metrics, skin, keyboard, noDial, reasons, words, language]);
  const drawn = useRef(look);
  const named = useRef<DocumentOptions>({});
  useLayoutEffect(() => stage.drawing(() => {
    stage.keys = keys;
    stage.wholePage = wholePage;
    stage.dialTurnsOnly = dialTurnsOnly;
    stage.noDial = noDial;
    stage.keyboard = keyboard;
    stage.reasons = reasons ?? {};
    stage.words = words ?? {};
    stage.language = language;
    stage.clock = clock;
    stage.setPage(page);
    // Only what is new here: the rest is what the app told the registry itself
    const last = named.current;
    const regrouped = last.groups !== groups && JSON.stringify(last.groups) !== JSON.stringify(groups);
    if (last.app !== app || last.title !== title || last.boot !== boot || regrouped) {
      stage.registry.options = {
        ...stage.registry.options,
        ...(last.app === app ? {} : { app }),
        ...(last.title === title ? {} : { title }),
        ...(last.boot === boot ? {} : { boot }),
        ...(regrouped ? { groups } : {}),
      };
      named.current = { app, title, boot, groups };
      stage.registry.changed();
    }
    if (drawn.current !== look) {
      drawn.current = look;
      stage.restyle(skin, metrics);
    }
  }));
  useLayoutEffect(() => stage.drawing(() => stage.settleDom()), [stage, version]);
  useLayoutEffect(() => stage.settleOwed());

  useEffect(() => {
    // How large a person wants text. Not by rem, as many pages set that for themselves, and only this is the browser's own
    const probe = stage.root?.ownerDocument.createElement("span");
    if (!probe || !stage.root) {
      return;
    }
    probe.className = "arx-text-size";
    probe.setAttribute("aria-hidden", "true");
    probe.textContent = "0";
    stage.root.append(probe);
    const look = () => {
      const size = Number.parseFloat(getComputedStyle(probe).fontSize);
      setText(size > 0 ? size / 16 : 1);
    };
    look();
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(look);
    watch?.observe(probe);
    return () => {
      watch?.disconnect();
      probe.remove();
    };
  }, [stage]);

  useLayoutEffect(() => {
    const page = stage.root?.ownerDocument.defaultView;
    if (!partOfPage || !page) {
      return;
    }
    const look = () => setScreen(Math.min(page.innerWidth, page.innerHeight) || null);
    look();
    page.addEventListener("resize", look);
    return () => page.removeEventListener("resize", look);
  }, [stage, partOfPage]);

  const fluid = width === undefined && height === undefined;
  useEffect(() => {
    if (!fluid || typeof ResizeObserver === "undefined" || !stage.root) {
      return;
    }
    const watch = new ResizeObserver(([entry]) => {
      const now = Math.round(entry?.contentRect.width ?? 0);
      if (now > 0) {
        setMeasured(now);
      }
    });
    watch.observe(stage.root);
    return () => watch.disconnect();
  }, [fluid, stage]);

  const root = useCallback(
    (element: HTMLElement | null) => {
      stage.root = element;
    },
    [stage],
  );

  /** Tab goes around in what is open, as nothing under it can be used. */
  const holdTab = (event: KeyboardEvent<HTMLElement>) => {
    const around = stage.open()?.element;
    if (event.key !== "Tab" || !around || event.defaultPrevented || event.ctrlKey || event.metaKey || !isElement(event.target)) {
      return;
    }
    const all = tabbableIn(around);
    const at = all.indexOf(event.target);
    const leaves = event.shiftKey ? at <= 0 : at === all.length - 1 || !around.contains(event.target);
    // Safari's Tab goes past buttons to the next text, which may be outside, and only Option and Tab goes to all. What isn't the kit's may have places of its own inside
    if (leaves || (at >= 0 && isArx(event.target))) {
      event.preventDefault();
      const to = event.shiftKey ? all.at(at < 0 ? -1 : at - 1) : all[(at + 1) % all.length];
      to?.focus();
      if (to === event.target) {
        stage.focusCame(to, true); // There is only this one. The page says nothing then, but a person used Tab and has to see where they are
      }
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    holdTab(event);
    // While an input method composes, every key is for that
    if (!stage.keys || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || isComposing(event) || !isElement(event.target)) {
      return;
    }
    const own = stage.isStop(event.target);
    if (!own && (typesText(event.target) || event.target.matches("input") || (!isArx(event.target) && event.key !== "Escape"))) {
      return; // What the app has in here and can have the focus does what it always does with its keys. Only Escape still goes back
    }
    const arrow = arrows[event.key];
    let used = false;
    if (arrow) {
      const down = stage.handOn();
      const one = down ?? stage.focused();
      const turned = stage.turn((down || stage.held()) && one ? one.arrow(arrow) : arrow === "right" || arrow === "down" ? 1 : -1);
      used = turned || own; // At the end of the page an arrow does nothing, and never what the browser would do with it
    } else if (event.key === "Enter" || event.key === " ") {
      // Something of the app's own, such as a link, does what it always does
      if (!event.target.matches("a, button, input, summary") || own) {
        used = true;
        if (!event.repeat && !(event.key === "Enter" && stage.enter())) {
          pressing.current = event.key;
          stage.pressDown(event.timeStamp);
        }
      }
    } else if (event.key === "Escape") {
      used = stage.back() || stage.isCovered(); // What can't be left keeps it from what is around the stage
    }
    if (used) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  const onKeyUp = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === pressing.current) {
      pressing.current = "";
      stage.pressUp(event.timeStamp);
    }
    if (stage.keys && event.key === " " && isElement(event.target) && stage.isStop(event.target)) {
      event.preventDefault(); // Some browsers click a button now, and it was pressed already
    }
  };
  const onFocus = (event: FocusEvent<HTMLElement>) => stage.focusCame(event.target, !pointing.current);
  const onClick = (event: MouseEvent<HTMLElement>) => {
    const at = event.target;
    if (metrics.input === "touch" && isElement(at) && !at.closest("[data-arx-own], a, button, input, select, textarea, label")) {
      // A mouse is exact, and nobody has to help it
      const near = byFinger.current && event.detail > 0 ? stage.smallPart(event.clientX, event.clientY) : null;
      if (near) {
        near.element.dispatchEvent(new (near.element.ownerDocument.defaultView ?? window).MouseEvent("click", { bubbles: true, cancelable: true, detail: 1, clientX: near.x, clientY: near.y }));
      } else {
        stage.tappedBeside();
      }
    }
  };

  const covered = stage.covered(null);
  return (
    <StageContext value={stage}>
      <LayerContext value={layer}>
        <div
          ref={root}
          className="arx-stage"
          data-arx-skin={skin.id}
          data-arx-contrast={more ? "more" : undefined}
          data-arx-ground="background"
          data-arx-tone="primary"
          data-arx-surface={skin.surface}
          data-arx-track={skin.track}
          data-arx-thumb={skin.thumb}
          data-arx-focus={skin.states.focus}
          data-arx-capitals={skin.capitals || undefined}
          data-arx-bit={skin.one_bit || undefined}
          data-arx-shape={metrics.round ? "round" : "flat"}
          data-arx-fluid={fluid || undefined}
          data-arx-tiny={metrics.tiny || undefined}
          data-arx-input={metrics.input}
          data-arx-still={!metrics.animate || undefined}
          tabIndex={-1}
          style={
            {
              ...(styled ? {} : skinProperties(skin)),
              "--arx-scale": metrics.scale,
              "--arx-column": `${columnOf(metrics)}px`,
              "--arx-screen-width": `${metrics.width}px`,
              "--arx-screen-height": `${metrics.height}px`,
              ...(metrics.tiny ? { "--arx-tiny-row": `${tinyRow(metrics)}px` } : {}),
              "--arx-inset-top": `${metrics.insetTop}px`,
              "--arx-inset-bottom": `${metrics.insetBottom}px`,
              ...(fluid ? {} : { width: metrics.width, height: metrics.height }),
            } as CSSProperties
          }
          onPointerDownCapture={(event) => {
            pointing.current = true;
            byFinger.current = event.pointerType === "touch";
            if (isElement(event.target)) {
              stage.fingerCame(event.pointerId, event.target);
            }
          }}
          onPointerUpCapture={(event) => stage.fingerWent(event.pointerId, true)}
          onPointerCancelCapture={(event) => stage.fingerWent(event.pointerId, false)}
          onKeyDownCapture={(event) => {
            stage.asked = true;
            // Escape goes back from what a finger did, and says of nothing where it is
            if (!/^(?:Shift|Control|Alt|Meta)$/.test(event.key) && !(event.key === "Escape" && stage.isQuiet())) {
              stage.usedKeys();
            }
            pointing.current = false;
          }}
          onClickCapture={(event) => {
            stage.asked = true;
            pointing.current = false; // It ends here. By now what it is on has the page's focus.
            if (event.detail !== 0 && stage.isLostClick()) {
              event.stopPropagation(); // Something came over it, or it was off for a while: the finger has to come down anew
              event.preventDefault();
            }
          }}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          onFocus={onFocus}
          onBlur={(event) => stage.focusLeft(event.relatedTarget)}
          onClick={onClick}
        >
          <div className="arx-screen" inert={covered}>
            {children}
          </div>
          <div className="arx-layer" ref={setLayer} />
          {stage.shown().map(({ key, node }) => (
            <div key={key} className="arx-shown">
              {node}
            </div>
          ))}
        </div>
      </LayerContext>
    </StageContext>
  );
}
