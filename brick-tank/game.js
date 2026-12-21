// PROTOTYPE - NOT FOR PRODUCTION
// Question: 死掉後回家建設,會不會想馬上再撐一次?
// Date: 2026-12-20
'use strict';
const T = new Proxy({}, { get: (_, k) => CONFIG[k].value });
const FW = 720, FH = 1100, HUD = 90, STEP = 1 / 60;
const BW = 84, BH = 46, CELL_X = 96, CELL_Y = 58;
const FONT = '"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif';
const SLOTS = { barrel: '砲管', core: '彈芯', body: '車體', skill: '絕招' };
const COLORS = { shield: '#7d8a96', splitter: '#e0a03a', medic: '#efe9dc', ghost: '#b9a7e8', plate: '#5f6b75', normal: '#d9643a', rammer: '#e8394a', turret: '#8d7be0', ice: '#5cc3e6', spread: '#e07fb5', bomber: '#6b7480', mini: '#b8324f', big: '#4a2c5e' };
const LABELS = { rammer: '衝撞', turret: '砲台', ice: '冰砲', spread: '三向砲', bomber: '炸彈', shield: '盾牌', splitter: '分裂', medic: '修理', ghost: '幽靈' };
const TECHS = Object.fromEntries(STORY.filter(s => s.tech).map(s => [s.tech, s])); // 研究所的新兵器
const phased = k => k.kind === 'ghost' && (k.ph || 0) % (T.ghost_solid + T.ghost_clear) > T.ghost_solid; // 幽靈磚透明中
function bossName(w) { const n = BOSS_NAMES[(w - 1) % 60 + 1], gen = Math.floor((w - 1) / 60) + 1; return gen > 1 ? `${n} 第 ${gen} 代` : n; }
const SHOOTERS = ['turret', 'ice', 'spread', 'bomber'];
const BOOSTS = { attack: '攻擊', speed: '速度', size: '大小' };
// 陣形:d 是離中線幾格,r 是第幾排
const SHAPES = { 方陣: () => true, 楔形: (d, r) => d <= 3 - r % 4, 棋盤: (d, r) => (d + r) % 2 === 0, 雙翼: d => d >= 2,
  縱隊: d => d % 2 === 1, 箭頭: (d, r) => (d + r) % 3 !== 0, 散兵: () => rng() < 0.6, 城門: d => d !== 0,
  斜坡: (d, r, i) => i <= r * 2 + 2, 斜紋: (d, r, i) => (i + r) % 3 !== 0, 蛇形: (d, r, i) => r % 2 === 0 || i === (r % 4 === 1 ? 6 : 0),
  沙漏: (d, r) => d >= 3 - Math.abs(r % 4 - 2) || d === 0, 雙塔: (d, r, i) => i % 4 !== 3, 波浪: (d, r, i) => [0, 1, 2, 1, 0, 1, 2][i] !== r % 3 };
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touchy = matchMedia('(pointer: coarse)').matches;

let seed = 1;
function rng() { // mulberry32,所有影響玩法的隨機都走這裡
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---- 存檔 ----
const KEY = 'brick-tank-v1';
const fresh = () => ({ coins: 0, owned: {}, equipped: {}, base: {}, cards: null, active: [], slots: 0, skills: [], auto: null, pace: null, move: 'follow', opening: '', bestWave: 0, check: 0, plays: 0, mute: false });
function upgradeSave(s) { // 舊存檔沒有卡片:已經蓋好的建設全部保留,位置也給足
  if (!s.cards) {
    const built = Object.keys(s.base);
    s.cards = {}; for (const id of [...CARDS_FREE, ...built]) s.cards[id] = 1;
    s.active = built; s.slots = Math.max(SLOTS_FREE, built.length);
  }
  return s;
}
let save = fresh();
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* 無法讀取就用新存檔 */ }
upgradeSave(save);
function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 無痕模式可能不能存 */ } }

const has = id => save.active.includes(id) && save.base[id] > 0; // 蓋好而且放在位置上
const base = id => has(id) ? BASE.find(b => b.id === id).fx[save.base[id] - 1] : 0;
function gearFx(g, lv) { // 4 級以後照 more 一直加
  const f = { ...g.fx[Math.min(lv, g.fx.length) - 1] }, extra = Math.max(0, lv - g.fx.length);
  for (const [k, v] of Object.entries(g.more)) f[k] = Math.round((f[k] + v * extra) * 100) / 100;
  return f;
}
const costAt = (list, lv) => lv < list.length ? list[lv] : Math.round(list[list.length - 1] * T.cost_growth ** (lv - list.length + 1) / 10) * 10;
function stats() {
  const s = { bounces: 0, power: 0, zip: 0, shots: T.shots + base('ammo'), fan: 0, pierce: 0, blast: 0, hp: T.tank_hp, speed: 0, magnet: 0 };
  for (const id of Object.values(save.equipped)) {
    const g = GEAR.find(g => g.id === id), lv = save.owned[id];
    if (g && lv) for (const [k, v] of Object.entries(gearFx(g, lv))) s[k] += v;
  }
  s.speed = T.tank_speed * (1 + s.speed);
  s.magnet = T.magnet * (1 + s.magnet);
  return s;
}
// 裝備數值加上這一場選的能量強化
const damage = () => T.shot_damage * (1 + run.st.power) * (1 + T.boost_attack * run.boost.attack);
const radius = () => T.shot_radius * (1 + T.boost_size * run.boost.size);
const autoOn = () => save.auto ?? touchy; // 自動瞄準射擊:手機預設開
const paceName = () => save.pace ?? 'normal';
const haste = () => 1 + T.boost_speed * run.boost.speed;
const moveSpeed = () => run.st.speed * haste() * (run.slow > 0 ? T.slow_factor : 1);
const energyNeed = () => T.energy_first + T.energy_more * run.picks;
const reloadTime = () => T.reload / haste() / (1 + base('recall')) / (run.fever > 0 ? T.fever_rate : 1);
const smallTough = w => toughness(w) ** T.small_curve;
const toughness = w => (1 + T.hp_per_wave * (w - 1) + T.hp_late * (w - 1) ** 3) * (1 + T.hp_endless) ** Math.max(0, w - T.endless_from);

// ---- 音效:全部即時合成 ----
let ac = null;
const heard = {};
function sfx(f0, f1, dur, type = 'square', vol = 0.2) {
  if (!ac || save.mute || T.volume <= 0 || ac.currentTime - (heard[f0] ?? -1) < 0.045) return; // 同一種聲音太密就略過,不然會糊也會卡
  heard[f0] = ac.currentTime;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol * T.volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + dur);
}
for (const n of ['pointerdown', 'touchend', 'click']) addEventListener(n, () => {
  try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch (e) { /* 沒有音效也能玩 */ }
}, true);

// ---- 遊戲狀態 ----
let mode = 'title', startAt = 1, run = null;
const input = { mx: 0, my: 0, held: false, queued: false, mouse: null };

function startRun(from) {
  startAt = from; save.plays++; store();
  seed = (MANUAL ? CONFIG.seed * 1000 + save.plays : Date.now() + save.plays * 7919) | 0; // 每一場都不同;測試時才固定
  stick = aimer = null; readMove();
  const st = stats();
  run = { st, x: FW / 2, y: FH - 170, face: -Math.PI / 2, aim: -Math.PI / 2, hp: st.hp, inv: 0, time: 0, hits: 0, slow: 0,
    boost: { attack: 0, speed: 0, size: 0 }, energy: 0, picks: 0, free: T.boost_head_start * Math.floor((from - 1) / 5),
    cool: 0, burst: [], balls: [], bricks: [], bullets: [], bombs: [], drops: [], fx: [], texts: [], trail: [],
    from, wave: from - 1, cleared: from - 1, waveT: 0, rest: -1, lineup: '', wall: base('wall'), tower: 1, shield: has('shield'), shieldT: 0, attackT: 0, fever: 0, seen: {}, mines: [], newCards: [], cd: {}, clones: [], cloneT: 0, stasis: 0,
    coins: 0, banked: 0, kills: 0, shake: 0, ending: 0, record: save.bestWave };
  input.queued = false;
  spawnWave(); mode = 'play'; show(null);
}

function addBrick(kind, hx, hy, enter, fixedHp) {
  const boss = kind === 'mini' || kind === 'big', shooter = SHOOTERS.includes(kind);
  const hp = fixedHp ?? Math.round(T['hp_' + kind] * (boss ? toughness(run.wave) ** T.boss_curve : smallTough(run.wave)));
  const k = { kind, boss, shooter, w: kind === 'mini' ? 190 : kind === 'big' ? 270 : BW, h: kind === 'mini' ? 106 : kind === 'big' ? 150 : BH,
    hx, hy: hy - enter, x: hx, y: hy - enter, hp, max: hp, enter, state: 'idle', t: 0, flash: 0, age: 0, turn: 0,
    cool: boss ? 1.5 : shooter ? 1 + rng() * T.shoot_every : 0.5 };
  run.bricks.push(k);
  return k;
}
const pickOne = a => a[Math.floor(rng() * a.length)];
function spawnWave() {
  const w = ++run.wave, colX = i => FW / 2 + (i - 3) * CELL_X;
  const played = w - run.from; // 這一場打了幾波(從據點出發也是從 0 算)
  if (T.rest_every > 0 && played > 0 && played % T.rest_every === 0) run.restDue = played;
  while (run.mines.length < base('mine')) run.mines.push({ x: 70 + rng() * (FW - 140), y: FH - 130 - rng() * 60 });
  run.waveT = 0; save.bestWave = Math.max(save.bestWave, w); store();
  if (w % 5 === 0) {
    const big = w % 10 === 0, b = addBrick(big ? 'big' : 'mini', FW / 2, big ? 135 : 115, 330);
    b.moves = big ? ['fan', 'bombs', 'ring', 'ice', 'summon'] : pickOne([['fan', 'bombs'], ['ice', 'fan'], ['bombs', 'ring'], ['summon', 'fan']]);
    for (const side of [-1, 1]) { // 兩側護甲:沒打碎前,本體只吃一點點傷害
      const p = addBrick('plate', b.hx + side * (b.w / 2 + 30), big ? 135 : 115, 330, Math.max(1, Math.round(b.max * T.plate_share)));
      Object.assign(p, { plate: true, side, owner: b, w: 56, h: Math.round(b.h * 0.85) });
    }
    b.plates = run.bricks.filter(p => p.owner === b);
    for (let i = 0; i < 7; i++) if (i !== 3) addBrick('normal', colX(i), 265, 330);
    run.lineup = bossName(w);
    say(FW / 2, 400, run.lineup + '來了!', '#ff9b7d', 46); say(FW / 2, 452, '先打碎兩側的護甲', '#f4ecd8', 26); sfx(90, 50, 0.9, 'sawtooth', 0.4);
    return;
  }
  // 陣形和特殊兵種隨機搭配,不會和上一波一樣
  const open = Object.keys(UNLOCK).filter(k => UNLOCK[k] <= w), fresh = open.find(k => UNLOCK[k] === w);
  const names = [...Object.keys(SHAPES), ...(w >= 4 ? Object.keys(PICTURES) : [])], opening = w === run.from;
  const fiesta = w > 5 && (w - 1) % 5 === 0; // 魔王後面那一波:一大群一碰就碎的磚塊
  let shape, main, name;
  if (fiesta) { shape = '方陣'; main = fresh || ''; name = '慶功'; } else do { shape = pickOne(names); main = fresh || (open.length ? pickOne(open) : ''); name = (LABELS[main] || '') + shape; } while (name === run.lineup || (opening && shape === save.opening)); // 開場也不會和上一場一樣
  if (opening && !fiesta) { save.opening = shape; store(); }
  run.lineup = name;
  const cells = [], want = fiesta ? T.fiesta_bricks : Math.min(T.bricks_cap, T.bricks_first + T.bricks_per_wave * (w - 1));
  let rows = 0;
  const pic = PICTURES[shape], flip = rng() < 0.5, shift = !pic && rng() < 0.35 ? 22 : 0; // 隨機左右翻面、隔排錯開
  for (; pic ? rows < pic.length : rows < 6 && cells.length < want; rows++) for (let i = 0; i < 7; i++)
    if (pic ? pic[rows][i] === 'X' : SHAPES[shape](Math.abs(i - 3), rows, i)) cells.push({ i: flip ? 6 - i : i, r: rows, kind: 'normal' });
  if (main && fiesta) pickOne(cells).kind = main; // 慶功波只放一隻新兵器讓你認識
  else if (main) {
    const second = w >= 8 ? pickOne(open) : main, n = Math.min(2 + Math.floor(w / 5), T.special_cap, cells.length - 3);
    for (let j = 0; j < n; j++) pickOne(cells.filter(q => q.kind === 'normal')).kind = j % 3 === 2 ? second : main;
  }
  for (const k of new Set(cells.map(q => q.kind))) if (TECHS[k] && !run.seen[k]) { // 新兵器第一次出現:說明怎麼打
    run.seen[k] = true; say(FW / 2, 470, `新兵器:${TECHS[k].techName}`, '#9be4fa', 34); say(FW / 2, 515, TECHS[k].hint, '#f4ecd8', 22);
  }
  for (const q of cells) {
    const k = addBrick(q.kind, colX(q.i) + (q.r % 2 ? shift : -shift), (q.r + 0.5) * CELL_Y + 20, rows * CELL_Y + 20);
    if (fiesta && q.kind === 'normal') k.hp = k.max = Math.max(1, Math.round(k.max * T.fiesta_hp));
  }
  say(FW / 2, 400, `第 ${w} 波 ${name}`, '#f4ecd8', 44);
}

function say(x, y, text, color, size = 24) { run.texts.push({ x, y, text, color, size, t: 1.2 }); }
function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = 60 + Math.random() * 260; // 只影響畫面
    run.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.3 + Math.random() * 0.35, color, s: 4 + Math.random() * 7 });
  }
}

