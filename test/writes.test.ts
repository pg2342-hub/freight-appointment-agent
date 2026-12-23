import assert from "node:assert/strict";
import { test } from "node:test";
import { proposalFrom } from "../src/eval";

const call = (name: string, input: object, output: object = {}, ok = true) => ({ kind: "tool", name, input, output, ok }) as any;
const request = (status: string, ok = true) =>
  call("request_appointment", { load_no: "L-1", facility_id: "CHS-DC", channel: "email" }, { status, facility: "CHS-DC", local: "2026-12-09T10:00", channel: "email", confirmation: "X" }, ok);
const handOff = call("hand_off", { to: "coordinator", reason: "competing_loads", load_no: "L-1", note: "One slot, two loads." });

test("a booking made before a hand-off is reported with the hand-off", () => {
  const p = proposalFrom([request("confirmed"), handOff], "", "end_turn") as any;
  assert.equal(p.action, "handoff");
  assert.deepEqual(p.writes, [{ load: "L-1", facility: "CHS-DC", local: "2026-12-09T10:00" }]);
});

test("an existing appointment recorded before a hand-off is reported too", () => {
  const p = proposalFrom([call("record_existing_appointment", { load_no: "L-1", facility_id: "CHS-DC", local_time: "2026-12-09T10:00:00", confirmation: "X" }), handOff], "", "end_turn") as any;
  assert.deepEqual(p.writes, [{ load: "L-1", facility: "CHS-DC", local: "2026-12-09T10:00" }]);
});

test("a request the facility did not confirm, or that failed, is not a write", () => {
  const p = proposalFrom([request("question"), request("confirmed", false), handOff], "", "end_turn") as any;
  assert.deepEqual(p.writes, []);
});
