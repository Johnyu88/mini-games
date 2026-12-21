// PROTOTYPE - NOT FOR PRODUCTION
// Question: 只靠推理就能解、越解越難的盤面，會不會讓人想一直玩下一盤？
// Date: 2026-12-21
//
// 躲貓貓's puzzle engine: the board, a generator, and a solver that only uses deductions a person
// makes. A board is accepted only when this solver finishes it from the empty board, so every
// board is provably solvable by reasoning alone, with exactly one answer, and never needs a guess.
// Its difficulty is the hardest technique the solver needed, never how long a computer search took.
//
// Rules: an n x n grid in n coloured regions; every row, column and region holds exactly k cats
// (k = 1, later 2); no two cats touch, diagonals included.
//
// Techniques, in the order a person reaches for them (tier = difficulty):
//   0 (automatic) a cat rules out its eight neighbours; a row, column or region with all its cats
//     rules out the rest of it. The game greys these cells by itself.
//   1 只剩這幾格  a row, column or region has exactly as many open cells as cats still missing: all cats.
//   2 鎖在一條線  one region's open cells all lie in one row (or column), and both need the same number
//     of cats: the rest of that row is empty. Or the reverse: a row's open cells all lie in one region.
//   3 放了會擋住  a cat here would leave some row, column or region without room: no cat here.
//   4 幾塊一起算  two or three regions whose open cells all lie in as many rows (or columns), and need
//     as many cats: the rest of those rows is empty. Or the reverse, rows inside regions.
(function (root) {
  'use strict';
  const EMPTY = 1, CAT = 2;
  const TIERS = {
    1: { name: '只剩這幾格', teach: '一行、一列或一塊顏色裡，空著的格子剛好等於還缺的貓數，那這些格子全部都是貓。' },
    2: { name: '鎖在一條線', teach: '一塊顏色能放貓的格子全部在同一行（或同一列），那隻貓一定在這一行，這一行其他顏色的格子就都沒有貓。反過來也一樣。' },
    3: { name: '放了會擋住', teach: '假設這格放貓：牠會擋住周圍和同一行、同一列。如果因此某一行、某一列或某塊顏色沒地方放貓，那這格就一定沒有貓。' },
    4: { name: '幾塊一起算', teach: '兩塊（或三塊）顏色能放貓的格子，全部擠在同樣數量的行（或列）裡，那這幾行的貓都被它們用完了，這幾行其他格子都沒有貓。' },
  };

  // ---- the board ---------------------------------------------------------------------------
  function makeBoard(n, k, region) {
    const rows = [], cols = [], regs = [];
    for (let i = 0; i < n; i++) { rows.push([]); cols.push([]); regs.push([]); }
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const i = r * n + c; rows[r].push(i); cols[c].push(i); regs[region[i]].push(i); }
    const near = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const a = [];
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const rr = r + dr, cc = c + dc;
        if (rr >= 0 && rr < n && cc >= 0 && cc < n) a.push(rr * n + cc);
      }
      near.push(a);
    }
    const units = [];
    rows.forEach((cells, i) => units.push({ kind: 'row', i, cells }));
    cols.forEach((cells, i) => units.push({ kind: 'col', i, cells }));
    regs.forEach((cells, i) => units.push({ kind: 'reg', i, cells }));
    const unitsOf = Array.from({ length: n * n }, () => []);
    units.forEach((u) => u.cells.forEach((i) => unitsOf[i].push(u)));
    return { n, k, region, rows, cols, regs, near, units, unitsOf };
  }

  // ---- state: 0 open, 1 no cat, 2 cat --------------------------------------------------------
  const count = (st, cells, v) => { let m = 0; for (const i of cells) if (st[i] === v) m++; return m; };
  const need = (B, st, u) => B.k - count(st, u.cells, CAT);
  const open = (st, u) => u.cells.filter((i) => st[i] === 0);

  // tier 0: apply the automatic consequences until nothing changes; false on a contradiction
  function settle(B, st) {
    let moved = true;
    while (moved) {
      moved = false;
      for (let i = 0; i < st.length; i++) if (st[i] === CAT) for (const j of B.near[i]) {
        if (st[j] === CAT) return false;
        if (st[j] === 0) { st[j] = EMPTY; moved = true; }
      }
      for (const u of B.units) {
        const cats = count(st, u.cells, CAT);
        if (cats > B.k) return false;
        if (cats === B.k) for (const i of u.cells) if (st[i] === 0) { st[i] = EMPTY; moved = true; }
        if (cats + count(st, u.cells, 0) < B.k) return false;
      }
    }
    return true;
  }
  const solved = (B, st) => B.units.every((u) => count(st, u.cells, CAT) === B.k);
  const unitName = (u) => (u.kind === 'row' ? `第 ${u.i + 1} 行` : u.kind === 'col' ? `第 ${u.i + 1} 列` : '這塊顏色');

  // ---- the techniques: each returns a step { tier, cats: [...], empties: [...], units, text } or null
  function t1(B, st) {
    for (const u of B.units) {
      const nd = need(B, st, u), op = open(st, u);
      if (nd > 0 && op.length === nd) return { tier: 1, cats: op, empties: [], units: [u], text: `${unitName(u)}還缺 ${nd} 隻貓，剛好只剩 ${nd} 格可以放。` };
    }
    return null;
  }
  // regions <-> lines: S (regions) whose open cells all lie in lines L with equal need: L \ S is empty;
  // lines L whose open cells all lie in regions S with equal need: S \ L is empty. size: |S| = |L|.
  function confine(B, st, size, tier) {
    const lineSets = [['row', B.rows, (i) => Math.floor(i / B.n)], ['col', B.cols, (i) => i % B.n]];
    const regUnits = B.units.filter((u) => u.kind === 'reg' && need(B, st, u) > 0);
    for (const [kind, lines, lineOf] of lineSets) {
      const lineUnits = B.units.filter((u) => u.kind === kind && need(B, st, u) > 0);
      // regions inside lines
      for (const S of subsets(regUnits, size)) {
        const cells = S.flatMap((u) => open(st, u));
        const L = [...new Set(cells.map(lineOf))];
        if (L.length !== size) continue;
        const needS = S.reduce((a, u) => a + need(B, st, u), 0), Lu = L.map((l) => B.units.find((u) => u.kind === kind && u.i === l));
        if (Lu.reduce((a, u) => a + need(B, st, u), 0) !== needS) continue;
        const inS = new Set(S.flatMap((u) => u.cells));
        const empties = Lu.flatMap((u) => open(st, u)).filter((i) => !inS.has(i));
        if (empties.length) return { tier, cats: [], empties, units: [...S, ...Lu], text: size === 1
          ? `這塊顏色能放貓的格子全部在${unitName(Lu[0])}，牠一定在這裡，所以${unitName(Lu[0])}其他顏色的格子都沒有貓。`
          : `這 ${size} 塊顏色能放貓的格子全部擠在 ${size} 條${kind === 'row' ? '行' : '列'}裡，這幾條${kind === 'row' ? '行' : '列'}的貓都被它們用完了，其他格子都沒有貓。` };
      }
      // lines inside regions
      for (const L of subsets(lineUnits, size)) {
        const cells = L.flatMap((u) => open(st, u));
        const S = [...new Set(cells.map((i) => B.region[i]))];
        if (S.length !== size) continue;
        const Su = S.map((g) => B.units.find((u) => u.kind === 'reg' && u.i === g));
        if (Su.reduce((a, u) => a + need(B, st, u), 0) !== L.reduce((a, u) => a + need(B, st, u), 0)) continue;
        const inL = new Set(L.flatMap((u) => u.cells));
        const empties = Su.flatMap((u) => open(st, u)).filter((i) => !inL.has(i));
        if (empties.length) return { tier, cats: [], empties, units: [...L, ...Su], text: size === 1
          ? `${unitName(L[0])}能放貓的格子全部在同一塊顏色裡，這塊顏色的貓就是${unitName(L[0])}的貓，所以這塊顏色在別的地方都沒有貓。`
          : `這 ${size} 條${kind === 'row' ? '行' : '列'}能放貓的格子全部在 ${size} 塊顏色裡，這幾塊顏色的貓都會在這幾條${kind === 'row' ? '行' : '列'}，所以它們在別的地方都沒有貓。` };
      }
    }
    return null;
  }
  function t3(B, st) {
    for (let i = 0; i < st.length; i++) {
      if (st[i] !== 0) continue;
      const trial = st.slice(); trial[i] = CAT;
      if (!settle(B, trial)) return { tier: 3, cats: [], empties: [i], units: [], text: '假設這格放貓，牠會和已經確定的貓衝突，所以這格沒有貓。' };
      const blocked = B.units.find((u) => count(trial, u.cells, CAT) + count(trial, u.cells, 0) < B.k);
      if (blocked) return { tier: 3, cats: [], empties: [i], units: [blocked], text: `假設這格放貓，${unitName(blocked)}就沒地方放貓了，所以這格沒有貓。` };
    }
    return null;
  }
  function* subsets(a, size, from = 0, pick = []) {
    if (pick.length === size) { yield pick.slice(); return; }
    for (let i = from; i < a.length; i++) { pick.push(a[i]); yield* subsets(a, size, i + 1, pick); pick.pop(); }
  }
  // the next deduction a person would make, easiest first; maxTier caps what may be used
  function nextStep(B, st, maxTier = 4) {
    return t1(B, st) || (maxTier >= 2 && confine(B, st, 1, 2)) || (maxTier >= 3 && t3(B, st))
      || (maxTier >= 4 && (confine(B, st, 2, 4) || confine(B, st, 3, 4))) || null;
  }
  function applyStep(st, s) { for (const i of s.cats) st[i] = CAT; for (const i of s.empties) st[i] = EMPTY; }

  // solve from scratch with human techniques only: { solved, tier (hardest used), steps, uses: {tier: n} }
  function solve(B, maxTier = 4, st0 = null) {
    const st = st0 ? st0.slice() : new Array(B.n * B.n).fill(0);
    const uses = { 1: 0, 2: 0, 3: 0, 4: 0 };
    let tier = 0, steps = 0;
    if (!settle(B, st)) return { solved: false, tier, steps, uses, st };
    while (!solved(B, st)) {
      const s = nextStep(B, st, maxTier);
      if (!s) return { solved: false, tier, steps, uses, st };
      applyStep(st, s); uses[s.tier]++; steps++; tier = Math.max(tier, s.tier);
      if (!settle(B, st)) return { solved: false, tier, steps, uses, st };
    }
    return { solved: true, tier, steps, uses, st };
  }

  // ---- the generator -------------------------------------------------------------------------
  // cats: k per row and column, none touching (a random search for a layout; the PLAYER never searches)
  function placeCats(n, k, rng) {
    const colCount = new Array(n).fill(0), rowsPick = [];
    const choices = [];
    for (let a = 0; a < n; a++) if (k === 1) choices.push([a]); else for (let b = a + 2; b < n; b++) choices.push([a, b]);
    let budget = 20000;
    function go(r) {
      if (r === n) return true;
      if (--budget < 0) return false;
      const opts = choices.slice();
      for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
      for (const o of opts) {
        if (o.some((c) => colCount[c] >= k)) continue;
        if (r > 0 && o.some((c) => rowsPick[r - 1].some((p) => Math.abs(p - c) <= 1))) continue;
        // columns that still need cats must have enough rows left
        o.forEach((c) => colCount[c]++); rowsPick[r] = o;
        const left = n - r - 1, ok = colCount.every((m) => k - m <= left);
        if (ok && go(r + 1)) return true;
        o.forEach((c) => colCount[c]--);
      }
      return false;
    }
    if (!go(0)) return null;
    const cats = [];
    rowsPick.forEach((o, r) => o.forEach((c) => cats.push(r * n + c)));
    return cats;
  }
  // regions: grow one region from each cat (k = 1), or from each cat and then pair neighbouring
  // regions into one (k = 2); shapes vary from long snakes to fat blobs by the growth weights
  function growRegions(n, k, cats, rng, blobby) {
    const N = n * n, own = new Array(N).fill(-1), m = cats.length;
    cats.forEach((i, g) => { own[i] = g; });
    const nb = (i) => { const r = Math.floor(i / n), c = i % n, a = []; if (r > 0) a.push(i - n); if (r < n - 1) a.push(i + n); if (c > 0) a.push(i - 1); if (c < n - 1) a.push(i + 1); return a; };
    const weight = cats.map(() => 0.3 + rng() * (blobby ? 1 : 2.5)); // a region's appetite: some stay small
    let left = N - m;
    while (left > 0) {
      // pick a region by appetite, then one of its free neighbours
      const frontier = [];
      for (let i = 0; i < N; i++) if (own[i] >= 0) for (const j of nb(i)) if (own[j] < 0) frontier.push([own[i], j]);
      let tot = 0; for (const [g] of frontier) tot += weight[g];
      let x = rng() * tot, pick = frontier[0];
      for (const f of frontier) { x -= weight[f[0]]; if (x <= 0) { pick = f; break; } }
      own[pick[1]] = pick[0]; left--;
    }
    if (k === 1) return own;
    // k = 2: pair each region with a neighbouring one (a random perfect matching on the region graph)
    const adj = Array.from({ length: m }, () => new Set());
    for (let i = 0; i < N; i++) for (const j of nb(i)) if (own[i] !== own[j]) adj[own[i]].add(own[j]);
    const mate = new Array(m).fill(-1);
    function match(g) {
      if (g === m) return true;
      if (mate[g] >= 0) return match(g + 1);
      const opts = [...adj[g]].filter((h) => mate[h] < 0);
      for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
      for (const h of opts) { mate[g] = h; mate[h] = g; if (match(g + 1)) return true; mate[g] = mate[h] = -1; }
      return false;
    }
    if (!match(0)) return null;
    const id = new Array(m).fill(-1); let next = 0;
    for (let g = 0; g < m; g++) if (id[g] < 0) { id[g] = id[mate[g]] = next++; }
    return own.map((g) => id[g]);
  }
  // A random layout of regions almost always allows more than one answer. Like a person making
  // these boards, reshape it: move one border cell (never a cat's) into the neighbouring region,
  // and keep the move when the human solver gets at least as far as before. Stop when the solver
  // finishes the board using a technique in the band [minTier, maxTier].
  function regionConnected(n, region, g, without) {
    const cells = []; for (let i = 0; i < region.length; i++) if (region[i] === g && i !== without) cells.push(i);
    if (!cells.length) return false;
    const seen = new Set([cells[0]]), todo = [cells[0]];
    while (todo.length) {
      const i = todo.pop(), r = Math.floor(i / n), c = i % n;
      for (const j of [r > 0 ? i - n : -1, r < n - 1 ? i + n : -1, c > 0 ? i - 1 : -1, c < n - 1 ? i + 1 : -1]) {
        if (j >= 0 && j !== without && region[j] === g && !seen.has(j)) { seen.add(j); todo.push(j); }
      }
    }
    return seen.size === cells.length;
  }
  function score(res, minTier) {
    const decided = res.st.reduce((a, v) => a + (v ? 1 : 0), 0);
    if (!res.solved) return decided;
    return 10000 + (res.tier >= minTier ? 10000 : res.tier * 1000) + res.steps;
  }
  // one board in the band [minTier, maxTier]: { n, k, region, cats, tier, steps, uses }, or null
  // singleton: the board must have a one-cell region (board 1: the first tap is obvious)
  function generate(n, k, rng, { minTier = 1, maxTier = 4, tries = 6, reshapes = 400, singleton = false } = {}) {
    for (let t = 0; t < tries; t++) {
      const cats = placeCats(n, k, rng);
      if (!cats) continue;
      let region = growRegions(n, k, cats, rng, rng() < 0.5);
      if (!region) continue;
      const catSet = new Set(cats);
      let res = solve(makeBoard(n, k, region), maxTier), best = score(res, minTier);
      for (let m = 0; m < reshapes && !(res.solved && res.tier >= minTier); m++) {
        const i = Math.floor(rng() * n * n);
        if (catSet.has(i)) continue;
        const r = Math.floor(i / n), c = i % n;
        const others = [r > 0 ? i - n : -1, r < n - 1 ? i + n : -1, c > 0 ? i - 1 : -1, c < n - 1 ? i + 1 : -1]
          .filter((j) => j >= 0 && region[j] !== region[i]).map((j) => region[j]);
        if (!others.length || !regionConnected(n, region, region[i], i)) continue;
        const trial = region.slice(); trial[i] = others[Math.floor(rng() * others.length)];
        const tr = solve(makeBoard(n, k, trial), maxTier), sc = score(tr, minTier);
        if (sc >= best) { region = trial; res = tr; best = sc; }
      }
      if (!res.solved || res.tier < minTier) continue;
      if (singleton && !region.some((g) => region.filter((h) => h === g).length === 1)) continue;
      if (!res.st.every((v, i) => (v === CAT) === catSet.has(i))) continue; // a sound solver always finds the planted answer
      return { n, k, region, cats, tier: res.tier, steps: res.steps, uses: res.uses };
    }
    return null;
  }

  // ---- checking a player's marks ---------------------------------------------------------------
  // cells breaking a rule: two cats touching, too many cats in a unit, a unit with no room left
  function conflicts(B, st) {
    const bad = new Set(), badUnits = [];
    for (let i = 0; i < st.length; i++) if (st[i] === CAT) for (const j of B.near[i]) if (st[j] === CAT) { bad.add(i); bad.add(j); }
    for (const u of B.units) {
      const cats = count(st, u.cells, CAT);
      if (cats > B.k) { u.cells.forEach((i) => st[i] === CAT && bad.add(i)); badUnits.push(u); }
      else if (cats + u.cells.filter((i) => st[i] === 0 && !blockedBy(B, st, i)).length < B.k) badUnits.push(u);
    }
    return { cells: bad, units: badUnits };
  }
  // an open cell a placed cat already rules out (the game greys it by itself)
  function blockedBy(B, st, i) {
    if (st[i] !== 0) return false;
    if (B.near[i].some((j) => st[j] === CAT)) return true;
    return B.unitsOf[i].some((u) => count(st, u.cells, CAT) >= B.k);
  }

  const api = { EMPTY, CAT, TIERS, makeBoard, settle, solve, nextStep, applyStep, generate, conflicts, blockedBy, count };
  if (typeof module !== 'undefined') module.exports = api; else root.Puzzle = api;
})(typeof window !== 'undefined' ? window : globalThis);
