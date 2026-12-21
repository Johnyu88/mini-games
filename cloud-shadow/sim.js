// Pure game rules: no DOM, no randomness. The page and the Node solver run this same file.
var Sim = (function () {
  var C = CONFIG, TAU = Math.PI * 2;
  /** Horizontal centre of a cloud at time t. */
  function cloudX(c, t) {
    if (c.v) return c.x - c.span / 2 + drift(c, t); // 流雲:一直漂,到盡頭從另一端出現
    return c.x + c.amp * Math.sin(TAU * t / c.T + c.ph);
  }
  function drift(c, t) { return ((c.v * t + c.ph) % c.span + c.span) % c.span; }
  /** 0..1: how much of a drifting cloud's shadow is left near the ends of its track. */
  function edge(c, t) { if (!c.v) return 1; var q = drift(c, t); return Math.max(0, Math.min(1, Math.min(q, c.span - q) / C.drift_fade - 0.5)); }
  /** Current width: breathing clouds grow and shrink. */
  function width(c, t) { return c.br ? c.w * (1 + c.br * Math.sin(TAU * t / c.bT + (c.bph || 0))) : c.w; }
  /** Seconds of dry weather left for a rain cloud (Infinity for others); 0 while it rains. */
  function dryLeft(c, t) { if (!c.rain) return Infinity; var q = ((t + c.rain[2]) % c.rain[0] + c.rain[0]) % c.rain[0]; return q < c.rain[1] ? c.rain[1] - q : 0; }
  /** Horizontal centre of that cloud's shadow under the given sun tilt. */
  function shadowX(c, t, tilt) { return cloudX(c, t) + (c.y - c.cy) * tilt * (c.rev ? -1 : 1); } // 水鏡:倒影往反方向
  function solid(s, i) {
    var c = CLOUDS[i];
    return (!c.wisp || s.wisp[i] < C.wisp_life) && dryLeft(c, s.t) > 0 && edge(c, s.t) > 0;
  }
  function create(cp) {
    cp = cp || 0;
    var s = { t: 0, tilt: 0, wisp: CLOUDS.map(function () { return 0; }), cp: cp, sunOn: false,
      dew: DEWS.map(function () { return 0; }), falls: 0, done: false, events: [] };
    for (var i = 0; i <= cp; i++) if (ISLANDS[i].sun) s.sunOn = true;
    spawn(s); return s;
  }
  function spawn(s) {
    var k = ISLANDS[s.cp];
    s.x = s.cp ? k.l + 70 : 60; s.y = k.y; s.vx = 0; s.vy = 0; s.mom = 0; s.platV = 0;
    s.ground = -2; s.coyote = 0; s.buffer = 0; s.cut = true; s.dead = 0; s.face = 1; s.deep = false;
    for (var i = 0; i < s.wisp.length; i++) s.wisp[i] = 0;
  }
  function clone(s) {
    var o = Object.assign({}, s); o.wisp = s.wisp.slice(); o.dew = s.dew.slice(); o.events = []; return o;
  }
  function under(s, i, pad) {
    var c = CLOUDS[i]; return Math.abs(s.x - shadowX(c, s.t, s.tilt)) <= width(c, s.t) / 2 + pad;
  }
  function isDeep(s, y) {
    var n = 0;
    for (var i = 0; i < CLOUDS.length; i++)
      if (Math.abs(CLOUDS[i].y - y) < 1 && solid(s, i) && under(s, i, 8)) n++;
    return n > 1;
  }
  /** Surface under the feet at height y: cloud index, -2 for an island, -1 for nothing. */
  function support(s, y) {
    var i;
    for (i = 0; i < ISLANDS.length; i++) {
      var k = ISLANDS[i];
      if (Math.abs(k.y - y) < 1 && s.x + C.half_w > k.l && s.x - C.half_w < k.r) return -2;
    }
    if (s.ground >= 0 && Math.abs(CLOUDS[s.ground].y - y) < 1 && solid(s, s.ground) && under(s, s.ground, C.half_w)) return s.ground;
    for (i = 0; i < CLOUDS.length; i++)
      if (Math.abs(CLOUDS[i].y - y) < 1 && solid(s, i) && under(s, i, C.half_w)) return i;
    return -1;
  }
  function toward(v, to, d) { return v < to ? Math.min(to, v + d) : Math.max(to, v - d); }
  /** Advance one fixed step. input: {move:-1..1, sun:-1..1, jump:pressed this step, hold:jump is down}. */
  function step(s, input, dt) {
    if (s.done) { s.t += dt; return; }
    if (s.dead > 0) { s.t += dt; s.dead -= dt; if (s.dead <= 0) { spawn(s); s.events.push('spawn'); } return; }
    var i, g = s.ground, before = g >= 0 ? shadowX(CLOUDS[g], s.t, s.tilt) : 0;
    s.t += dt;
    if (s.sunOn) s.tilt = Math.max(-C.tilt_max, Math.min(C.tilt_max, s.tilt + input.sun * C.tilt_speed * dt));
    if (g >= 0) {
      var dx = shadowX(CLOUDS[g], s.t, s.tilt) - before;
      if (Math.abs(dx) > 40) s.platV = 0; // 流雲從另一端出現時不把人帶過去
      else { s.x += dx; s.platV = dx / dt; }
    } else if (g === -2) s.platV = 0;
    for (i = 0; i < CLOUDS.length; i++) if (CLOUDS[i].wisp) {
      if (s.wisp[i] > 0 || g === i) {
        var was = s.wisp[i]; s.wisp[i] += dt;
        if (was < C.wisp_life && s.wisp[i] >= C.wisp_life) s.events.push('puff');
        if (s.wisp[i] >= C.wisp_life + C.wisp_regrow) s.wisp[i] = 0;
      }
    }
    s.vx = toward(s.vx, input.move * C.move_speed, (g === -1 ? C.accel_air : C.accel_ground) * dt);
    if (input.move) s.face = input.move > 0 ? 1 : -1;
    if (g !== -1) { s.mom = 0; s.coyote = C.coyote; } else s.coyote -= dt;
    s.x += (s.vx + s.mom) * dt;
    if (g !== -1) {
      s.ground = support(s, s.y);
      if (s.ground === -1) s.mom = Math.max(-C.carry_max, Math.min(C.carry_max, s.platV));
    }
    s.deep = s.ground >= 0 && isDeep(s, s.y);
    if (s.deep) s.deepT = 0; else s.deepT = (s.deepT === undefined ? 9 : s.deepT) + dt;
    s.buffer = input.jump ? C.buffer : s.buffer - dt;
    if (s.buffer > 0 && s.coyote > 0) {
      var deep = s.deepT <= C.coyote;
      s.vy = -(deep ? C.deep_jump_v : C.jump_v);
      s.mom = Math.max(-C.carry_max, Math.min(C.carry_max, s.platV));
      s.ground = -1; s.coyote = 0; s.buffer = 0; s.cut = false; s.deepT = 9;
      s.events.push(deep ? 'deepjump' : 'jump');
    }
    if (s.ground === -1) {
      if (!input.hold && !s.cut && s.vy < 0) { s.vy *= C.jump_cut; s.cut = true; }
      s.vy = Math.min(C.max_fall, s.vy + (s.vy < 0 ? C.gravity : C.fall_gravity) * dt);
      for (i = 0; i < WINDS.length; i++) { // 上升氣流
        var z = WINDS[i];
        if (Math.abs(s.x - z.x) < z.w / 2 && s.y > z.top) { s.vy = Math.max(-C.rise_max, s.vy - C.rise_lift * dt); s.lift = true; }
      }
      var prev = s.y, ny = s.y + s.vy * dt;
      if (s.vy >= 0) {
        var bestY = Infinity, best = -1, k;
        for (i = 0; i < ISLANDS.length; i++) {
          k = ISLANDS[i];
          if (s.x + C.half_w > k.l && s.x - C.half_w < k.r && prev <= k.y + C.ledge_help && ny >= k.y && k.y < bestY) { bestY = k.y; best = -2; }
        }
        for (i = 0; i < CLOUDS.length; i++)
          if (prev <= CLOUDS[i].y + 0.01 && ny >= CLOUDS[i].y && solid(s, i) && under(s, i, C.half_w) && CLOUDS[i].y < bestY) { bestY = CLOUDS[i].y; best = i; }
        if (best !== -1) { ny = bestY; s.ground = best; s.events.push('land'); s.impact = s.vy; s.vy = 0; s.mom = 0; }
      }
      s.y = ny;
    }
    for (i = 0; i < ISLANDS.length; i++) { // cliffs are solid from the side
      var q = ISLANDS[i];
      if (s.y > q.y + C.ledge_help && s.x + C.half_w > q.l && s.x - C.half_w < q.r) {
        s.x = s.x < (q.l + q.r) / 2 ? q.l - C.half_w : q.r + C.half_w; s.vx = 0; s.mom = 0;
      }
      if (s.ground === -2 && s.y === q.y && s.x + C.half_w > q.l && s.x - C.half_w < q.r && i > s.cp) {
        s.cp = i; if (q.sun) s.sunOn = true; s.events.push('checkpoint');
      }
      if (q.home && s.ground === -2 && s.x > q.l + 190) { s.done = true; s.events.push('home'); }
    }
    if (s.x < -330) { s.x = -330; s.vx = 0; }
    for (i = 0; i < DEWS.length; i++) if (!s.dew[i]) {
      var ex = DEWS[i][0] - s.x, ey = DEWS[i][1] - (s.y - 16);
      if (ex * ex + ey * ey < C.dew_radius * C.dew_radius) { s.dew[i] = 1; s.events.push('dew'); }
    }
    if (s.y > C.death_y) { s.dead = C.dead_time; s.falls++; s.events.push('fall'); }
  }
  return { create: create, step: step, clone: clone, cloudX: cloudX, shadowX: shadowX, solid: solid, width: width, dryLeft: dryLeft, edge: edge };
})();