// ---- 子彈反彈:實彈和預測線共用同一套 ----
function overlaps(b, k, r) { return Math.abs(b.x - k.x) < k.w / 2 + r && Math.abs(b.y - k.y) < k.h / 2 + r; }
function strike(b, k, onHit) { // 回傳 true 代表需要反彈
  if (b.through.has(k)) return false;
  if (onHit) onHit(b, k);
  if (b.pierce > 0) { b.pierce--; b.through.add(k); return false; }
  return true;
}
function moveBall(b, dist, onHit) {
  const r = ballRadius(b);
  for (let d = dist; d > 0 && b.left >= 0; d -= 6) {
    const s = Math.min(6, d);
    for (const k of b.through) if (k.hp <= 0 || !overlaps(b, k, r)) b.through.delete(k);
    for (const k of run.bricks) { // 磚塊自己移動而壓到子彈:推到最近的邊
      if (k.hp <= 0 || phased(k) || !overlaps(b, k, r) || !strike(b, k, onHit)) continue;
      const px = k.w / 2 + r - Math.abs(b.x - k.x), py = k.h / 2 + r - Math.abs(b.y - k.y);
      if (px < py) { const q = Math.sign(b.x - k.x) || 1; b.x += px * q; b.dx = Math.abs(b.dx) * q; }
      else { const q = Math.sign(b.y - k.y) || 1; b.y += py * q; b.dy = Math.abs(b.dy) * q; }
      b.left--;
    }
    for (const [p, v, max] of [['x', 'dx', FW], ['y', 'dy', FH]]) {
      const old = b[p];
      b[p] += b[v] * s;
      if (b[p] < r || b[p] > max - r) { b[p] = clamp(b[p], r, max - r); b[v] *= -1; b.left--; continue; }
      for (const k of run.bricks) {
        if (k.hp <= 0 || phased(k) || !overlaps(b, k, r) || !strike(b, k, onHit)) continue;
        b[p] = old; b[v] *= -1; b.left--;
        break;
      }
    }
  }
}
const ballRadius = b => radius() * (b.iron ? T.iron_size : 1);
function makeBall(angle, iron = false, from = run) {
  return { iron, ghost: from !== run, x: clamp(from.x + Math.cos(angle) * 22, 8, FW - 8), y: clamp(from.y + Math.sin(angle) * 22, 8, FH - 8),
    dx: Math.cos(angle), dy: Math.sin(angle), left: T.bounces + run.st.bounces + T.boost_bounces * run.boost.size, pierce: run.st.pierce + (run.fever > 0 ? T.fever_pierce : 0), through: new Set(), tail: [], age: 0 };
}
function fire() {
  const n = run.st.shots + (run.fever > 0 ? T.fever_shots : 0), fan = run.st.fan * Math.PI / 180;
  run.cool = reloadTime();
  for (let i = 0; i < n; i++) {
    run.burst.push({ iron: i < base('iron'), t: fan ? 0 : i * T.shot_gap / (run.fever > 0 ? T.fever_rate : 1), a: run.aim + (fan ? (i / (n - 1) - 0.5) * fan : 0) });
  }
}

// 魔王的弱點:兩片護甲都碎了才出現,在下緣(朝向戰車的那一面)左右滑動
const weakOn = k => k.boss && k.hp > 0 && !(k.plates && k.plates.some(p => p.hp > 0));
// (slides on the run clock: a boss walks by moving its hx, so a phase taken from hx would make the spot jump)
const weakPos = k => ({ x: k.x + Math.sin(run.time * T.weak_speed) * (k.w / 2 - T.weak_radius - 6), y: k.y + k.h / 2 - T.weak_radius * 0.6 });
function drawWeak(k) {
  const p = weakPos(k), pulse = calm ? 1 : 1 + Math.sin(run.time * 8) * 0.12, r = T.weak_radius * pulse;
  c.save(); c.translate(p.x, p.y);
  c.globalAlpha = 0.35; disc(0, 0, r * 1.5, '#ffe27a'); c.globalAlpha = 1;
  disc(0, 0, r, '#ffd23f'); disc(0, 0, r * 0.62, '#ff6b3d'); disc(0, 0, r * 0.28, '#fff7d6');
  c.restore();
}
function hurtBrick(k, dmg) {
  if (k.hp <= 0) return;
  if (k.boss && k.plates && k.plates.some(p => p.hp > 0)) dmg *= T.armor_ratio; // 護甲還在
  k.hp -= dmg; k.flash = 0.1;
  if (k.hp > 0.001) return;
  k.hp = 0; run.kills++;
  if (k.plate) {
    say(k.x, k.y - 40, '護甲碎了!', '#f6c445', 30); sfx(300, 80, 0.3, 'square', 0.3);
    if (k.owner && weakOn(k.owner)) say(FW / 2, 452, '弱點出現了!瞄準發光的地方', '#ffe27a', 28);
  }
  if (k.kind === 'splitter' && !k.child) for (const q of [-1, 1]) { // 分裂磚:碎成兩塊小磚
    const n = addBrick('normal', clamp(k.x + q * 26, BW / 2, FW - BW / 2), k.y, 0, Math.max(1, Math.round(k.max * T.split_share)));
    Object.assign(n, { child: true, w: Math.round(BW * 0.6), h: Math.round(BH * 0.75), cool: 1 });
  }
  run.energy += (k.boss ? 6 : k.kind === 'normal' ? 1 : 2) * (1 + base('reactor'));
  burst(k.x, k.y, COLORS[k.kind], k.boss ? 60 : 14); sfx(240, 60, 0.16, 'square', 0.22);
  run.shake = Math.max(run.shake, k.boss ? 22 : 5);
  const drop = (kind, id) => run.drops.push({ kind, id, x: clamp(k.x + (rng() - 0.5) * k.w * 0.8, 20, FW - 20), y: k.y + (rng() - 0.5) * k.h * 0.8, t: 0 });
  for (let i = 0; i < (k.child ? 0 : T['coin_' + k.kind]); i++) drop('coin');
  if (k.boss) {
    for (const p of k.plates || []) if (p.hp > 0) { p.hp = 0; burst(p.x, p.y, COLORS.plate, 20); }
    for (let i = 0; i < T['heart_' + k.kind]; i++) drop('heart');
    run.bullets = []; run.bombs = []; run.fever = T['fever_' + k.kind]; // 狂熱時間:爽一下
    say(FW / 2, 400, run.lineup + '倒下了!', '#f6c445', 50); say(FW / 2, 456, '狂熱時間!', '#ffe27a', 40); sfx(440, 1320, 0.6, 'triangle', 0.4);
  } else if (rng() < T.heart_chance * (1 + base('clover'))) drop('heart');
  if (k.boss || rng() < T.crate_chance * (1 + base('clover'))) drop('crate', pickOne(GEAR).id);
  const left = missingCards();
  if (left.length && (k.boss || rng() < T.card_chance * (1 + base('clover')))) drop('card', pickOne(left).id);
}
const missingCards = () => BASE.filter(b => !save.cards[b.id]);
function collect(id) {
  if (save.cards[id]) { run.coins += T.crate_duplicate; return; }
  const name = BASE.find(b => b.id === id).name + '卡';
  save.cards[id] = 1; run.newCards.push(name); store();
  say(FW / 2, 460, `收集到「${name}」!`, '#f6c445', 38); sfx(500, 1600, 0.45, 'triangle', 0.35);
}
function heal(n) {
  const got = Math.min(n, run.st.hp - run.hp);
  if (got <= 0) return false;
  run.hp += got; say(run.x, run.y - 50, `生命 +${got}`, '#b7f07c', 28); sfx(500, 1000, 0.2, 'sine', 0.3);
  return true;
}
function ballHit(b, k) {
  if (k.kind === 'shield' && b.dy < 0 && b.y > k.y) { // 盾牌磚:從下面打上來會被鐵板擋掉
    k.flash = 0.05; run.fx.push({ x: b.x, y: k.y + k.h / 2, vx: 0, vy: -60, t: 0.25, color: '#ffffff', s: 6 }); sfx(1800, 1200, 0.05, 'square', 0.12);
    return;
  }
  let weak = 1;
  if (weakOn(k)) { const p = weakPos(k); if (Math.hypot(b.x - p.x, b.y - p.y) < T.weak_radius + radius()) weak = T.weak_mult; }
  hurtBrick(k, damage() * (b.iron ? T.iron_damage : 1) * weak);
  if (weak > 1) { run.fx.push({ ring: true, x: b.x, y: b.y, t: 0.25, vx: 0, vy: 0 }); sfx(1400, 700, 0.07, 'triangle', 0.16); }
  if (b.iron) sfx(200, 90, 0.1, 'square', 0.22); else sfx(520, 380, 0.05, 'triangle', 0.18);
  if (has('frost') && !k.boss && k.hp > 0 && !(k.thaw > 0) && rng() < base('frost')) { k.frozen = T.frost_time; k.thaw = T.frost_time + 1.5; } // 剛解凍不會馬上再凍
  if (!run.st.blast) return;
  run.fx.push({ ring: true, x: b.x, y: b.y, t: 0.22, vx: 0, vy: 0 });
  for (const o of run.bricks) if (o !== k && Math.hypot(o.x - b.x, o.y - b.y) < T.blast_radius) hurtBrick(o, run.st.blast * damage());
}
function hurtTank(why) {
  if (run.inv > 0 || run.ending) return;
  if (run.shield) {
    run.shield = false; run.shieldT = base('shield'); run.inv = T.invuln_time;
    say(run.x, run.y - 44, '盾牌擋住了', '#9be4fa'); burst(run.x, run.y, '#9be4fa', 16); sfx(900, 400, 0.25, 'triangle', 0.35);
    return;
  }
  run.hp--; run.hits++; run.inv = T.invuln_time; run.shake = 14;
  say(run.x, run.y - 44, why, '#ff9b7d'); burst(run.x, run.y, '#f6c445', 10); sfx(180, 45, 0.35, 'sawtooth', 0.35);
  if (run.hp <= 0) { run.ending = 1.1; burst(run.x, run.y, '#8fc15a', 30); }
}
function pickUp(d) {
  if (d.kind === 'coin') { run.coins++; sfx(880, 1400, 0.07, 'sine', 0.2); return; }
  if (d.kind === 'card') { collect(d.id); return; }
  if (d.kind === 'heart') { if (!heal(1)) run.coins += T.heart_full_coins; return; }
  const g = GEAR.find(g => g.id === d.id);
  if (save.owned[g.id]) { run.coins += T.crate_duplicate; say(d.x, d.y, `重複裝備 +${T.crate_duplicate} 金幣`, '#f6c445'); return; }
  save.owned[g.id] = 1;
  const skill = g.slot === 'skill', cur = save.equipped[g.slot], wear = skill ? save.skills.length < SKILLS_MAX : !cur || save.owned[cur] <= 1; // 不把升級過的裝備換掉
  if (skill && wear) save.skills.push(g.id);
  else if (wear) {
    save.equipped[g.slot] = g.id;
    const before = run.st.hp;
    run.st = stats(); run.hp = clamp(run.hp + run.st.hp - before, 1, run.st.hp);
  }
  store(); sfx(400, 1200, 0.3, 'triangle', 0.3);
  run.found = g.name;
  say(FW / 2, 420, wear ? `裝上「${g.name}」` : `獲得「${g.name}」,可在家裡更換`, '#f6c445', 32);
}

