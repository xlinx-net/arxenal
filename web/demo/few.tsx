import { Children, type ReactNode } from "react";
import { useStage } from "../src/index.ts";

/** A round screen has room for fewer at once: what is more would lose its words at the corners. */
export const Few = ({ round, children }: { round: number; children: ReactNode }): ReactNode => (useStage().metrics.round ? Children.toArray(children).slice(0, round) : children);
