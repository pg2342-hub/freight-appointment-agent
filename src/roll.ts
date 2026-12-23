// Rolling dates for the live demo. The seed describes the morning of Monday 2026-12-07 (the gate's threads
// arrive then). The live desk shifts every date in it forward by whole weeks, so the loads always sit in the
// coming days and dock weekdays still line up. The gate keeps the fixed seed so its answers stay stable.
import type { BetaMessageParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import type { World } from "./world";

export const SEED_TODAY = "2026-12-07";
const DAY = 86_400_000;

/** Whole weeks (in days) to move the seed so its "today" is today or within the next six days. */
export function rollDays(now: number, seedToday = SEED_TODAY): number {
  const days = Math.floor((now - Date.parse(`${seedToday}T00:00Z`)) / DAY);
  return days <= 0 ? 0 : Math.ceil(days / 7) * 7;
}

const shiftDate = (d: string, days: number) => new Date(Date.parse(`${d}T00:00Z`) + days * DAY).toISOString().slice(0, 10);

/** A copy of the world with every date (the leading YYYY-MM-DD of any string) moved by `days`. */
export function rollWorld(world: World, days: number): World {
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return v.replace(/^(\d{4}-\d{2}-\d{2})(?=$|T)/, (d) => shiftDate(d, days));
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return { ...(walk(world) as World), rolled_days: days } as World;
}

/** The seed rolled to the current week: what the nightly reset and a fresh seed write to the live store. */
export const liveWorld = (seed: World, now = Date.now()) => rollWorld(seed, rollDays(now));

/**
 * Earlier turns of a saved conversation, without thinking blocks. A thinking block's signature is bound to
 * the request it came from; after a deploy changes the prompt or tools, replaying it is a 400. Finished
 * turns do not need their thinking, so it is dropped before the history goes back to the model.
 */
export function withoutThinking(history: BetaMessageParam[]): BetaMessageParam[] {
  return history.map((m) => {
    if (m.role !== "assistant" || typeof m.content === "string") return m;
    const content = m.content.filter((b) => b.type !== "thinking" && b.type !== "redacted_thinking");
    return { ...m, content: content.length ? content : [{ type: "text", text: "(no reply text)" }] };
  });
}
