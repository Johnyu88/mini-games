// PROTOTYPE - NOT FOR PRODUCTION
// Question: 只靠推理就能解、越解越難的盤面，會不會讓人想一直玩下一盤？
// Date: 2026-12-21
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address); board N is the same for everyone with the same seed
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- the climb: how many boards each stage lasts (boards solved, in order) ----
  // A 5x5, one cat, only "只剩這幾格"            B 6x6, needs "鎖在一條線"
  // C 7x7, needs "放了會擋住"                     D 8x8 and E 9x9, may need "幾塊一起算"
  // F 8x8 two cats (taught first), G 9x9 two cats, then 10x10 two cats for good
  len_a: { value: 3, min: 1, max: 20, step: 1 },
  len_b: { value: 5, min: 1, max: 20, step: 1 },
  len_c: { value: 6, min: 1, max: 20, step: 1 },
  len_d: { value: 5, min: 1, max: 20, step: 1 },
  len_e: { value: 5, min: 1, max: 20, step: 1 },
  len_f: { value: 5, min: 1, max: 20, step: 1 },
  len_g: { value: 6, min: 1, max: 20, step: 1 },

  // ---- the generator (how hard it works to shape a board; more = slower, never easier) ----
  tries: { value: 6, min: 1, max: 30, step: 1 },          // fresh layouts per attempt
  reshapes: { value: 400, min: 50, max: 2000, step: 50 }, // border moves per layout

  // ---- feel ----
  drag_mark: { value: 1, min: 0, max: 1, step: 1 },          // 1: dragging across cells marks ✕ on each
  pop_gap: { value: 0.07, min: 0, max: 0.3, step: 0.01 },    // seconds between cats popping up in the solve wave, per cell of distance
  pop_time: { value: 0.45, min: 0.1, max: 1.5, step: 0.05 }, // seconds for one cat's pop
  deepen: { value: 0.35, min: 0, max: 1, step: 0.05 },       // how much the region colours deepen when solved
  hint_time: { value: 7, min: 2, max: 20, step: 0.5 },       // seconds a hint's highlight stays
  blocked_wash: { value: 0.2, min: 0, max: 0.6, step: 0.02 }, // grey on cells a placed cat already rules out
};
