// Writes seed.sql: resets the demo world (rolled to the current week) and clears bookings. Run: npx tsx scripts/seed_sql.ts > seed.sql
import seed from "../seed/world.json" with { type: "json" };
import { liveWorld } from "../src/roll";
import type { World } from "../src/world";

const doc = JSON.stringify(liveWorld(seed as unknown as World));
const q = (s: string) => `'${s.replaceAll("'", "''")}'`;
console.log(`DELETE FROM events;\nINSERT OR REPLACE INTO world (id, doc, updated_at) VALUES (1, ${q(doc)}, datetime('now'));`);
