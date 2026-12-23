import assert from "node:assert/strict";
import { test } from "node:test";
import world from "../seed/world.json" with { type: "json" };
import { liveWorld, rollDays, rollWorld, withoutThinking } from "../src/roll";
import { MemoryStore } from "../src/store";
import { runTool } from "../src/tools";
import type { World } from "../src/world";

const W = world as unknown as World;
const at = (iso: string) => Date.parse(iso);

test("the roll is whole weeks, never backwards, and puts the seed's Monday today or later", () => {
  assert.equal(rollDays(at("2026-12-01T12:00Z")), 0);
  assert.equal(rollDays(at("2026-12-07T15:00Z")), 0);
  assert.equal(rollDays(at("2026-12-08T09:00Z")), 7);
  assert.equal(rollDays(at("2026-12-14T09:00Z")), 7);
  assert.equal(rollDays(at("2026-12-23T09:00Z")), 21);
  for (let d = 0; d < 60; d++) {
    const now = at("2026-12-07T09:00Z") + d * 86_400_000;
    const days = rollDays(now);
    assert.equal(days % 7, 0);
    const monday = at("2026-12-07T00:00Z") + days * 86_400_000;
    assert.ok(monday >= now - 86_400_000 && monday - now < 7 * 86_400_000, `day ${d}`);
  }
});

test("every date in the world moves, times and everything else stay", () => {
  const r = rollWorld(W, 21);
  const l = r.loads.find((x) => x.load_no === "L-20401")!;
  assert.equal(l.pickup.appt, "2026-12-29T06:00");
  assert.equal(l.delivery.window_start, "2026-12-30T00:00");
  assert.equal(l.delivery.window_end, "2026-12-31T23:59");
  const hol = r.facilities.find((f) => f.holidays.length)!;
  assert.deepEqual(hol.holidays, W.facilities.find((f) => f.id === hol.id)!.holidays.map((h) => new Date(Date.parse(h) + 21 * 86_400_000).toISOString().slice(0, 10)));
  assert.equal(JSON.stringify(r).match(/2026-12-0\d/g), null);
  assert.equal(r.company.name, W.company.name);
  assert.equal(W.loads.find((x) => x.load_no === "L-20401")!.pickup.appt, "2026-12-08T06:00", "the seed itself is not changed");
});

test("a load in the rolled world can still be booked a few weeks on", async () => {
  const now = at("2026-12-23T15:00Z");
  const s = new MemoryStore(liveWorld(W, now), now);
  const slots = (await runTool("get_open_slots", { facility_id: "CIN-RCV", from_local: "2026-12-30T00:00", to_local: "2026-12-31T23:59" }, s)).output as any;
  assert.ok((slots.slots ?? slots).length > 0, JSON.stringify(slots).slice(0, 200));
});

test("saved history loses its thinking blocks and keeps everything else", () => {
  const h = withoutThinking([
    { role: "user", content: "PO-40101 is late" },
    { role: "assistant", content: [{ type: "thinking", thinking: "x", signature: "sig" }, { type: "tool_use", id: "t1", name: "find_load", input: {} }] },
    { role: "user", content: [{ type: "tool_result", tool_use_id: "t1", content: "{}" }] },
    { role: "assistant", content: [{ type: "redacted_thinking", data: "x" }] },
  ] as any);
  assert.deepEqual((h[1].content as any[]).map((b) => b.type), ["tool_use"]);
  assert.deepEqual((h[3].content as any[]).map((b) => b.type), ["text"]);
  assert.equal(h[0].content, "PO-40101 is late");
});
