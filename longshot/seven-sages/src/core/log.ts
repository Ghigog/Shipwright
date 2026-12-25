import { has } from "longshot";
import type { Feature } from "longshot";
import log from "longshot/log";
import { notify } from "longshot/ui";

const missing = new Set<string>();

/** Whether this game build has a feature. Says so in the log once when it doesn't, so a silent feature is explained. */
export function supports(feature: Feature, forWhat: string): boolean {
  let ok = false;
  try {
    ok = has(feature);
  } catch (e) {
    log.warn(`has(${feature}) failed: ${(e as Error).message}`);
  }
  if (!ok && !missing.has(feature + forWhat)) {
    missing.add(feature + forWhat);
    log.warn(`${forWhat}: this build has no ${feature}, so it stays off`);
  }
  return ok;
}

/** A short on-screen line. A new one with the same key replaces the old. */
export function say(key: string, text: string, seconds = 4): void {
  notify(text, { key, seconds });
}