// ---- 敵人:只做看得到、躲得掉的攻擊 ----
function throwBomb(k, x, y) { run.bombs.push({ x0: k.x, y0: k.y, x: clamp(x, 40, FW - 40), y: clamp(y, 40, FH - 40), t: T.bomb_time, small: !k.boss }); }
function shootBullet(k, a, kind) {
  const v = T.bullet_speed * (1 + Math.min(0.15, run.wave * 0.005));
  run.bullets.push({ x: k.x, y: k.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, kind });
}
function fan(k, a, n, deg, kind) { for (let i = 0; i < n; i++) shootBullet(k, a + (i - (n - 1) / 2) * deg * Math.PI / 180, kind); }
function shoot(k, move) {
  const p = run.trail[0] || run, miss = k.boss ? 0 : (rng() * 2 - 1) * T.aim_error * Math.PI / 180;
  const a = Math.atan2(p.y - k.y, p.x - k.x) + miss; // 瞄準玩家「剛才」的位置,小怪還會瞄歪
  if (move === 'fan') fan(k, a, 5, 17, 'spread');
  else if (move === 'ice') fan(k, a, 3, 22, 'ice');
  else if (move === 'ring') fan(k, rng() * TAU, 14, 360 / 14, 'spread');
  else if (move === 'bombs') { throwBomb(k, p.x, p.y); throwBomb(k, p.x - 210, p.y + (rng() - 0.5) * 160); throwBomb(k, p.x + 210, p.y + (rng() - 0.5) * 160); }
  else if (move === 'summon') { // 叫出研究所最新的兵器
    const tech = ['ghost', 'medic', 'splitter', 'shield'].find(t => UNLOCK[t] <= run.wave) || 'rammer';
    if (run.bricks.length < 14) for (const q of [-1, 0, 1]) addBrick(q ? 'normal' : tech, clamp(k.hx + q * CELL_X, BW / 2, FW - BW / 2), k.hy + k.h / 2 + 40, 0);
  }
  else if (k.kind === 'bomber') throwBomb(k, p.x, p.y);
  else fan(k, a, k.kind === 'spread' ? 3 : 1, T.spread_angle, k.kind);
  if (move === 'bombs' || k.kind === 'bomber') sfx(140, 420, 0.3, 'triangle', 0.2);
  else if (move === 'ice' || k.kind === 'ice') sfx(900, 500, 0.2, 'sine', 0.2); else sfx(200, 120, 0.15, 'square', 0.15);
}
function freeze() {
  if (run.ending) return;
  run.slow = T.slow_time; say(run.x, run.y - 44, '減速!', '#9be4fa'); sfx(1200, 300, 0.3, 'sine', 0.25);
}
const attacking = k => !k.boss && (k.state === 'windup' || k.state === 'dash');
function stepBoss(k, dt) { // 魔王不前進,在上方左右晃,輪流使出招式
  const rage = k.hp < k.max / 2;
  if (k.enter <= 0) k.age += dt * (rage ? 1.5 : 1);
  const wide = k.w + ((k.plates || []).some(p => p.hp > 0) ? 132 : 0); // 有護甲時晃得窄一點,才不會出界
  k.hx = FW / 2 + Math.sin(k.age * 0.8) * (FW - wide) * 0.4; k.x = k.hx; k.y = k.hy;
  for (const p of k.plates || []) if (p.hp > 0) { p.hx = p.x = k.x + p.side * (k.w / 2 + 30); p.hy = p.y = k.y; }
  if (k.enter > 0 || run.ending) return;
  if (k.state === 'idle' && k.cool <= 0) { k.state = 'windup'; k.t = T.boss_windup; }
  else if (k.state === 'windup' && k.t <= 0) {
    shoot(k, k.moves[k.turn++ % k.moves.length]);
    k.state = 'idle'; k.cool = T['boss_every_' + k.kind] * (rage ? T.boss_rage : 1);
  }
}
function stepBrick(k, dt, speed) {
  k.thaw = Math.max(0, (k.thaw || 0) - dt);
  if (k.tag && !(k.frozen > 0)) k.tag = false;
  const iced = k.frozen > 0; // 凍住或被定身:不動、不攻擊,碰到也不受傷
  k.flash = Math.max(0, k.flash - dt);
  if (iced) k.frozen -= dt;
  else {
    k.cool -= dt; k.t -= dt;
    if (k.enter > 0) { const m = Math.min(k.enter, 260 * dt); k.enter -= m; k.hy += m; } else if (!k.boss && !k.plate) k.hy += speed * dt;
    if (k.kind === 'ghost') k.ph = (k.ph ?? rng() * 3) + dt;
    if (k.boss) stepBoss(k, dt); else if (!k.plate) stepSmall(k, dt);
  }
  if (!k.boss && !k.plate && k.state === 'idle' && k.y > FH - k.h / 2) { // 突破防線:圍牆先擋,擋不住才扣血
    k.hp = 0; burst(k.x, k.y, '#ff6b4a', 12);
    if (run.ending) return;
    if (run.wall > 0) { run.wall--; say(k.x, k.y - 40, '圍牆擋住了', '#d8cfb8'); sfx(160, 90, 0.2, 'square', 0.25); }
    else { run.inv = 0; hurtTank('防線被突破!'); }
    return;
  }
  // 戰車和磚塊互相擋住,碰到會受傷
  const r = T.tank_hit_radius, ox = k.w / 2 + r - Math.abs(run.x - k.x), oy = k.h / 2 + r - Math.abs(run.y - k.y);
  if (ox > 0 && oy > 0) {
    if (k.state !== 'stun' && !iced && !phased(k)) hurtTank(k.state === 'dash' ? '被撞到!' : '碰到磚塊!');
    if (ox < oy) run.x += ox * (Math.sign(run.x - k.x) || 1); else run.y += oy * (Math.sign(run.y - k.y) || 1);
    run.x = clamp(run.x, 26, FW - 26); run.y = clamp(run.y, 26, FH - 26);
  }
}
function stepSmall(k, dt) {
  if (k.kind === 'medic' && k.enter <= 0 && (k.healT = (k.healT ?? 1.5) - dt) <= 0) { // 修理磚:幫附近的磚塊補血
    k.healT = T.medic_every;
    for (const o of run.bricks) if (o !== k && o.hp > 0 && !o.boss && !o.plate && Math.hypot(o.x - k.x, o.y - k.y) < T.medic_range) o.hp = Math.min(o.max, o.hp + o.max * T.medic_heal);
    run.fx.push({ ring: true, heal: true, x: k.x, y: k.y, t: 0.3, vx: 0, vy: 0 }); sfx(700, 1100, 0.15, 'sine', 0.1);
  }
  const dx = run.x - k.x, dy = run.y - k.y, dist = Math.hypot(dx, dy) || 1;
  if (k.state === 'idle') {
    k.x = k.hx; k.y = k.hy;
    const full = k.kind === 'bomber' && run.bombs.filter(b => b.small).length >= T.small_bombs;
    if (k.enter <= 0 && k.cool <= 0 && !run.ending && run.attackT <= 0 && !full && run.bricks.filter(o => o.hp > 0 && attacking(o)).length < T.max_attackers) {
      if (k.kind === 'rammer' && dist < T.ram_range) { k.state = 'windup'; k.t = T.ram_windup; run.attackT = T.attack_gap; sfx(300, 600, 0.25, 'sawtooth', 0.12); }
      if (k.shooter) { k.state = 'windup'; k.t = T.shoot_windup; run.attackT = T.attack_gap; }
    }
  } else if (k.state === 'windup') {
    if (k.shooter) { k.x = k.hx; k.y = k.hy; }
    if (k.t <= 0 && k.shooter) { shoot(k); k.state = 'idle'; k.cool = T.shoot_every; } else if (k.t <= 0) { k.state = 'dash'; k.t = T.ram_time; k.vx = dx / dist; k.vy = dy / dist; } // 起跑後不再轉彎
  } else if (k.state === 'dash') {
    k.x += k.vx * T.ram_speed * dt; k.y += k.vy * T.ram_speed * dt;
    const wall = k.x < BW / 2 || k.x > FW - BW / 2 || k.y < BH / 2 || k.y > FH - BH / 2;
    k.x = clamp(k.x, BW / 2, FW - BW / 2); k.y = clamp(k.y, BH / 2, FH - BH / 2);
    if (wall || k.t <= 0) {
      k.state = 'stun'; k.t = T.ram_stun;
      if (wall) { run.shake = Math.max(run.shake, 6); sfx(120, 50, 0.2, 'square', 0.25); }
    }
  } else if (k.state === 'stun') {
    if (k.t <= 0) k.state = 'back';
  } else { // back:晃回自己的隊伍位置
    const hx = k.hx - k.x, hy = k.hy - k.y, h = Math.hypot(hx, hy), m = 150 * dt;
    if (h <= m) { k.state = 'idle'; k.cool = T.ram_cooldown; } else { k.x += hx / h * m; k.y += hy / h * m; }
  }
}

