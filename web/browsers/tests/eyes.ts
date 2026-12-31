// What a person would see at once: something beyond the edge of the screen, and words that are cut off
import type { Page } from "@playwright/test";

export interface Seen {
  /** Drawn beyond the stage, where nothing scrolls. */
  beyond: string[];
  /** Words of which a part is hidden, with what hides them. */
  cut: string[];
}

export const look = (page: Page): Promise<Seen> =>
  page.evaluate(() => {
    const stage = document.querySelector<HTMLElement>(".arx-stage");
    const beyond = new Set<string>();
    const cut = new Set<string>();
    if (!stage) {
      return { beyond: ["no stage"], cut: [] };
    }
    const screen = stage.getBoundingClientRect();
    const nameOf = (one: Element) => `${one.tagName.toLowerCase()}.${(one.getAttribute("class") ?? "").split(" ").slice(0, 2).join(".")}`;
    const seen = (one: Element) => one.checkVisibility({ visibilityProperty: true }) && !one.closest(".arx-native, .arx-heard, [hidden]");
    // A wheel and a list turn behind a window, so their rows are cut by it, as are words that go by, and what a screen reader hears isn't drawn
    const behind = ".arx-wheel-seen, .arx-list, .arx-wheel-widest, .arx-marquee-way";
    const off = 1.01;
    const scrolls = (one: Element) => {
      for (let at: Element | null = one; at && at !== stage; at = at.parentElement) {
        const { overflowX, overflowY } = getComputedStyle(at);
        if ((["auto", "scroll"].includes(overflowY) && at.scrollHeight > at.clientHeight + 1) || (["auto", "scroll"].includes(overflowX) && at.scrollWidth > at.clientWidth + 1)) {
          return true;
        }
      }
      return false;
    };

    for (const element of stage.querySelectorAll("*")) {
      if (!seen(element) || element.closest(behind)) {
        continue;
      }
      const hiding = (way: "X" | "Y") => {
        for (let at = element.parentElement; at && at !== stage; at = at.parentElement) {
          if (getComputedStyle(at)[`overflow${way}`] !== "visible") {
            return at;
          }
        }
        return null;
      };
      const box = element.getBoundingClientRect();
      if (box.width > 0 && box.height > 0) {
        if (!hiding("X") && (box.left < screen.left - off || box.right > screen.right + off)) {
          beyond.add(`${nameOf(element)} x ${Math.round(box.left)}..${Math.round(box.right)}`);
        }
        if (!hiding("Y") && (box.top < screen.top - off || box.bottom > screen.bottom + off)) {
          beyond.add(`${nameOf(element)} y ${Math.round(box.top)}..${Math.round(box.bottom)}`);
        }
      }
      if (element instanceof HTMLInputElement && element.type !== "range" && element.scrollWidth > element.clientWidth + off && getComputedStyle(element).opacity !== "0" && !element.closest(".arx-field-part")) {
        cut.add(`${nameOf(element)} "${element.type === "password" ? "secret" : element.value}" ${element.scrollWidth} in ${element.clientWidth}`);
      }
      for (const node of element.childNodes) {
        if (!(node instanceof Text) || !node.data.trim()) {
          continue;
        }
        const range = document.createRange();
        range.selectNodeContents(node);
        const words = range.getBoundingClientRect();
        // A round screen cuts at an angle. What scrolls can be brought to its middle; what doesn't is lost. Letters don't fill their line
        if (stage.dataset.arxShape === "round" && !scrolls(element)) {
          const [half, high] = [screen.width / 2, words.height * 0.2];
          const away = Math.max(...[words.left, words.right].flatMap((x) => [words.top + high, words.bottom - high].map((y) => Math.hypot(x - screen.left - half, y - screen.top - half))));
          if (away > half + 2) {
            cut.add(`the circle "${node.data.trim()}" ${Math.round(away)} in ${half} away`);
          }
        }
        for (let at: Element | null = element; at && at !== stage.parentElement; at = at.parentElement) {
          const style = getComputedStyle(at);
          const by = at.getBoundingClientRect();
          // What scrolls shows the rest when it is asked to, but for what is so narrow that no line fits
          const wide = ["hidden", "clip"].includes(style.overflowX) && (words.left < by.left - off || words.right > by.right + off);
          const high = ["hidden", "clip"].includes(style.overflowY) && (words.top < by.top - words.height * 0.2 || words.bottom > by.bottom + words.height * 0.2);
          if (wide || high) {
            cut.add(`${nameOf(at)} "${node.data.trim()}" ${wide ? `${Math.round(words.width)} in ${Math.round(by.width)} wide` : `${Math.round(words.height)} in ${Math.round(by.height)} high`}`);
            break;
          }
          if (["auto", "scroll"].includes(style.overflowY) || ["auto", "scroll"].includes(style.overflowX)) {
            break;
          }
        }
      }
    }
    return { beyond: [...beyond], cut: [...cut] };
  });
