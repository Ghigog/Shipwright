// Plays the player on the sage select screen. (Bench only.)
import type { FakeGame } from "longshot/testing";

interface Drawn {
  props?: { focusKey?: string; onPress?: () => void; children?: unknown[] };
}
interface Screen {
  element: unknown;
  isMounted: boolean;
}
export interface Bench {
  held: boolean;
  mounted?: Screen[];
  onMount: ((screen: Screen) => void) | null;
}
const SAGES = ["rauru", "saria", "darunia", "ruto", "impa", "nabooru", "zelda"];

/** Presses the drawn control with this focusKey. False when none is drawn. */
export function press(node: unknown, key: string): boolean {
  const { props } = (node ?? {}) as Drawn;
  if (props?.focusKey === key && props.onPress) return props.onPress(), true;
  return (props?.children ?? []).flat().some((c) => press(c, key));
}

/** Picks this sage, by their place in SAGES, when the screen opens. */
export function pick(game: FakeGame, sage: number): void {
  (game as unknown as Bench).onMount = (screen) => {
    if (press(screen.element, `sage-${SAGES[sage]}`)) press(screen.element, "begin");
  };
}