function step(dt) {
  if (run.restDue) { const n = run.restDue; run.restDue = 0; restBreak(n); return; }
  const R = run, alive = R.hp > 0;
  R.waveT += dt; R.inv = Math.max(0, R.inv - dt); R.cool = Math.max(0, R.cool - dt); R.shake = Math.max(0, R.shake - 40 * dt);
  R.slow = Math.max(0, R.slow - dt);
  if (has('shield') && !R.shield) { R.shieldT -= dt; if (R.shieldT <= 0) { R.shield = true; sfx(500, 900, 0.15, 'sine', 0.2); } }
  if (!R.ending) R.time += dt;
  if (stick && alive && save.move !== 'stick') followFinger(dt);
  const m = Math.hypot(input.mx, input.my);
  if (alive && m > 0.05) {
    const q = Math.max(1, m);
    R.x = clamp(R.x + input.mx / q * moveSpeed() * dt, 26, FW - 26);
    R.y = clamp(R.y + input.my / q * moveSpeed() * dt, 26, FH - 26);
    turnTo(input.mx, input.my, dt);
  }
  R.trail.push({ x: R.x, y: R.y });
  while (R.trail.length > Math.max(1, T.shoot_memory / dt)) R.trail.shift();
  if (input.mouse) { const p = toWorld(input.mouse.x, input.mouse.y); R.aim = Math.atan2(p.y - R.y, p.x - R.x); }
  let auto = false;
  if (autoOn() && !aimer && !input.queued && !input.held) { // 自動瞄最靠近防線的敵人
    const foe = R.bricks.filter(k => k.hp > 0 && k.y > 0).sort((a, b) => (b.y - a.y) || Math.abs(a.x - R.x) - Math.abs(b.x - R.x))[0];
    if (foe) { R.aim = Math.atan2(foe.y - R.y, foe.x - R.x); auto = true; }
  }
  if ((input.held || input.queued || auto) && !R.burst.length && R.cool <= 0 && alive && !R.ending) { input.queued = false; fire(); }
  for (const s of R.burst) {
    s.t -= dt;
    if (s.t <= 0 && alive) { R.balls.push(makeBall(s.a, s.iron)); sfx(700, 250, 0.06, 'square', 0.08); }
  }
  R.burst = R.burst.filter(s => s.t > 0);
  for (const id in R.cd) R.cd[id] = Math.max(0, R.cd[id] - dt);
  R.stasis = Math.max(0, R.stasis - dt);
  R.attackT = Math.max(0, R.attackT - dt); R.fever = Math.max(0, R.fever - dt);
  if (alive) stepClones(dt);

  for (const b of R.balls) {
    b.tail.push(b.x, b.y); if (b.tail.length > 12) b.tail.splice(0, 2);
    b.age += dt;
    moveBall(b, T.shot_speed * haste() * (1 + R.st.zip) * dt, ballHit);
  }
  R.balls = R.balls.filter(b => b.left >= 0 && b.age < T.flight_max).slice(-T.ball_cap); // 彈完或飛太久就消失
  if (has('tower') && !R.ending) { // 守衛塔
    R.tower -= dt;
    const foe = R.bricks.filter(k => k.hp > 0 && k.enter <= 0).sort((a, b) => b.y - a.y)[0];
    if (R.tower <= 0 && foe) {
      R.tower = base('tower');
      R.fx.push({ beam: true, x: foe.x < FW / 2 ? 34 : FW - 34, y: FH - 64, x2: foe.x, y2: foe.y, vx: 0, vy: 0, t: 0.14 });
      hurtBrick(foe, TOWER_DAMAGE.value * smallTough(R.wave)); sfx(1000, 500, 0.06, 'triangle', 0.1);
    }
  }
  const speed = Math.min(T.advance_cap, T.advance_speed + T.advance_per_wave * R.wave);
  for (const k of [...R.bricks]) if (k.hp > 0) stepBrick(k, dt, speed);
  R.bricks = R.bricks.filter(k => k.hp > 0);
  for (const b of R.bullets) {
    if (R.stasis > 0) continue; // 定身術:敵彈停在半空
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (alive && Math.hypot(b.x - R.x, b.y - R.y) < T.tank_hit_radius + 8) { b.gone = true; if (b.kind === 'ice') freeze(); else hurtTank('中彈!'); }
    if (b.x < -20 || b.x > FW + 20 || b.y < -20 || b.y > FH + 20) b.gone = true;
  }
  R.bullets = R.bullets.filter(b => !b.gone);
  for (const m of R.mines) {
    if (!R.bricks.some(k => k.hp > 0 && !k.boss && Math.abs(k.x - m.x) < k.w / 2 + 16 && Math.abs(k.y - m.y) < k.h / 2 + 16)) continue;
    m.gone = true; burst(m.x, m.y, '#ff9b4a', 26); R.shake = Math.max(R.shake, 9); sfx(130, 35, 0.4, 'sawtooth', 0.3);
    for (const k of [...R.bricks]) if (!k.boss && Math.hypot(k.x - m.x, k.y - m.y) < T.mine_radius) hurtBrick(k, T.mine_damage * smallTough(R.wave));
  }
  R.mines = R.mines.filter(m => !m.gone);
  for (const b of R.bombs) {
    if (R.stasis > 0) continue;
    b.t -= dt;
    if (b.t > 0) continue;
    burst(b.x, b.y, '#ff9b4a', 22); R.shake = Math.max(R.shake, 9); sfx(130, 35, 0.4, 'sawtooth', 0.35);
    if (alive && Math.hypot(b.x - R.x, b.y - R.y) < T.bomb_radius) hurtTank('被炸到!');
  }
  R.bombs = R.bombs.filter(b => b.t > 0);
  const sweep = alive && R.rest > 0; // 清完一波,剩下的掉落物全部飛過來
  for (const d of R.drops) {
    d.t += dt;
    const dx = R.x - d.x, dy = R.y - d.y, l = Math.hypot(dx, dy) || 1;
    if (alive && l < 34) { d.gone = true; pickUp(d); }
    else if (sweep || (alive && l < R.st.magnet && d.t > 0.25)) { const v = Math.min(l, (sweep ? 1500 : 520) * dt); d.x += dx / l * v; d.y += dy / l * v; }
  }
  R.drops = R.drops.filter(d => !d.gone);
  for (const f of R.fx) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; if (!f.ring && !f.beam && !f.bolt) f.vy += 500 * dt; }
  R.fx = R.fx.filter(f => f.t > 0);
  for (const t of R.texts) { t.t -= dt; t.y -= 24 * dt; }
  R.texts = R.texts.filter(t => t.t > 0);

  if (R.ending) { R.ending -= dt; if (R.ending <= 0) endRun(); return; }
  if (!R.bricks.length) {
    if (R.rest < 0) { R.rest = T.wave_rest; waveCleared(); }
    else { R.rest -= dt; if (R.rest <= 0) { R.rest = -1; spawnWave(); } }
  } else if (R.waveT > T.wave_wait && R.wave % 5 && (R.wave + 1) % 5 && Math.min(...R.bricks.map(k => k.hy)) > 380) spawnWave(); // 拖太久,下一波先來;魔王前後不會
  if (R.story && R.rest > 0 && R.rest < T.wave_rest - 0.8) { const s = R.story; R.story = null; playMovie(s.at, 'resume'); return; }
  if (R.free > 0 || R.energy >= energyNeed()) showBoost();
}
// ---- 沒有文字的動畫:磚塊國的反擊 ----
const ease = u => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
const seg = (u, a, b) => ease((u - a) / (b - a)); // u 在 a 到 b 之間時,從 0 走到 1
/** One brick character. o: mood happy|calm|scared|angry|proud|sad, crown, cape, goggles, helmet, plate, cracks, bandage, cross, color, alpha, scale. */
function actor(x, y, o = {}) {
  c.save(); c.translate(x, y); c.scale(o.scale || 1, o.scale || 1); c.globalAlpha = o.alpha ?? 1;
  if (o.cape) poly([[-36, -18], [36, -18], [48, 30], [-48, 30]], '#8e1b2e');
  box(-BW / 2, -BH / 2 + 5, BW, BH, 7, 'rgba(0,0,0,.3)');
  box(-BW / 2, -BH / 2, BW, BH, 7, o.color || (o.angry ? '#e8394a' : COLORS.normal));
  lines('rgba(30,12,8,.3)', 3, [[-42, 11], [42, 11]], [[-16, 11], [-16, 23]], [[20, 11], [20, 23]]);
  if (o.plate) { box(-BW / 2, BH / 2 - 13, BW, 13, 4, '#d5dde3'); for (const q of [-30, 0, 30]) disc(q, BH / 2 - 6.5, 3, '#7d8a96'); }
  if (o.cross) { box(26, -14, 8, 26, 2, '#3fae5a'); box(17, -5, 26, 8, 2, '#3fae5a'); }
  for (let i = 0; i < (o.cracks || 0); i++) lines('#2b100a', 3, [[[-38, 38, -4][i], -8], [[-30, 30, 3][i], 2], [[-34, 34, -2][i], 14]]);
  const m = o.mood || 'calm';
  for (const q of [-13, 13]) {
    if (m === 'happy' || m === 'proud') { c.strokeStyle = '#1d1512'; c.lineWidth = 4; c.beginPath(); c.arc(q, -4, 7, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); continue; }
    if (m === 'sad') { lines('#1d1512', 4, [[q - 7, -6], [q + 7, -4]]); continue; }
    disc(q, -6, m === 'scared' ? 12 : 10, '#fffaf0'); disc(q + (o.look || 0) * 4, -6, m === 'scared' ? 3 : 4.5, '#1d1512');
    if (m === 'angry') lines('#2b0710', 4, [[q * 1.9, -19], [q * 0.4, -12]]);
  }
  if (m === 'happy' || m === 'proud') { c.strokeStyle = '#1d1512'; c.lineWidth = 3; c.beginPath(); c.arc(0, 6, 8, 0.2, Math.PI - 0.2); c.stroke(); }
  if (m === 'scared') disc(34, -16, 5, '#9be4fa'); // 冷汗
  if (o.goggles) { lines('#3b2f2f', 4, [[-42, -10], [42, -10]]); for (const q of [-13, 13]) { disc(q, -8, 12, '#3b2f2f'); disc(q, -8, 8, 'rgba(155,228,250,.7)'); } }
  if (o.helmet) { c.fillStyle = '#6f7d5a'; c.beginPath(); c.ellipse(0, -BH / 2, 46, 16, 0, Math.PI, 0); c.fill(); }
  if (o.bandage) { box(-30, -26, 22, 9, 3, '#fffaf0'); lines('#e8394a', 3, [[-23, -26], [-15, -17]]); }
  if (o.crown) poly([[-20, -20], [-24, -42], [-11, -31], [0, -45], [11, -31], [24, -42], [20, -20]], '#f6c445');
  c.restore();
}
function tankAt(x, y, aim, evil) { // 萬惡的戰車:紅色眼睛
  c.save(); c.translate(x, y);
  box(-27, -27, 54, 13, 5, '#33402a'); box(-27, 14, 54, 13, 5, '#33402a'); box(-24, -18, 48, 36, 7, '#8fc15a');
  c.save(); c.rotate(aim); box(4, -6, 40, 12, 3, '#dfe8c4'); c.restore(); disc(0, 0, 14, '#5d8a36');
  if (evil) { for (const q of [-7, 7]) { disc(q, -2, 6, '#ff3d3d'); disc(q, -2, 2.5, '#fff0f0'); } lines('#1d1512', 4, [[-14, -12], [-3, -7]], [[14, -12], [3, -7]]); } // 紅眼加怒眉
  c.restore();
}
function shards(x, y, u, color) { // 碎掉的磚塊往外飛
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, v = 140 + (i * 37) % 90; c.globalAlpha = 1 - u; c.fillStyle = color; c.fillRect(x + Math.cos(a) * v * u - 6, y + Math.sin(a) * v * u + 300 * u * u - 6, 12, 12); }
  c.globalAlpha = 1;
}
function bulb(x, y, u) { // 博士頭上亮起的燈泡
  if (u <= 0) return; c.save(); c.translate(x, y - 30); c.scale(1.5 * ease(u * 3), 1.5 * ease(u * 3));
  c.globalAlpha = 0.35; disc(0, 0, 40, '#fff3a0'); c.globalAlpha = 1; disc(0, -4, 18, '#ffe35a'); box(-8, 12, 16, 10, 3, '#9aa6a0');
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; lines('#ffe35a', 4, [[Math.cos(a) * 26, Math.sin(a) * 26 - 4], [Math.cos(a) * 36, Math.sin(a) * 36 - 4]]); }
  c.restore();
}
function heart(x, y, s, a) { c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s); disc(-7, -4, 9, '#ff5d6c'); disc(7, -4, 9, '#ff5d6c'); poly([[-15, 0], [15, 0], [0, 16]], '#ff5d6c'); c.restore(); }
function sparks(x, y, t) { for (let i = 0; i < 7; i++) { const a = i * 0.9 + t * 9, r = 10 + ((t * 120 + i * 13) % 40); disc(x + Math.cos(a) * r, y + Math.sin(a) * r, 3, i % 2 ? '#fff3a0' : '#ff9b4a'); } }
const H2 = FH + HUD;
function scene(kind) { // 背景:原野、王宮、研究所、黃昏
  const bg = { field: ['#2a413b', '#304a43'], palace: ['#5a2a3a', '#6b3446'], lab: ['#1f3d52', '#264a63'], dusk: ['#5a3f6b', '#6d4b7a'] }[kind];
  c.fillStyle = bg[0]; c.fillRect(0, 0, FW, H2); c.fillStyle = bg[1];
  for (let y = 0; y < 12; y++) for (let x = y % 2; x < 8; x += 2) c.fillRect(x * 90, y * 100, 90, 100);
  if (kind === 'palace') { box(FW / 2 - 70, 0, 140, H2, 0, '#9e2236'); for (const x of [70, FW - 70]) box(x - 22, 0, 44, H2, 6, '#c9a46a'); }
  if (kind === 'lab') { box(60, 760, 600, 26, 6, '#8a6a3a'); for (const [x, col] of [[120, '#5fdc7a'], [180, '#9be4fa'], [600, '#ff9b4a']]) { box(x - 14, 700, 28, 60, 8, 'rgba(255,255,255,.25)'); box(x - 14, 730, 28, 30, 8, col); } }
  if (kind === 'dusk') { const g2 = c.createLinearGradient(0, 0, 0, H2); g2.addColorStop(0, 'rgba(255,170,110,.5)'); g2.addColorStop(1, 'rgba(90,63,107,0)'); c.fillStyle = g2; c.fillRect(0, 0, FW, H2); disc(FW / 2, 260, 90, 'rgba(255,214,140,.8)'); }
}
function blueprint(x, y, u) { // 藍圖:戰車打個大叉
  box(x - 120, y - 80, 240, 160, 6, '#2f6fa8'); c.save(); c.globalAlpha = 0.7; tankAt(x, y, -Math.PI / 2, false); c.restore();
  lines('#ffffff', 3, [[x - 110, y - 70], [x + 110, y - 70]]);
  if (u > 0) { const k = ease(u); lines('#ff4a4a', 10, [[x - 70, y - 60], [x - 70 + 140 * k, y - 60 + 120 * k]]); if (u > 0.5) { const q = ease((u - 0.5) * 2); lines('#ff4a4a', 10, [[x + 70, y - 60], [x + 70 - 140 * q, y - 60 + 120 * q]]); } }
}
// 每部動畫是幾個鏡頭:[秒數, (u 進度 0 到 1, t 秒) => 畫面]
const MOVIES = {
  0: [
    [2.6, (u, t) => { scene('field'); for (let i = 0; i < 5; i++) actor(120 + i * 120, 380 + u * 40 + Math.sin(t * 6 + i) * 6, { mood: 'happy' }); }],
    [3.2, (u, t) => { scene('field'); const ty = 1100 - 300 * seg(u, 0, 0.3); tankAt(FW / 2, ty, -Math.PI / 2 + Math.sin(t * 3) * 0.4, true);
      for (let i = 0; i < 5; i++) { const die = 0.35 + i * 0.12; if (u < die) actor(120 + i * 120 + (u > 0.3 ? Math.sin(t * 40) * 3 : 0), 420, { mood: u > 0.3 ? 'scared' : 'happy' }); else shards(120 + i * 120, 420, Math.min(1, (u - die) * 4), COLORS.normal); }
      for (let i = 0; i < 6; i++) { const p = (t * 1.6 + i / 6) % 1; disc(FW / 2 + Math.sin(p * 9 + i) * 300 * p, ty - 40 - p * 600 + Math.abs(Math.sin(p * 7)) * 120, 7, '#fff3c4'); } }],
    [2.8, (u, t) => { scene('palace'); const stomp = u > 0.45 ? Math.abs(Math.sin(t * 14)) * 10 : 0;
      actor(FW / 2, 380 - stomp, { crown: true, cape: true, mood: u > 0.4 ? 'angry' : 'calm', angry: u > 0.55, scale: 1.6 });
      actor(120 + 200 * seg(u, 0, 0.4), 760 + Math.abs(Math.sin(t * 8)) * 8, { mood: 'sad', cracks: 2, bandage: true });
      if (u > 0.7) { c.save(); c.translate(FW / 2 + 90, 380); lines('#f6c445', 10, [[0, 0], [130 * seg(u, 0.7, 0.85), 0]]); c.restore(); } }],
    [3.2, (u, t) => { scene('lab'); blueprint(FW / 2, 300, seg(u, 0.35, 0.75)); actor(FW / 2, 620, { goggles: true, mood: u > 0.25 ? 'proud' : 'calm', color: '#e0a03a' }); bulb(FW / 2, 520, u - 0.15);
      if (u > 0.75) sparks(FW / 2 + 60, 700, t); }],
    [3.0, (u, t) => { scene('field'); c.globalAlpha = 0.5; tankAt(FW / 2, 140, Math.PI / 2, true); c.globalAlpha = 1;
      actor(FW / 2, 300, { crown: true, cape: true, mood: 'angry', scale: 1.3 }); for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++)
        actor(120 + i * 120, 560 + r * 120 - 60 * seg(u, 0, 1) + Math.abs(Math.sin(t * 7 + i + r)) * -8, { helmet: true, mood: 'angry', plate: r === 0 }); }],
  ],
  10: [
    [2.4, (u, t) => { scene('lab'); actor(FW / 2, 420, { mood: u < 0.5 ? 'calm' : 'scared', cracks: u > 0.5 ? 2 : 0 }); disc(FW / 2, 900 - 900 * seg(u, 0, 0.5) + (u > 0.5 ? 600 * seg(u, 0.5, 1) : 0), 9, '#fff3c4'); }],
    [2.6, (u, t) => { scene('lab'); actor(FW / 2 + 150, 620, { goggles: true, mood: 'proud', color: '#e0a03a' }); bulb(FW / 2 + 150, 520, u); actor(FW / 2 - 60, 420, { mood: 'calm', plate: u > 0.6 }); if (u > 0.3 && u < 0.85) sparks(FW / 2 - 60, 440, t); }],
    [2.6, (u, t) => { scene('lab'); const hit = 0.45; actor(FW / 2, 420, { mood: u > hit ? 'proud' : 'calm', plate: true, scale: u > hit ? 1 + 0.15 * Math.sin(Math.min(1, (u - hit) * 3) * Math.PI) : 1 });
      const by = u < hit ? 900 - 430 * seg(u, 0, hit) : 470 + 700 * seg(u, hit, 1); disc(FW / 2 + (u > hit ? 300 * (u - hit) : 0), by, 9, '#fff3c4'); if (u > hit && u < hit + 0.15) sparks(FW / 2, 460, t); }],
  ],
  20: [
    [2.4, (u, t) => { scene('lab'); const hit = 0.5; if (u < hit) actor(FW / 2, 520, { plate: true, mood: 'proud' }); else shards(FW / 2, 520, (u - hit) * 2, COLORS.normal);
      const p = seg(u, 0, hit); disc(FW / 2 + 260 - 260 * p, 900 - 1300 * p + 1200 * p * p, 9, '#fff3c4'); }],
    [2.4, (u, t) => { scene('lab'); actor(FW / 2, 620, { goggles: true, mood: 'proud', color: '#e0a03a' }); bulb(FW / 2, 520, u); c.save(); c.translate(FW / 2, 760); c.rotate(Math.sin(t * 10) * 0.2); box(-50, -60, 100, 60, 12, '#8a5a3a'); disc(0, -60, 50, '#c98a5a'); c.restore(); }],
    [2.8, (u, t) => { scene('lab'); const hit = 0.4; if (u < hit) actor(FW / 2, 420, { color: COLORS.splitter, mood: 'calm' });
      else { const o = 70 * seg(u, hit, hit + 0.2); actor(FW / 2 - o, 420, { color: COLORS.splitter, mood: 'happy', scale: 0.7 }); actor(FW / 2 + o, 420, { color: COLORS.splitter, mood: 'happy', scale: 0.7 }); }
      disc(FW / 2, 900 - 480 * seg(u, 0, hit), 9, '#fff3c4'); }],
  ],
  30: [
    [2.4, (u, t) => { scene('field'); for (let i = 0; i < 3; i++) actor(200 + i * 160, 600, { mood: 'sad', cracks: 3 }); actor(-60 + 260 * seg(u, 0.3, 1), 450, { color: COLORS.medic, cross: true, mood: 'calm' }); }],
    [3.2, (u, t) => { scene('field'); actor(200, 450, { color: COLORS.medic, cross: true, mood: 'proud' }); c.save(); c.translate(260, 450); c.rotate(Math.sin(t * 12) * 0.6); box(0, -6, 60, 12, 4, '#9aa6a0'); c.restore();
      for (let i = 0; i < 3; i++) { const fix = seg(u, 0.2 + i * 0.2, 0.35 + i * 0.2); actor(200 + i * 160, 600 - 30 * fix, { mood: fix > 0.5 ? 'happy' : 'sad', cracks: fix > 0.5 ? 0 : 3 }); if (fix > 0) heart(200 + i * 160, 540 - 80 * fix, 1, 1 - fix * 0.6); } }],
  ],
  40: [
    [2.4, (u, t) => { scene('lab'); actor(FW / 2, 620, { goggles: true, mood: u > 0.3 ? 'proud' : 'sad', color: '#e0a03a' }); bulb(FW / 2, 520, u - 0.25); c.globalAlpha = 0.4 + 0.4 * Math.sin(t * 9); disc(FW / 2, 300, 120, '#b9a7e8'); c.globalAlpha = 1; }],
    [3.2, (u, t) => { scene('lab'); const clear = Math.sin(t * 4) > -0.2; actor(FW / 2 + Math.sin(t * 5) * 20, 420, { color: COLORS.ghost, mood: 'happy', alpha: clear ? 0.3 : 0.9 });
      for (let i = 0; i < 3; i++) { const p = (u * 1.5 + i / 3) % 1; disc(FW / 2, 900 - 900 * p, 9, '#fff3c4'); } }],
  ],
  50: [
    [3.0, (u, t) => { scene('palace'); actor(FW / 2 - 120, 420, { cape: true, mood: 'sad', scale: 1.4, crown: u < 0.3 }); actor(FW / 2 + 140, 440, { goggles: true, mood: u > 0.7 ? 'happy' : 'scared', color: '#e0a03a', crown: u > 0.7 });
      if (u >= 0.3 && u <= 0.7) { const p = seg(u, 0.3, 0.7); c.save(); c.translate(FW / 2 - 120 + 260 * p, 360 - 120 * Math.sin(p * Math.PI)); poly([[-20, 0], [-24, -22], [-11, -11], [0, -25], [11, -11], [24, -22], [20, 0]], '#f6c445'); c.restore(); } }],
    [3.2, (u, t) => { scene('field'); const kinds = ['shield', 'splitter', 'medic', 'ghost', 'normal'];
      for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) { const k = kinds[(i + r) % 5]; actor(120 + i * 120, 980 - r * 130 - 500 * seg(u, 0, 1) + Math.abs(Math.sin(t * 7 + i)) * -8,
        { color: COLORS[k], plate: k === 'shield', cross: k === 'medic', alpha: k === 'ghost' ? 0.6 : 1, mood: 'angry', helmet: true }); } }],
  ],
  60: [
    [3.0, (u, t) => { scene('dusk'); tankAt(FW / 2, 700, -Math.PI / 2 - 0.3 + Math.sin(t) * 0.1, false); for (let i = 0; i < 3; i++) actor(-80 + 220 * seg(u, 0.2 + i * 0.1, 1) + i * 90, 600 - i * 40, { mood: 'calm', look: 1 }); }],
    [3.6, (u, t) => { scene('dusk'); tankAt(FW / 2, 700, -Math.PI / 2, false); for (let i = 0; i < 3; i++) actor(170 + i * 90 + (i === 1 ? 0 : 0), 600 - i * 40 - Math.abs(Math.sin(t * 6 + i)) * 20, { mood: 'happy' });
      const p = (t * 0.7) % 1; disc(FW / 2 - 200 * Math.sin(p * Math.PI), 680 - 260 * Math.sin(p * Math.PI), 10, '#fff3c4'); if (u > 0.5) for (let i = 0; i < 4; i++) heart(220 + i * 90, 420 - 60 * ((t + i * 0.3) % 1), 1, 1 - ((t + i * 0.3) % 1)); }],
  ],
};
let movie = null;
function playMovie(at, then) { // then: 'resume' 回到戰鬥、'home' 回家、'start' 開始第一場
  movie = { shots: MOVIES[at], at, t: 0, then }; mode = 'movie'; show(null); $('skip').hidden = false; $('skip').focus({ preventScroll: true });
}
function endMovie() {
  if (!movie) return;
  const then = movie.then; movie = null; $('skip').hidden = true;
  if (then === 'resume') resume(); else if (then === 'start') startRun(startAt); else showHome();
}
function drawMovie(dt) {
  movie.t += dt;
  let t = movie.t;
  for (const [d, f] of movie.shots) {
    if (t < d) { // 鏡頭拉近,手機上也看得清楚表情和道具
      c.save(); c.beginPath(); c.rect(0, 0, FW, H2); c.clip(); c.translate(FW / 2, H2 / 2); c.scale(T.movie_zoom, T.movie_zoom); c.translate(-FW / 2, -H2 / 2);
      f(t / d, movie.t); c.restore(); return;
    }
    t -= d;
  }
  endMovie();
}
function showStory(s) { playMovie(s.at, 'home'); }

