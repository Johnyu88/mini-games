// PROTOTYPE - NOT FOR PRODUCTION
// Question: 只靠推理就能解、越解越難的盤面，會不會讓人想一直玩下一盤？
// Date: 2026-12-21
// Makes boards off the page's thread, so a big board never freezes a tap. Same engine, same seed.
importScripts('puzzle.js');
function rngFrom(s) {
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
onmessage = (e) => {
  const { id, n, k, seed, minTier, maxTier, tries, reshapes, singleton } = e.data;
  const rng = rngFrom(seed);
  let board = null;
  for (let round = 0; round < 8 && !board; round++) board = Puzzle.generate(n, k, rng, { minTier, maxTier, tries, reshapes, singleton });
  postMessage({ id, board });
};
