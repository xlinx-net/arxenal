// Written by scripts/generate.ts from ../catalogue. Change that, and run it again.
import type { Skin } from "../core/theme.ts";
import { graphite } from "./skins/graphite.ts";
import { paper } from "./skins/paper.ts";
import { hairline } from "./skins/hairline.ts";
import { bubble } from "./skins/bubble.ts";
import { ink } from "./skins/ink.ts";
import { console } from "./skins/console.ts";
import { xlinx } from "./skins/xlinx.ts";

export const skinIds = ["graphite", "paper", "hairline", "bubble", "ink", "console", "xlinx"] as const;
export type SkinId = (typeof skinIds)[number];
export const skins: Record<SkinId, Skin> = { graphite, paper, hairline, bubble, ink, console, xlinx };