function waveCleared() {
  const R = run; R.cleared = R.wave;
  if (R.wave % 5 === 0) save.check = Math.max(save.check, R.wave);
  const ch = STORY.find(s => s.at === R.wave); // 打倒大魔王:研究所動畫,第一次才播
  if (ch && (save.story || 0) < ch.at) { save.story = ch.at; R.story = ch; }
  if (has('medic') && (R.wave - R.from + 1) % base('medic') === 0) heal(1);
  bank();
}
function payout() { return Math.round(run.coins * (1 + base('vault'))) + (run.cleared - run.from + 1) * T.wave_coins; }
function bank() { const p = payout(); save.coins += p - run.banked; run.banked = p; store(); } // 每波都存,關掉網頁也不會白打

// ---- 絕招 ----
function useSkill(i) {
  const id = save.skills[i], R = run;
  if (mode !== 'play' || !id || R.ending || R.cd[id] > 0 || !R.bricks.some(k => k.hp > 0 && k.y > 0)) return; // 畫面上沒敵人就不浪費
  const gear = GEAR.find(g => g.id === id), f = gearFx(gear, save.owned[id]);
  if (id === 'clone') {
    R.clones = [-95, 95].slice(0, f.clones).map(off => ({ off, x: R.x, y: R.y, t: f.time })); R.cloneT = 0.3; sfx(300, 900, 0.3, 'triangle', 0.3);
  } else if (id === 'stun') {
    R.stasis = f.time; for (const k of R.bricks) { k.frozen = f.time * (k.boss ? T.stun_boss : 1); k.tag = true; } sfx(700, 120, 0.5, 'sine', 0.4);
  } else {
    const foes = R.bricks.filter(k => k.hp > 0 && k.y > 0).sort((a, b) => b.y - a.y).slice(0, f.bolts);
    for (const k of foes) {
      const pts = [[k.x, 0]]; for (let j = 1; j < 6; j++) pts.push([k.x + (Math.random() - 0.5) * 50, k.y * j / 6]); pts.push([k.x, k.y]);
      R.fx.push({ bolt: pts, x: 0, y: 0, vx: 0, vy: 0, t: 0.3 }); hurtBrick(k, T.bolt_damage * smallTough(R.wave));
    }
    R.shake = Math.max(R.shake, 12); sfx(1600, 60, 0.4, 'sawtooth', 0.35);
  }
  R.cd[id] = f.cd; say(R.x, R.y - 56, gear.name + '!', '#f6c445', 32);
}
function stepClones(dt) {
  const R = run;
  for (const q of R.clones) { q.t -= dt; q.x += (clamp(R.x + q.off, 26, FW - 26) - q.x) * Math.min(1, 10 * dt); q.y += (R.y - q.y) * Math.min(1, 10 * dt); }
  R.clones = R.clones.filter(q => q.t > 0);
  R.cloneT -= dt;
  if (!R.clones.length || R.cloneT > 0) return;
  R.cloneT = T.clone_every;
  for (const q of R.clones) {
    const foe = R.bricks.filter(k => k.hp > 0 && k.y > 0).sort((a, b) => b.y - a.y)[0];
    if (!foe) return;
    q.aim = Math.atan2(foe.y - q.y, foe.x - q.x);
    for (let i = 0; i < T.clone_shots; i++) R.balls.push(makeBall(q.aim + (i - (T.clone_shots - 1) / 2) * 0.12, false, q));
  }
  sfx(800, 350, 0.07, 'square', 0.08);
}

// ---- 能量強化 ----
let boostAt = 0;
const canBoost = id => id === 'attack' || run.boost[id] < T.boost_cap;
function boostList() { return [...Object.keys(BOOSTS).filter(canBoost), ...(run.hp < run.st.hp ? ['repair'] : [])]; }
function showBoost() {
  mode = 'boost'; boostAt = performance.now(); sfx(500, 1500, 0.35, 'triangle', 0.3);
  const pct = v => Math.round(v * 100) + '%', info = {
    attack: ['攻擊', `子彈傷害 +${pct(T.boost_attack)}`],
    speed: ['速度', `移動、子彈和裝填快 ${pct(T.boost_speed)}`],
    size: ['大小', `子彈變大 ${pct(T.boost_size)},多反彈 ${T.boost_bounces} 次`],
    repair: ['修理', `補 ${T.repair_amount} 格生命`] };
  show(`<div class="box narrow"><h2>${run.free > 0 ? `從據點出發,先選強化(還有 ${run.free} 次)` : '能量滿了!選一項'}</h2>${boostList().map((id, i) =>
    `<button class="pick" data-act="boost" data-id="${id}"><b>${touchy ? '' : i + 1 + ' '}${info[id][0]}${run.boost[id] ? `(已有 ${run.boost[id]} 級)` : ''}</b>${info[id][1]}</button>`).join('')}
    <p class="dim" style="margin-top:12px">強化可以疊加,只在這一場有效。</p></div>`, '.pick');
}
function pickBoost(id) {
  if (mode !== 'boost' || !boostList().includes(id)) return;
  if (run.free > 0) run.free--; else run.energy -= energyNeed();
  run.picks++;
  if (id === 'repair') heal(T.repair_amount);
  else { run.boost[id]++; say(run.x, run.y - 50, BOOSTS[id] + '提升!', '#f6c445', 28); }
  run.inv = Math.max(run.inv, 0.6);
  sfx(400, 1300, 0.25, 'triangle', 0.3); resume();
}

function endRun() {
  const left = missingCards(); // 打得夠久卻沒拿到新卡,回家時送一張
  if (left.length && !run.newCards.length && run.cleared - run.from + 1 >= T.card_pity_waves) collect(pickOne(left).id);
  bank(); mode = 'result'; showResult(); }

// ---- 介面 ----
function show(html, focus) {
  const ui = $('ui');
  ui.hidden = !html; $('pause').hidden = mode !== 'play'; $('skills').hidden = mode !== 'play';
  if (mode === 'play') buildSkills();
  ui.innerHTML = html || '';
  if (!html) { $('game').focus({ preventScroll: true }); return; } // 讓鍵盤一定回到遊戲
  ui.scrollTop = 0;
  const b = ui.querySelector(focus || '.go');
  if (b) b.focus({ preventScroll: true });
}
function buildSkills() {
  $('skills').innerHTML = save.skills.map((id, i) => `<button data-i="${i}" tabindex="-1"><b>${GEAR.find(g => g.id === id).name}</b><small></small></button>`).join('');
}
function drawSkills() { // 冷卻秒數;文字有變才更新
  [...$('skills').children].forEach((b, i) => {
    const left = run.cd[save.skills[i]] || 0, s = left > 0 ? Math.ceil(left) + ' 秒' : touchy ? '可以用' : '按 ' + 'QE'[i];
    if (b.lastChild.textContent !== s) { b.lastChild.textContent = s; b.classList.toggle('wait', left > 0); }
  });
}
function showTitle() {
  mode = 'title';
  show(`<div class="box narrow"><h1>磚塊戰車</h1><p>你就是那台萬惡的戰車。守住防線,看你能撐幾波,看磚塊國還能發明出什麼。</p>
    <p>子彈會一直反彈,讓整個螢幕都是你的砲彈。</p>
    <p class="dim">${touchy ? '按住任何地方拖曳:戰車跟著手指走<br>會自動瞄準射擊;想自己瞄,用第二根手指拖曳再放開<br>右下按鈕:放絕招<br>手機請拿直的' : 'WASD 或方向鍵:移動<br>滑鼠:瞄準,按住左鍵:發射<br>Q、E:放絕招,P:暫停,M:靜音'}</p>
    <button class="go" data-act="${save.plays ? 'home' : 'intro'}">${save.plays ? '回家' : '開始'}</button></div>`);
}
const FX = { bounces: v => `彈跳 +${v}`, power: v => `傷害 +${Math.round(v * 100)}%`, zip: v => `子彈快 ${Math.round(v * 100)}%`, clones: v => `${v} 個分身`, time: v => `維持 ${v} 秒`, bolts: v => `劈 ${v} 下`, cd: v => `冷卻 ${v} 秒`,
  shots: v => `彈數 +${v}`, fan: v => `扇形 ${v} 度`, pierce: v => `穿透 ${v} 塊`, blast: v => `爆炸傷害 ${v}`, hp: v => `生命 +${v}`,
  speed: v => `移速 +${Math.round(v * 100)}%`, magnet: v => `吸附 +${Math.round(v * 100)}%`,
  ammo: v => `彈數 +${v}`, medic: v => `每 ${v} 波補 1 格`, wall: v => `每場擋 ${v} 次`, tower: v => `每 ${v} 秒射一次`,
  reactor: v => `能量 +${Math.round(v * 100)}%`, vault: v => `金幣 +${Math.round(v * 100)}%`,
  shield: v => `每 ${v} 秒擋一次`, iron: v => `${v} 發鐵球,傷害 ${T.iron_damage} 倍`, frost: v => `${Math.round(v * 100)}% 凍住 ${T.frost_time} 秒`,
  recall: v => `裝填快 ${Math.round(v * 100)}%`, mine: v => `每波 ${v} 顆`, clover: v => `掉落率 +${Math.round(v * 100)}%` };
const fxText = f => Object.entries(f).map(([k, v]) => FX[k](v)).join('、');
const ICONS = { // 建設卡的圖
  shield: '<path d="M24 4 42 10v13q0 15-18 22Q6 38 6 23V10z" fill="#5cc3e6"/><path d="M24 10v29q-12-6-12-16v-9z" fill="#c9f1ff"/>',
  iron: '<circle cx="24" cy="26" r="18" fill="#8d979f"/><circle cx="18" cy="20" r="6" fill="#dfe6ea"/><path d="M9 33q15 10 30 0" stroke="#59636b" stroke-width="4" fill="none"/>',
  frost: '<path d="M24 4v40M7 14l34 20M41 14 7 34" stroke="#aef0ff" stroke-width="5"/><circle cx="24" cy="24" r="7" fill="#5cc3e6"/>',
  recall: '<path d="M6 44V26q0-6 4-9 4 3 4 9v18zM20 44V20q0-6 4-9 4 3 4 9v24zM34 44V14q0-6 4-9 4 3 4 9v30z" fill="#f6c445"/><path d="M4 40h40v5H4z" fill="#5cc3e6"/>',
  mine: '<path d="M22 3h4v10h-4zM3 24h9v4H3zM36 24h9v4h-9zM9 9l7 6-3 3-7-6zM39 9l-7 6 3 3 7-6z" fill="#b9ae95"/><circle cx="24" cy="28" r="15" fill="#4b545c"/><circle cx="24" cy="28" r="5" fill="#ff5d4a"/>',
  clover: '<path d="M25 26q2 12 9 19" stroke="#5d8a36" stroke-width="4" fill="none"/><circle cx="16" cy="15" r="9" fill="#8fc15a"/><circle cx="32" cy="15" r="9" fill="#8fc15a"/><circle cx="16" cy="29" r="9" fill="#79ab47"/><circle cx="32" cy="29" r="9" fill="#79ab47"/>',
  ammo: '<path d="M8 40V22q0-10 6-14 6 4 6 14v18zM28 40V22q0-10 6-14 6 4 6 14v18z" fill="#f6c445"/><path d="M4 40h40v5H4z" fill="#d9643a"/>',
  medic: '<path d="M5 20 24 6l19 14v25H5z" fill="#f4ecd8"/><path d="M20 22h8v6h6v8h-6v6h-8v-6h-6v-8h6z" fill="#d9643a"/>',
  wall: '<path d="M4 10h8v6h8v-6h8v6h8v-6h8v35H4z" fill="#b9ae95"/><path d="M4 26h40M4 36h40M16 16v10M30 26v10M18 36v9" stroke="#5d5646" stroke-width="3"/>',
  tower: '<path d="M14 18h20l4 27H10z" fill="#8fc15a"/><path d="M10 8h28v10H10z" fill="#5d8a36"/><path d="M24 11h22v5H24z" fill="#dfe8c4"/>',
  reactor: '<path d="M8 45 14 8h20l6 37z" fill="#33658a"/><path d="M27 10 15 29h8l-3 13 13-19h-8z" fill="#8fe3ff"/>',
  vault: '<path d="M4 10h40v35H4z" fill="#8a6a3a"/><circle cx="24" cy="27" r="12" fill="#f6c445"/><path d="M24 19v16M16 27h16" stroke="#8a6a3a" stroke-width="3"/>' };
function buyButton(act, id, lv, max, list) {
  const cost = costAt(list, lv);
  return lv >= max ? '<button disabled>已滿級</button>' : `<button class="buy" data-act="${act}" data-id="${id}" ${save.coins < cost ? 'disabled' : ''}>${lv ? '升級' : '建造'} ${cost} 金幣</button>`;
}
function card(title, lv, max, tip, fxAt, on, buttons, icon = '') {
  return `<div class="gear ${on ? 'on' : ''}"><span class="lv">${lv ? `${lv}/${max} 級` : '未建造'}</span>${icon ? `<svg viewBox="0 0 48 48" aria-hidden="true">${icon}</svg>` : ''}<b>${title}</b><p class="dim">${tip}</p>
    <p>${fxText(fxAt(Math.max(1, lv)))}</p>${lv && lv < max ? `<p class="dim">下一級:${fxText(fxAt(lv + 1))}</p>` : ''}<div class="row">${buttons}</div></div>`;
}
function gearCard(g) {
  const lv = save.owned[g.id] || 0, on = save.equipped[g.slot] === g.id || save.skills.includes(g.id);
  return card(g.name, lv, GEAR_MAX, g.tip, n => gearFx(g, n), on, (lv ? `<button data-act="wear" data-id="${g.id}">${on ? '卸下' : '裝上'}</button>` : '') + buyButton('buy', g.id, lv, GEAR_MAX, GEAR_COST));
}
const icon = id => `<svg viewBox="0 0 48 48" aria-hidden="true">${ICONS[id]}</svg>`;
const roomLeft = () => save.slots - save.active.length;
function baseCard(b) {
  if (!save.cards[b.id]) return '<div class="gear locked"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9 3h30v42H9z" fill="none" stroke="#6f8a80" stroke-width="3" stroke-dasharray="6 4"/><path d="M18 18q0-6 6-6t6 6q0 4-6 7v4M24 34v4" fill="none" stroke="#6f8a80" stroke-width="4"/></svg><b>還沒收集</b><p class="dim">打倒魔王必掉一張新卡,小磚塊也有機會</p></div>';
  const lv = save.base[b.id] || 0, on = has(b.id), full = roomLeft() <= 0;
  const no = '<button disabled>位置不夠</button>';
  const place = on ? `<button data-act="place" data-id="${b.id}">收起來</button>` : full ? no : `<button data-act="place" data-id="${b.id}">放上去</button>`;
  const buy = buyButton('build', b.id, lv, b.fx.length, BASE_COST);
  return card(b.name, lv, b.fx.length, b.tip, n => ({ [b.id]: b.fx[n - 1] }), on, lv ? place + buy : full ? no : buy, ICONS[b.id]);
}
function plots() { // 家裡的位置:蓋好的、空的、可以買的
  const name = id => BASE.find(b => b.id === id).name, cost = SLOT_COST[save.slots - SLOTS_FREE];
  return save.active.map(id => `<div class="plot on">${icon(id)}<b>${name(id)}</b><small>${save.base[id]} 級</small></div>`).join('')
    + Array.from({ length: Math.max(0, roomLeft()) }, () => '<div class="plot"><b>空位</b><small>從卡冊選一張</small></div>').join('')
    + (cost ? `<button class="plot more" data-act="slot" ${save.coins < cost ? 'disabled' : ''}><b>買一格</b><small>${cost} 金幣</small></button>` : '');
}
function showHome(focus) {
  mode = 'home';
  const keep = $('ui').scrollTop, posts = [1];
  for (let w = 6; w <= save.check + 1; w += 5) posts.push(w);
  if (!posts.includes(startAt)) startAt = posts[posts.length - 1];
  const shown = posts.length > 5 ? [1, ...posts.slice(-4)] : posts;
  if (!shown.includes(startAt)) startAt = 1;
  show(`<div class="box"><div class="top"><h2>我的家</h2><span class="coins">${save.coins} 金幣</span></div>
    <p>最佳紀錄:${save.bestWave ? `第 ${save.bestWave} 波` : '還沒出擊'}</p>
    ${posts.length > 1 ? `<div class="levels">${shown.map(w => `<button data-act="from" data-id="${w}" class="${w === startAt ? 'on' : ''}">第 ${w} 波<small>${w === 1 ? '從頭開始' : '據點'}</small></button>`).join('')}</div>` : ''}
    <button class="go" data-act="play">出擊:從第 ${startAt} 波開始</button>
    ${settings()}
    <h2 class="part">磚塊國情報</h2><p class="dim">打倒大魔王,就能看到磚塊國研究所的新動畫。</p><div class="levels">${STORY.filter(s => s.at <= Math.max(save.check, save.story || 0)).map(s => `<button data-act="read" data-id="${s.at}">▶ ${s.at ? `第 ${s.at} 波` : '序章'}<small>${s.at ? (s.techName || '最終') : '磚塊國'}</small></button>`).join('')}</div>
    <h2 class="part">建設位置 ${save.active.length}/${save.slots}</h2><div class="plots">${plots()}</div>
    <h2 class="part">卡冊 ${Object.keys(save.cards).length}/${BASE.length}</h2><p class="dim">蓋好的卡要放在位置上才有效。收起來不會掉等級,隨時能免費換。</p>
    <div class="cards">${[...BASE].sort((a, b) => !!save.cards[b.id] - !!save.cards[a.id]).map(baseCard).join('')}</div>
    <h2 class="part">戰車裝備</h2><div>${Object.entries(SLOTS).map(([s, n]) => `<section><h3>${n}(${s === 'skill' ? '帶兩招,戰鬥中按按鈕施放' : '裝一件'})</h3><div class="cards">${GEAR.filter(g => g.slot === s).map(gearCard).join('')}</div></section>`).join('')}</div></div>`, focus);
  if (focus) $('ui').scrollTop = keep;
}
function showResult() {
  const R = run, waves = R.cleared - R.from + 1, next = save.check >= R.from ? save.check + 1 : R.from;
  const again = next > R.from ? `<button class="alt" data-act="again" data-id="${next}">繼續玩:從據點第 ${next} 波</button>` : '';
  show(`<div class="box narrow"><p class="dim">${R.hp > 0 ? '撤退回家' : '戰車被打壞了'}</p><h1>撐到第 ${R.wave} 波</h1>
    <p>${R.wave > R.record ? '新紀錄!' : `最佳紀錄:第 ${save.bestWave} 波`}</p>
    <table><tr><td>打碎磚塊</td><td>${R.kills}</td></tr><tr><td>撐了多久</td><td>${Math.floor(R.time / 60)} 分 ${Math.round(R.time % 60)} 秒</td></tr>
    <tr><td>撿到金幣${base('vault') ? '(含金庫加成)' : ''}</td><td>${R.banked - waves * T.wave_coins}</td></tr><tr><td>清完 ${waves} 波獎勵</td><td>${waves * T.wave_coins}</td></tr>${R.found ? `<tr><td>新裝備</td><td>${R.found}</td></tr>` : ''}${R.newCards.length ? `<tr><td>新建設卡</td><td>${R.newCards.join('、')}</td></tr>` : ''}</table>
    <p class="coins">帶回 ${R.banked} 金幣</p><button class="go" data-act="home">回家建設升級</button>${again}
    <button class="alt" data-act="again" data-id="${R.from}">繼續玩:從第 ${R.from} 波再來</button></div>`);
}
function settings() {
  const row = (name, act, now, list) => `<div class="set"><span>${name}</span>${list.map(([v, n]) => `<button data-act="${act}" data-id="${v}" class="${v === now ? 'on' : ''}" aria-pressed="${v === now}">${n}</button>`).join('')}</div>`;
  return (touchy ? row('移動', 'move', save.move, [['follow', '跟手指'], ['stick', '搖桿']]) : '') + row('射擊', 'auto', autoOn() ? 'yes' : 'no', [['yes', '自動'], ['no', '自己瞄']]) + row('速度', 'pace', paceName(), [['slow', '慢'], ['normal', '普通'], ['fast', '快']]);
}
function changed(act, id) { store(); const s = `[data-act=${act}][data-id=${id}]`; if (mode === 'pause') { mode = 'play'; pause(); $('ui').querySelector(s).focus(); } else showHome(s); }
function pause() {
  if (mode !== 'play') return;
  mode = 'pause';
  show(`<div class="box narrow"><h2>暫停</h2><button class="go" data-act="resume">繼續</button>
    ${settings()}<button class="alt" data-act="mute">音效:${save.mute ? '關' : '開'}</button><button class="alt" data-act="quit">撤退回家(金幣全部帶走)</button></div>`);
}
function resume() { mode = 'play'; show(null); }
// 疲勞提醒:這一場連續打了 rest_every 波,停下來問一聲(新的一波已經排好,但還沒開始動)
function restBreak(played) {
  if (mode !== 'play') return;
  mode = 'pause';
  show(`<div class="box narrow"><h2>休息一下吧</h2><p>這一場已經連續打了 ${played} 波。<br>讓眼睛和手指休息一下,喝口水再回來。</p>
    <button class="go" data-act="resume">繼續打</button><button class="alt" data-act="quit">回家(金幣全部帶走)</button></div>`);
}
const ACTS = {
  intro: () => { if (save.intro) startRun(startAt); else { save.intro = true; store(); playMovie(0, 'start'); } },
  read: id => showStory(STORY.find(s => s.at === +id), false),
  auto: id => { save.auto = id === 'yes'; changed('auto', id); },
  move: id => { save.move = id; changed('move', id); },
  pace: id => { save.pace = id; changed('pace', id); },
  boost: id => { if (performance.now() - boostAt > 350) pickBoost(id); }, // 避免連點時誤選
  play: () => startRun(startAt),
  again: id => startRun(+id),
  home: () => showHome(),
  from: id => { startAt = +id; showHome('.levels .on'); },
  build: id => {
    const lv = save.base[id] || 0, cost = costAt(BASE_COST, lv);
    if (lv >= BASE.find(b => b.id === id).fx.length || save.coins < cost || !save.cards[id] || (!lv && roomLeft() <= 0)) return;
    save.coins -= cost; save.base[id] = lv + 1;
    if (!lv) save.active.push(id);
    store(); sfx(200, 700, 0.3, 'square', 0.25); showHome(`[data-act=build][data-id=${id}]:not(:disabled)`);
  },
  slot: () => {
    const cost = SLOT_COST[save.slots - SLOTS_FREE];
    if (!cost || save.coins < cost) return;
    save.coins -= cost; save.slots++; store(); sfx(200, 700, 0.3, 'square', 0.25); showHome('.plot.more');
  },
  place: id => {
    if (save.active.includes(id)) save.active = save.active.filter(a => a !== id);
    else if (roomLeft() > 0 && save.base[id]) save.active.push(id);
    store(); showHome(`[data-act=place][data-id=${id}]`);
  },
  resume,
  mute: () => { save.mute = !save.mute; store(); mode = 'play'; pause(); $('ui').querySelector('[data-act=mute]').focus(); },
  quit: () => endRun(),
  buy: id => {
    const lv = save.owned[id] || 0, cost = costAt(GEAR_COST, lv), slot = GEAR.find(g => g.id === id).slot;
    if (lv >= GEAR_MAX || save.coins < cost) return;
    save.coins -= cost; save.owned[id] = lv + 1;
    if (!lv && slot !== 'skill') save.equipped[slot] = id;
    if (!lv && slot === 'skill' && save.skills.length < SKILLS_MAX) save.skills.push(id);
    store(); sfx(300, 900, 0.2, 'triangle', 0.3); showHome(`[data-act=wear][data-id=${id}]`);
  },
  wear: id => {
    const slot = GEAR.find(g => g.id === id).slot;
    if (slot === 'skill') { // 最多帶兩招,再裝就換掉最早的
      if (save.skills.includes(id)) save.skills = save.skills.filter(s => s !== id); else save.skills = [...save.skills, id].slice(-SKILLS_MAX);
    } else if (save.equipped[slot] === id) delete save.equipped[slot]; else save.equipped[slot] = id;
    store(); showHome(`[data-act=wear][data-id=${id}]`);
  },
};
$('ui').addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) ACTS[b.dataset.act](b.dataset.id);
});
$('pause').addEventListener('click', pause);
$('skip').addEventListener('click', endMovie);
$('skills').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); useSkill(+b.dataset.i); } });

// ---- 操作 ----
// 每次事件都依「現在真的按著什麼」重算,漏掉一次放開也不會卡住。
const MOVE = { KeyW: ['y', -1], ArrowUp: ['y', -1], KeyS: ['y', 1], ArrowDown: ['y', 1], KeyA: ['x', -1], ArrowLeft: ['x', -1], KeyD: ['x', 1], ArrowRight: ['x', 1] };
const NAMES = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight' };
const keyOf = e => MOVE[e.code] ? e.code : NAMES[(e.key || '').toLowerCase()]; // 有些鍵盤不提供 code
let keys = [], stick = null, aimer = null;
function readMove() {
  const v = { x: 0, y: 0 };
  if (stick && save.move === 'stick') {
    const dx = stick.x - stick.x0, dy = stick.y - stick.y0, l = Math.hypot(dx, dy);
    if (l > 6) { v.x = dx / Math.max(52, l); v.y = dy / Math.max(52, l); }
  } else if (!stick) for (const k of keys) v[MOVE[k][0]] = MOVE[k][1]; // 相反方向以最後按的為準
  input.mx = v.x; input.my = v.y;
}
function turnTo(dx, dy, dt) {
  const turn = ((Math.atan2(dy, dx) - run.face + Math.PI * 5) % TAU) - Math.PI;
  run.face = (run.face + turn * Math.min(1, 14 * dt)) % TAU;
}
function followFinger(dt) { // 戰車立刻跟上手指拖到的位置
  const R = run, dx = stick.gx - R.x, dy = stick.gy - R.y, l = Math.hypot(dx, dy);
  if (l < 0.5) return;
  const v = T.drag_speed * (R.st.speed / T.tank_speed) * (R.slow > 0 ? T.slow_factor * 0.4 : 1) / T['pace_' + paceName()];
  const m = Math.min(l, v * dt);
  R.x = clamp(R.x + dx / l * m, 26, FW - 26); R.y = clamp(R.y + dy / l * m, 26, FH - 26);
  if (l > 3) turnTo(dx, dy, dt);
}
function resetInput() { keys = []; stick = aimer = null; input.held = input.queued = false; readMove(); }
addEventListener('keydown', e => {
  if (e.code === 'KeyM' && !e.repeat && mode !== 'pause') { save.mute = !save.mute; store(); }
  if (mode === 'movie' && !e.repeat && ['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); endMovie(); return; }
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { if (mode === 'play') pause(); else if (mode === 'pause') resume(); }
  if (!e.repeat && (e.code === 'KeyQ' || e.code === 'KeyE')) useSkill(e.code === 'KeyQ' ? 0 : 1);
  if (mode === 'boost' && /^[1-4]$/.test(e.key)) pickBoost(boostList()[e.key - 1]);
  const k = keyOf(e);
  if (!k || e.ctrlKey || e.metaKey) return;
  if (mode === 'play') e.preventDefault();
  if (!e.repeat || !keys.includes(k)) { keys = keys.filter(o => o !== k); keys.push(k); readMove(); }
});
addEventListener('keyup', e => { const k = keyOf(e); if (k) { keys = keys.filter(o => o !== k); readMove(); } });
addEventListener('blur', () => { resetInput(); pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { resetInput(); pause(); } });
const cv = $('game');
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || mode !== 'play') return;
  try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 指標已放開 */ }
  input.mouse = { x: e.clientX, y: e.clientY };
  if (e.button === 0) input.held = true;
});
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') input.mouse = { x: e.clientX, y: e.clientY }; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerType === 'mouse') input.held = false; });

function onTouch(e) {
  if (e.target === cv && e.cancelable) e.preventDefault(); // 擋掉長按選字、縮放等會中斷拖曳的手勢
  const on = [...e.touches].filter(t => t.target === cv), find = p => p && on.find(t => t.identifier === p.id);
  if (stick && !find(stick)) stick = null;
  if (aimer && !find(aimer)) { aimer = null; if (e.type === 'touchend' && mode === 'play') input.queued = true; }
  for (const t of on) {
    let p = [stick, aimer].find(p => p && p.id === t.identifier);
    if (!p && mode === 'play') { // 沒人管的手指(例如暫停前就按著)會重新接手
      const n = { id: t.identifier, x0: t.clientX, y0: t.clientY };
      if (autoOn() ? !stick : t.clientX < innerWidth / 2) { if (!stick) { p = stick = n; n.gx = run.x; n.gy = run.y; } } else if (!aimer) { p = aimer = n; input.queued = false; } // 重新瞄準就取消排隊中的那發
      input.mouse = null;
    }
    if (!p) continue;
    const mx = t.clientX - (p.x ?? t.clientX), my = t.clientY - (p.y ?? t.clientY);
    p.x = t.clientX; p.y = t.clientY;
    const dx = p.x - p.x0, dy = p.y - p.y0, l = Math.hypot(dx, dy);
    if (p === stick && l > 60) { p.x0 += dx * (1 - 60 / l); p.y0 += dy * (1 - 60 / l); } // 搖桿中心跟著手指
    if (p === stick && mode === 'play') { // 目標停在邊界內,所以反方向拖立刻有反應
      p.gx = clamp(p.gx + mx * T.drag_gain / view.s, 26, FW - 26); p.gy = clamp(p.gy + my * T.drag_gain / view.s, 26, FH - 26);
    }
    if (p === aimer && l > 10 && run) run.aim = Math.atan2(dy, dx);
  }
  readMove();
}
for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(n, onTouch, { passive: false });

// ---- 畫面 ----
const c = cv.getContext('2d');
let view = { s: 1, x: 0, y: 0, r: 1 };
function fit() {
  const r = Math.min(devicePixelRatio || 1, 2), s = Math.min(innerWidth / FW, innerHeight / (FH + HUD));
  view = { s, r, x: (innerWidth - FW * s) / 2, y: (innerHeight - (FH + HUD) * s) * 0.35 };
  cv.width = innerWidth * r; cv.height = innerHeight * r;
  const below = innerHeight - view.y - (FH + HUD) * s, side = innerWidth - view.x - FW * s, k = $('skills').style; // 放在戰場下方;沒空間就放右邊
  k.flexDirection = below < 64 && side > 100 ? 'column' : 'row';
  k.left = (below < 64 && side > 100 ? view.x + FW * s + 12 : innerWidth - 12) + 'px'; // 靠右,讓另一隻手拖曳
  k.transform = below < 64 && side > 100 ? 'none' : 'translateX(-100%)';
  k.bottom = (below < 64 ? 16 : Math.max(8, below - 72)) + 'px';
  $('pause').style.left = view.x + FW * s - 50 + 'px';
  $('pause').style.top = Math.max(2, view.y + HUD * s / 2 - 22) + 'px';
}
addEventListener('resize', fit); fit();
function toWorld(x, y) { return { x: (x - view.x) / view.s, y: (y - view.y) / view.s - HUD }; }
function box(x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
function disc(x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function poly(pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach(p => c.lineTo(p[0], p[1])); c.fill(); }
function lines(color, width, ...paths) {
  c.strokeStyle = color; c.lineWidth = width; c.beginPath();
  for (const p of paths) p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]));
  c.stroke();
}
function text(s, x, y, size, color, align = 'left') {
  c.font = `800 ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(s, x, y);
}

function drawBrick(k) {
  const wind = k.state === 'windup', hot = wind && Math.floor(k.t * 12) % 2 === 0;
  const look = Math.atan2(run.y - k.y, run.x - k.x);
  c.save(); c.translate(k.x + (wind && !calm ? Math.sin(k.t * 70) * 3 : 0), k.y);
  if (k.plate) { // 魔王的護甲:鐵板加鉚釘,越破越多裂痕
    box(-k.w / 2, -k.h / 2 + 5, k.w, k.h, 8, 'rgba(0,0,0,.35)'); box(-k.w / 2, -k.h / 2, k.w, k.h, 8, k.flash > 0 ? '#ffffff' : COLORS.plate);
    box(-k.w / 2 + 6, -k.h / 2 + 6, k.w - 12, k.h - 12, 5, '#7b8893');
    for (const y of [-k.h / 2 + 14, k.h / 2 - 14]) for (const x of [-14, 14]) disc(x, y, 4, '#c3ccd3');
    if (k.hp < k.max * 0.6) lines('#2b3238', 4, [[-10, -k.h / 4], [4, -4], [-6, k.h / 5]]);
    if (k.hp < k.max * 0.3) lines('#2b3238', 4, [[12, -k.h / 3], [0, 6], [10, k.h / 3]]);
    c.restore(); return;
  }
  if (phased(k)) c.globalAlpha = 0.28; else if (k.kind === 'ghost') c.globalAlpha = 0.85;
  if (k.boss || k.child) c.scale(k.w / BW, k.h / BH);
  box(-BW / 2, -BH / 2 + 5, BW, BH, 7, 'rgba(0,0,0,.35)');
  if (k.kind === 'big') poly([[-20, -20], [-24, -40], [-11, -29], [0, -43], [11, -29], [24, -40], [20, -20]], '#f6c445'); // 皇冠
  if (k.kind === 'rammer' || k.kind === 'mini') for (const q of [-1, 1]) poly([[q * 38, -20], [q * 41, -38], [q * 18, -20]], '#f4ecd8');
  box(-BW / 2, -BH / 2, BW, BH, 7, k.flash > 0 ? '#fff3dc' : hot ? '#ffd0a8' : COLORS[k.kind]);
  lines('rgba(30,12,8,.3)', 3, [[-42, 11], [42, 11]], [[-16, 11], [-16, 23]], [[20, 11], [20, 23]]); // 磚縫
  if (k.kind === 'shield') { box(-BW / 2, BH / 2 - 13, BW, 13, 4, '#d5dde3'); for (const x of [-30, 0, 30]) disc(x, BH / 2 - 6.5, 3, '#7d8a96'); } // 底部鐵板
  if (k.kind === 'splitter') lines('#7a4b12', 3, [[0, -BH / 2], [-6, -10], [5, 0], [-5, 10], [0, BH / 2]]); // 中間的裂縫
  if (k.kind === 'medic') { box(26, -14, 8, 26, 2, '#3fae5a'); box(17, -5, 26, 8, 2, '#3fae5a'); } // 綠十字
  if (k.kind === 'ghost') { c.fillStyle = COLORS.ghost; for (const x of [-30, -10, 10, 30]) { c.beginPath(); c.arc(x, BH / 2, 10, 0, Math.PI); c.fill(); } } // 飄動的下擺
  if (k.kind === 'bomber') { box(-15, -38, 30, 18, 4, '#3b424b'); box(-19, -42, 38, 8, 3, '#252b32'); }
  else if (k.shooter) {
    const gun = { turret: '#4a3f86', ice: '#e6fbff', spread: '#8a2f63' }[k.kind];
    for (const q of k.kind === 'spread' ? [-0.42, 0.42, 0] : [0]) { c.save(); c.rotate(look + q); box(8, -8, 46, 16, 4, gun); c.restore(); }
  }
  const harm = 1 - k.hp / k.max; // 受傷越重,裂痕越多
  if (harm > 0) lines('#2b100a', 3, [[-40, -8], [-30, 2], [-34, 14]]);
  if (harm > 0.45) lines('#2b100a', 3, [[40, 16], [31, 4], [37, -10]]);
  if (harm > 0.7) lines('#2b100a', 3, [[-4, 22], [3, 12], [-2, 5]]);
  for (const q of [-13, 13]) {
    if (k.state === 'stun') { lines('#2b100a', 4, [[q - 6, -12], [q + 6, 0]], [[q + 6, -12], [q - 6, 0]]); continue; }
    disc(q, -6, 10, k.boss && k.hp < k.max / 2 ? '#ffd23f' : '#fffaf0'); disc(q + Math.cos(look) * 4, -6 + Math.sin(look) * 4, 4.5, '#1d1512');
    if (k.kind === 'rammer' || k.boss) lines('#2b0710', 4, [[q * 1.9, -19], [q * 0.4, -12]]);
  }
  if (k.frozen > 0 && k.tag) { box(-13, -22, 26, 44, 2, '#f7d54a'); text('定', 0, 1, 22, '#b3201c', 'center'); } // 符咒
  else if (k.frozen > 0) { c.globalAlpha = 0.55; box(-BW / 2 - 4, -BH / 2 - 4, BW + 8, BH + 8, 9, '#aef0ff'); c.globalAlpha = 1; lines('#ffffff', 3, [[-34, -14], [-22, -22]], [[-34, -2], [-10, -22]]); }
  if (k.boss) { box(-15, 8, 30, 10, 3, '#1d0a12'); for (const q of [-12, -4, 4]) poly([[q, 8], [q + 8, 8], [q + 4, 14]], '#fffaf0'); }
  c.restore();
  if (weakOn(k)) drawWeak(k);
}
const ballColor = () => run && run.fever > 0 ? '#ffd23f' : ({ pierce: '#7fe3ef', blast: '#ff9b4a' }[save.equipped.core] || '#fff3c4');
function drawTank() {
  const R = run, gear = save.equipped;
  if (R.hp <= 0 || (R.inv > 0 && Math.floor(R.inv * 14) % 2)) return;
  c.save(); c.translate(R.x, R.y);
  c.save(); c.rotate(R.face);
  const o = ((R.x + R.y) % 10 + 10) % 10;
  for (const y of [-27, 14]) { box(-27, y, 54, 13, 5, '#33402a'); for (let i = -24 + o; i < 26; i += 10) lines('#1f281a', 3, [[i, y + 1], [i, y + 12]]); }
  if (gear.body === 'engine') { box(-34, -11, 14, 8, 3, '#f6c445'); box(-34, 3, 14, 8, 3, '#f6c445'); }
  box(-24, -18, 48, 36, 7, gear.body === 'armor' ? '#aab6ae' : '#8fc15a');
  c.restore();
  c.save(); c.rotate(R.aim);
  if (gear.barrel === 'scatter') poly([[6, -6], [38, -13], [38, 13], [6, 6]], '#dfe8c4');
  else if (gear.barrel === 'rapid') { box(4, -10, 36, 8, 3, '#dfe8c4'); box(4, 2, 36, 8, 3, '#dfe8c4'); }
  else box(4, -6, 36, 12, 3, '#dfe8c4');
  c.restore();
  disc(0, 0, 14, '#5d8a36'); disc(0, 0, 7, ballColor());
  if (R.shield) { c.globalAlpha = 0.22; disc(0, 0, 38, '#9be4fa'); c.globalAlpha = 1; c.strokeStyle = '#c9f1ff'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 38, 0, TAU); c.stroke(); }
  if (R.slow > 0) { // 減速中:冰環和冰晶
    c.globalAlpha = 0.45; disc(0, 0, 36, '#5cc3e6'); c.globalAlpha = 1;
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; lines('#e6fbff', 4, [[Math.cos(a) * 27, Math.sin(a) * 27], [Math.cos(a) * 38, Math.sin(a) * 38]]); }
  }
  if (R.cool > 0) { // 裝填進度
    c.strokeStyle = 'rgba(244,236,216,.85)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 46, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - R.cool / reloadTime())); c.stroke();
  }
  c.restore();
}
function drawAim() {
  if (run.ending || (!input.mouse && !aimer && !autoOn())) return;
  const g = makeBall(run.aim), pts = [];
  g.left = 2;
  for (let d = 0; d < T.aim_line && g.left >= 0; d += 24) { moveBall(g, 24); pts.push([g.x, g.y]); }
  pts.forEach((p, i) => { c.globalAlpha = 0.85 - 0.65 * i / pts.length; disc(p[0], p[1], 3.5, '#f4ecd8'); });
  c.globalAlpha = 1;
}
function drawHome() { // 防線上看得到自己蓋的東西
  const R = run;
  for (let i = 0; i < R.wall; i++) { const w = FW / R.wall; box(i * w + 3, FH - 24, w - 6, 22, 4, '#b9ae95'); lines('#7d7460', 3, [[i * w + 8, FH - 13], [(i + 1) * w - 8, FH - 13]]); }
  if (has('tower')) for (const x of [34, FW - 34]) { poly([[x - 15, FH - 44], [x + 15, FH - 44], [x + 21, FH - 8], [x - 21, FH - 8]], '#8fc15a'); box(x - 21, FH - 66, 42, 24, 4, '#5d8a36'); disc(x, FH - 54, 7, '#dfffa8'); }
}
function drawField() {
  const R = run;
  drawHome();
  for (const m of R.mines) { disc(m.x, m.y, 15, '#2b3238'); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; lines('#b9ae95', 4, [[m.x + Math.cos(a) * 13, m.y + Math.sin(a) * 13], [m.x + Math.cos(a) * 20, m.y + Math.sin(a) * 20]]); } disc(m.x, m.y, 5, '#ff5d4a'); }
  for (const d of R.drops) {
    if (d.kind === 'coin') {
      c.fillStyle = '#f6c445'; c.beginPath();
      c.ellipse(d.x, d.y, calm ? 10 : 10 * Math.abs(Math.cos(d.t * 4)) + 2, 11, 0, 0, TAU); c.fill();
    } else if (d.kind === 'card') {
      c.save(); c.translate(d.x, d.y); c.rotate(calm ? 0 : Math.sin(d.t * 4) * 0.15); box(-19, -26, 38, 52, 5, '#f6c445'); box(-15, -22, 30, 44, 3, '#213531'); poly([[-11, 2], [0, -12], [11, 2], [8, 2], [8, 14], [-8, 14], [-8, 2]], '#f4ecd8'); c.restore();
    } else if (d.kind === 'heart') {
      const q = calm ? 1 : 1 + Math.sin(d.t * 6) * 0.1;
      c.save(); c.translate(d.x, d.y); c.scale(q, q); disc(-8, -5, 10, '#ff5d6c'); disc(8, -5, 10, '#ff5d6c'); poly([[-17, 0], [17, 0], [0, 18]], '#ff5d6c'); disc(-9, -7, 3, '#ffd9dd'); c.restore();
    } else { box(d.x - 20, d.y - 17, 40, 34, 5, '#f6c445'); box(d.x - 20, d.y - 4, 40, 7, 0, '#7a4b12'); box(d.x - 5, d.y - 8, 10, 15, 2, '#f4ecd8'); }
  }
  for (const k of R.bricks) drawBrick(k);
  drawAim();
  for (const q of R.clones) { // 分身:半透明
    c.save(); c.globalAlpha = q.t < 1 ? 0.3 : 0.6; c.translate(q.x, q.y); box(-27, -25, 13, 50, 5, '#33402a'); box(14, -25, 13, 50, 5, '#33402a'); box(-18, -23, 36, 46, 7, '#9be4fa');
    c.rotate(q.aim ?? -Math.PI / 2); box(4, -6, 36, 12, 3, '#e6fbff'); disc(0, 0, 13, '#5cc3e6'); c.restore();
  }
  drawTank();
  for (const b of R.balls) {
    const p = []; for (let i = 0; i < b.tail.length; i += 2) p.push([b.tail[i], b.tail[i + 1]]);
    p.push([b.x, b.y]);
    const hue = b.iron ? '#c3ccd3' : ballColor();
    c.globalAlpha = 0.35; lines(hue, ballRadius(b) * 1.15, p); c.globalAlpha = b.ghost ? 0.7 : 1;
    const rr = ballRadius(b);
    if (b.iron) disc(b.x, b.y, rr + 2, '#39424a');
    disc(b.x, b.y, rr, hue); c.globalAlpha = 1;
  }
  const lit = calm ? 0.5 : (Math.sin(R.time * TAU * T.bullet_blink * Math.min(1, 1 / T['pace_' + paceName()])) + 1) / 2; // 敵彈一亮一暗,外圈跟著放大
  for (const b of R.bullets) {
    const ice = b.kind === 'ice', hue = ice ? '#4fd8ff' : '#ff3d6e';
    c.globalAlpha = 0.25 + 0.4 * lit; disc(b.x, b.y, 17 + 9 * lit, hue); c.globalAlpha = 1;
    const q = r => ice ? [[b.x, b.y - r * 1.35], [b.x + r, b.y], [b.x, b.y + r * 1.35], [b.x - r, b.y]] : null;
    for (const [r, col] of [[15, '#12080f'], [11.5, '#ffffff'], [8, lit > 0.5 ? '#ffffff' : hue]]) if (ice) poly(q(r), col); else disc(b.x, b.y, r, col);
  }
  for (const b of R.bombs) { // 紅圈是爆炸範圍,內圈縮到中心就爆
    const q = b.t / T.bomb_time, p = 1 - q;
    c.globalAlpha = 0.22; disc(b.x, b.y, T.bomb_radius, '#ff4a3a'); c.globalAlpha = 1;
    c.strokeStyle = '#ff6b4a'; c.lineWidth = 4;
    for (const r of [T.bomb_radius, T.bomb_radius * q]) { c.beginPath(); c.arc(b.x, b.y, r, 0, TAU); c.stroke(); }
    const x = b.x0 + (b.x - b.x0) * p, y = b.y0 + (b.y - b.y0) * p - Math.sin(p * Math.PI) * 130;
    disc(x, y, 15, '#20252b'); disc(x - 4, y - 5, 4, '#6b7480'); disc(x + 9, y - 14, 5, '#f6c445');
  }
  for (const f of R.fx) {
    if (f.ring) {
      c.globalAlpha = f.t / 0.22; c.strokeStyle = f.heal ? '#5fdc7a' : '#ff9b4a'; c.lineWidth = 5; c.beginPath();
      c.arc(f.x, f.y, T.blast_radius * (1 - f.t / 0.3), 0, TAU); c.stroke();
    } else if (f.bolt) { c.globalAlpha = Math.min(1, f.t * 5); lines('#8fb8ff', 13, f.bolt); lines('#ffffff', 5, f.bolt); }
    else if (f.beam) { c.globalAlpha = f.t / 0.14; lines('#dfffa8', 6, [[f.x, f.y], [f.x2, f.y2]]); }
    else { c.globalAlpha = Math.min(1, f.t * 4); c.fillStyle = f.color; c.fillRect(f.x - f.s / 2, f.y - f.s / 2, f.s, f.s); }
  }
  for (const t of R.texts) { c.globalAlpha = Math.min(1, t.t * 2); text(t.text, clamp(t.x, 130, FW - 130), t.y, t.size, t.color, 'center'); }
  c.globalAlpha = 1;
  if (R.fever > 0) { c.globalAlpha = (calm ? 0.12 : 0.1 + 0.08 * Math.sin(R.time * 10)) * Math.min(1, R.fever); c.strokeStyle = '#ffd23f'; c.lineWidth = 40; c.strokeRect(0, 0, FW, FH); c.globalAlpha = 1; }
  const boss = R.bricks.find(k => k.boss);
  if (boss) { // 魔王血條
    box(90, 10, FW - 180, 20, 5, '#12080f'); box(93, 13, (FW - 186) * clamp(boss.hp / boss.max, 0, 1), 14, 4, '#ff5d4a');
    const armor = (boss.plates || []).filter(p => p.hp > 0).length;
    text(R.lineup + (armor ? `(護甲 ${armor})` : ''), FW / 2, 21, 17, '#ffffff', 'center');
  }
}
function draw() {
  c.setTransform(view.r, 0, 0, view.r, 0, 0);
  c.fillStyle = '#14211f'; c.fillRect(0, 0, innerWidth, innerHeight);
  c.translate(view.x, view.y); c.scale(view.s, view.s);
  if (run) { // 狀態列
    for (let i = 0; i < run.st.hp; i++) box(16 + i * 24, 12, 18, 26, 4, i < run.hp ? '#8fc15a' : '#33453f');
    text(`第 ${run.wave} 波`, 16, 63, 30, '#f4ecd8'); text(`最佳 ${save.bestWave}`, 150, 64, 22, '#a9bdb3');
    disc(430, 26, 12, '#f6c445'); text(String(run.coins), 450, 27, 32, '#f6c445');
    const got = Object.entries(BOOSTS).filter(([id]) => run.boost[id]).map(([id, n]) => n[0] + run.boost[id]).join(' ');
    text(got, 418, 64, 26, '#9be4fa');
    box(16, 82, FW - 32, 7, 3, '#33453f'); // 能量條
    const e = clamp(run.energy / energyNeed(), 0, 1); if (e > 0) box(16, 82, (FW - 32) * e, 7, 3, '#5cc3e6');
  }
  c.translate(0, HUD);
  c.save(); c.beginPath(); c.rect(0, 0, FW, FH); c.clip();
  c.fillStyle = '#2a413b'; c.fillRect(0, 0, FW, FH);
  if (run && mode === 'play' && run.shake && !calm) c.translate((Math.random() - 0.5) * run.shake, (Math.random() - 0.5) * run.shake);
  c.fillStyle = '#304a43';
  for (let y = 0; y < 11; y++) for (let x = y % 2; x < 8; x += 2) c.fillRect(x * 90, y * 100, 90, 100);
  c.fillStyle = '#b8472c'; for (let x = 0; x < FW; x += 48) c.fillRect(x, FH - 8, 28, 8); // 防線
  if (run) drawField();
  c.restore();
  c.setTransform(view.r, 0, 0, view.r, 0, 0);
  if (stick && save.move !== 'stick') { c.strokeStyle = 'rgba(244,236,216,.45)'; c.lineWidth = 3; c.beginPath(); c.arc(stick.x, stick.y, 34, 0, TAU); c.stroke(); }
  for (const p of [save.move === 'stick' ? stick : null, aimer]) if (p) { // 手指位置提示
    const dx = p.x - p.x0, dy = p.y - p.y0, l = Math.hypot(dx, dy), q = l > 48 ? 48 / l : 1;
    c.strokeStyle = 'rgba(244,236,216,.5)'; c.lineWidth = 3; c.beginPath(); c.arc(p.x0, p.y0, 48, 0, TAU); c.stroke();
    disc(p.x0 + dx * q, p.y0 + dy * q, 20, 'rgba(244,236,216,.6)');
  }
}

// ---- 主迴圈 ----
const MANUAL = new URLSearchParams(location.search).has('manual'); // ?manual:測試用,由外部推進時間
let lastT = 0, acc = 0, frameDt = 0;
function frame(t) {
  requestAnimationFrame(frame); // 先排下一格,單次錯誤不會讓整個遊戲停住
  frameDt = Math.min(0.1, (t - lastT) / 1000 || 0);
  acc = MANUAL ? 0 : acc + frameDt;
  lastT = t;
  while (acc >= STEP) { acc -= STEP; if (mode === 'play') step(STEP * T['pace_' + paceName()]); }
  if (mode === 'movie') { c.setTransform(view.r, 0, 0, view.r, 0, 0); c.fillStyle = '#14211f'; c.fillRect(0, 0, innerWidth, innerHeight); c.translate(view.x, view.y); c.scale(view.s, view.s); drawMovie(MANUAL ? 0 : frameDt); }
  else draw();
  if (mode === 'play') drawSkills();
}
window.game = { // 測試用接口
  resume, showStory, playMovie, endMovie, drawMovieAt: s => { c.setTransform(view.r, 0, 0, view.r, 0, 0); c.translate(view.x, view.y); c.scale(view.s, view.s); movie.t = s; drawMovie(0); }, get movie() { return movie; }, input, autoOn, paceName, startRun, pickBoost, useSkill, boostList, addBrick, step: () => { if (mode === 'play') step(STEP); },
  get run() { return run; }, get mode() { return mode; },
  get save() { return save; }, set save(v) { save = upgradeSave(Object.assign(fresh(), v)); },
};
showTitle(); requestAnimationFrame(frame);
