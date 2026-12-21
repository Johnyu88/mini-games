// PROTOTYPE - NOT FOR PRODUCTION
// Question: 死掉後回家建設,會不會想馬上再撐一次?
// Date: 2026-12-20
// 所有可調數值都在這裡。遊戲即時讀取 CONFIG.<名稱>.value。距離單位:戰場寬 720、高 1100。
window.CONFIG = {
  seed: 1,
  volume: { value: 0.4, min: 0, max: 1, step: 0.05 },

  // ---- 操控 ----
  pace_slow: { value: 0.75, min: 0.3, max: 1, step: 0.05 },       // 遊戲速度
  pace_normal: { value: 1, min: 0.5, max: 1.5, step: 0.05 },
  pace_fast: { value: 1.25, min: 1, max: 2, step: 0.05 },
  drag_gain: { value: 1.4, min: 0.5, max: 4, step: 0.1 },         // 手指拖 1 公分,戰車走幾公分

  drag_speed: { value: 1500, min: 300, max: 4000, step: 50 },     // 戰車追上手指的速度,不受遊戲速度影響

  // ---- 戰車 ----
  tank_speed: { value: 280, min: 120, max: 500, step: 10 },       // 每秒移動距離
  tank_hp: { value: 5, min: 1, max: 12, step: 1 },
  tank_hit_radius: { value: 19, min: 8, max: 30, step: 1 },       // 比畫出來的車身小一點
  invuln_time: { value: 1, min: 0.2, max: 3, step: 0.1 },         // 受傷後無敵秒數
  magnet: { value: 110, min: 30, max: 400, step: 10 },            // 金幣吸附距離

  // ---- 子彈 ----
  reload: { value: 0.9, min: 0.1, max: 3, step: 0.05 },           // 裝填秒數,到了就能再射
  ball_cap: { value: 160, min: 20, max: 600, step: 10 },          // 場上子彈上限,超過就移除最舊的
  shots: { value: 6, min: 2, max: 20, step: 1 },                  // 每輪發數
  shot_gap: { value: 0.06, min: 0.02, max: 0.3, step: 0.01 },     // 連續發射的間隔秒數
  shot_speed: { value: 950, min: 300, max: 2000, step: 20 },
  shot_radius: { value: 7, min: 3, max: 14, step: 1 },
  shot_damage: { value: 1, min: 0.5, max: 10, step: 0.5 },
  bounces: { value: 12, min: 0, max: 60, step: 1 },
  blast_radius: { value: 95, min: 30, max: 250, step: 5 },
  aim_line: { value: 900, min: 0, max: 2000, step: 50 },          // 預測線長度

  flight_max: { value: 4, min: 0.5, max: 8, step: 0.1 }, // 最多在外面飛幾秒

  // ---- 波次 ----
  bricks_first: { value: 9, min: 3, max: 30, step: 1 }, // 第 1 波大約幾塊
  bricks_per_wave: { value: 1, min: 0, max: 5, step: 0.5 },
  bricks_cap: { value: 22, min: 5, max: 35, step: 1 },
  hp_per_wave: { value: 0.3, min: 0, max: 1, step: 0.01 }, // 每波增加的血量比例
  hp_late: { value: 0.0008, min: 0, max: 0.01, step: 0.0001 }, // 後期加速變硬(乘波數三次方)
  advance_per_wave: { value: 0.2, min: 0, max: 5, step: 0.1 }, // 每波前進加快多少
  advance_cap: { value: 18, min: 5, max: 80, step: 1 },
  wave_rest: { value: 1.2, min: 0.2, max: 5, step: 0.1 }, // 清完後休息幾秒
  rest_every: { value: 30, min: 0, max: 100, step: 5 },   // 這一場連續打了幾波就停下來提醒休息;0 = 不提醒

  // ---- 魔王:5 的倍數是小魔王,10 的倍數是大魔王 ----
  hp_mini: { value: 130, min: 10, max: 500, step: 5 },
  hp_big: { value: 320, min: 10, max: 900, step: 10 },
  boss_every_mini: { value: 3.3, min: 0.5, max: 8, step: 0.1 }, // 幾秒攻擊一次
  boss_every_big: { value: 2.3, min: 0.5, max: 8, step: 0.1 },
  boss_windup: { value: 0.7, min: 0.2, max: 2, step: 0.1 },
  boss_rage: { value: 0.7, min: 0.2, max: 1, step: 0.05 }, // 血量剩一半後,攻擊間隔乘上這個

  // ---- 磚塊 ----
  endless_from: { value: 25, min: 5, max: 100, step: 1 },         // 這一波之後,磚塊每波再多硬一個比例
  // 原本 0.1(每波 +10%,越滾越大):第 56 波大魔王要 8.5 萬血,全點攻擊也打不動,後期只剩亂打。
  // 改成 0:第 25 波以後照原本的曲線平穩變硬,第 56 波大魔王約 1.07 萬血。想再難一點就調回 0.02 到 0.04
  hp_endless: { value: 0, min: 0, max: 0.5, step: 0.01 },
  advance_speed: { value: 14, min: 0, max: 80, step: 1 },         // 前進速度
  small_curve: { value: 0.75, min: 0.3, max: 1, step: 0.05 },      // 小怪變硬的程度,越小越慢;魔王不受影響
  hp_shield: { value: 6, min: 1, max: 30, step: 1 },
  hp_splitter: { value: 6, min: 1, max: 30, step: 1 },
  hp_medic: { value: 5, min: 1, max: 30, step: 1 },
  hp_ghost: { value: 5, min: 1, max: 30, step: 1 },
  split_share: { value: 0.35, min: 0.1, max: 1, step: 0.05 },     // 分裂磚碎掉後,每塊小磚的血量比例
  medic_every: { value: 3, min: 0.5, max: 10, step: 0.1 },         // 修理磚幾秒修一次
  medic_heal: { value: 0.15, min: 0, max: 1, step: 0.05 },         // 每次補回最大血量的比例
  medic_range: { value: 170, min: 50, max: 400, step: 10 },
  ghost_solid: { value: 2.2, min: 0.5, max: 6, step: 0.1 },        // 幽靈磚實體幾秒
  ghost_clear: { value: 1.4, min: 0.3, max: 6, step: 0.1 },        // 透明幾秒(子彈會穿過去)
  boss_curve: { value: 0.7, min: 0.5, max: 1, step: 0.05 },       // 魔王變硬的程度;越小越不會變成只是血厚
  plate_share: { value: 0.3, min: 0, max: 1, step: 0.05 },         // 每片護甲的血量是本體的幾成
  armor_ratio: { value: 0.25, min: 0, max: 1, step: 0.05 },        // 護甲還在時,本體只吃幾成傷害
  // 魔王的弱點:兩片護甲都碎了才出現,在魔王下緣左右慢慢滑動;打中弱點傷害加倍。給後期一個要瞄準的地方
  weak_mult: { value: 3, min: 1, max: 10, step: 0.5 },             // 打中弱點的傷害倍數
  weak_radius: { value: 26, min: 10, max: 60, step: 1 },           // 弱點大小
  weak_speed: { value: 1.1, min: 0, max: 4, step: 0.1 },           // 滑動速度,0 = 不動
  hp_normal: { value: 3, min: 1, max: 30, step: 1 },
  hp_rammer: { value: 5, min: 1, max: 30, step: 1 },
  hp_turret: { value: 5, min: 1, max: 30, step: 1 },
  hp_ice: { value: 4, min: 1, max: 30, step: 1 },
  hp_spread: { value: 6, min: 1, max: 30, step: 1 },
  hp_bomber: { value: 6, min: 1, max: 30, step: 1 },
  max_attackers: { value: 2, min: 1, max: 10, step: 1 },          // 同時攻擊的上限
  wave_wait: { value: 24, min: 5, max: 90, step: 1 },             // 沒清完時,下一波最早幾秒後來

  attack_gap: { value: 1, min: 0, max: 5, step: 0.1 },            // 任何兩隻小怪出手至少隔幾秒,後期也一樣
  special_cap: { value: 5, min: 1, max: 15, step: 1 },            // 一波最多幾隻特殊小怪
  small_bombs: { value: 1, min: 0, max: 10, step: 1 },            // 小怪的炸彈同時最多幾顆;魔王另計
  aim_error: { value: 14, min: 0, max: 60, step: 1 },             // 小怪瞄歪的角度上限
  ram_range: { value: 270, min: 80, max: 600, step: 10 },         // 多近會發動衝撞
  ram_windup: { value: 0.8, min: 0.2, max: 2, step: 0.1 },        // 閃紅光秒數
  ram_speed: { value: 470, min: 200, max: 900, step: 10 },
  ram_time: { value: 0.75, min: 0.2, max: 2, step: 0.05 },
  ram_stun: { value: 1.5, min: 0.2, max: 4, step: 0.1 },
  ram_cooldown: { value: 2.5, min: 0.5, max: 8, step: 0.1 },

  shoot_every: { value: 4.5, min: 0.8, max: 8, step: 0.1 },
  shoot_windup: { value: 0.5, min: 0.1, max: 2, step: 0.1 },
  shoot_memory: { value: 1, min: 0, max: 2, step: 0.1 },        // 瞄準幾秒前的位置,越大越笨
  bullet_speed: { value: 210, min: 80, max: 600, step: 10 },

  // ---- 敵人的特殊武器 ----
  bullet_blink: { value: 3, min: 0, max: 3, step: 0.5 }, // 敵彈每秒閃幾次;超過 3 次可能引發不適
  slow_factor: { value: 0.5, min: 0.2, max: 1, step: 0.05 },      // 中冰彈後剩下的移速比例
  slow_time: { value: 2, min: 0.5, max: 6, step: 0.1 },
  spread_angle: { value: 24, min: 5, max: 60, step: 1 },          // 三向彈的夾角
  bomb_time: { value: 1.4, min: 0.5, max: 4, step: 0.1 },         // 紅圈出現到爆炸的秒數
  bomb_radius: { value: 95, min: 30, max: 250, step: 5 },

  // ---- 能量強化(只在這一場有效)----
  energy_first: { value: 10, min: 1, max: 60, step: 1 },          // 第一次強化需要的能量
  energy_more: { value: 6, min: 0, max: 40, step: 1 },            // 之後每次多要多少
  boost_attack: { value: 0.3, min: 0, max: 2, step: 0.05 },
  boost_speed: { value: 0.2, min: 0, max: 1, step: 0.05 },       // 移速和裝填一起加快
  boost_size: { value: 0.3, min: 0, max: 2, step: 0.05 },
  boost_bounces: { value: 2, min: 0, max: 10, step: 1 },          // 選「大小」時附送的反彈次數

  boost_cap: { value: 5, min: 1, max: 20, step: 1 }, // 速度和大小最多幾級
  boost_head_start: { value: 2, min: 0, max: 10, step: 1 }, // 從據點出發時,每過一隻魔王送幾次強化

  // ---- 絕招 ----
  clone_every: { value: 1.1, min: 0.3, max: 5, step: 0.1 },       // 分身幾秒射一輪
  clone_shots: { value: 4, min: 1, max: 12, step: 1 },
  stun_boss: { value: 0.5, min: 0, max: 1, step: 0.05 },          // 定身術對魔王的時間比例
  bolt_damage: { value: 7, min: 1, max: 50, step: 1 },            // 會跟著磚塊變硬的比例一起提高
  cost_growth: { value: 1.4, min: 1, max: 3, step: 0.05 },        // 4 級以後每級貴多少

  // ---- 打倒魔王後的狂熱時間與慶功波 ----
  movie_zoom: { value: 1.35, min: 1, max: 2, step: 0.05 },         // 動畫鏡頭放大倍數
  fever_mini: { value: 6, min: 0, max: 30, step: 0.5 },            // 小魔王倒下後狂熱幾秒
  fever_big: { value: 10, min: 0, max: 30, step: 0.5 },
  fever_rate: { value: 4, min: 1, max: 10, step: 0.5 },            // 狂熱時裝填快幾倍
  fever_shots: { value: 4, min: 0, max: 20, step: 1 },             // 狂熱時每輪多幾發
  fever_pierce: { value: 2, min: 0, max: 10, step: 1 },
  fiesta_hp: { value: 0.35, min: 0.05, max: 1, step: 0.05 },       // 魔王後下一波(慶功波)的磚塊血量比例
  fiesta_bricks: { value: 28, min: 7, max: 35, step: 1 },

  // ---- 建設卡的效果 ----
  iron_damage: { value: 2.5, min: 1, max: 10, step: 0.5 },          // 鐵球傷害倍數
  iron_size: { value: 1.7, min: 1, max: 4, step: 0.1 },
  frost_time: { value: 1.2, min: 0.2, max: 6, step: 0.1 },
  mine_damage: { value: 5, min: 1, max: 50, step: 1 },            // 會跟著磚塊變硬的比例一起提高
  mine_radius: { value: 120, min: 40, max: 300, step: 5 },
  card_chance: { value: 0.006, min: 0, max: 1, step: 0.002 },     // 小磚塊掉卡機率;魔王必掉一張
  card_pity_waves: { value: 3, min: 1, max: 20, step: 1 },        // 清完幾波還沒拿到新卡,回家時送一張

  // ---- 補血與掉落 ----
  heart_chance: { value: 0.035, min: 0, max: 1, step: 0.005 },
  heart_mini: { value: 2, min: 0, max: 10, step: 1 },
  heart_big: { value: 3, min: 0, max: 10, step: 1 },
  heart_full_coins: { value: 3, min: 0, max: 20, step: 1 }, // 滿血時愛心換成的金幣
  repair_amount: { value: 2, min: 1, max: 10, step: 1 }, // 能量強化選「修理」補幾格
  coin_shield: { value: 2, min: 0, max: 10, step: 1 },
  coin_splitter: { value: 2, min: 0, max: 10, step: 1 },
  coin_medic: { value: 3, min: 0, max: 10, step: 1 },
  coin_ghost: { value: 3, min: 0, max: 10, step: 1 },
  coin_plate: { value: 4, min: 0, max: 20, step: 1 },
  coin_mini: { value: 12, min: 0, max: 100, step: 1 },
  coin_big: { value: 25, min: 0, max: 100, step: 1 },
  wave_coins: { value: 3, min: 0, max: 50, step: 1 }, // 每清一波的獎勵
  coin_normal: { value: 1, min: 0, max: 10, step: 1 },
  coin_rammer: { value: 2, min: 0, max: 10, step: 1 },
  coin_turret: { value: 2, min: 0, max: 10, step: 1 },
  coin_ice: { value: 2, min: 0, max: 10, step: 1 },
  coin_spread: { value: 3, min: 0, max: 10, step: 1 },
  coin_bomber: { value: 3, min: 0, max: 10, step: 1 },
  crate_chance: { value: 0.015, min: 0, max: 1, step: 0.005 },
  crate_duplicate: { value: 25, min: 0, max: 200, step: 5 },      // 重複裝備換成的金幣
};

// 建造、升 2 級、升 3 級的價格;之後每級乘上 cost_growth
window.GEAR_COST = [40, 70, 120];
window.BASE_COST = [50, 100, 180];

// 家裡的建設位置:一開始 3 格,之後每格的價格
window.SLOTS_FREE = 3;
window.SLOT_COST = [60, 100, 160, 240, 340];
window.CARDS_FREE = ['ammo', 'medic', 'wall']; // 一開始就有的卡

// 建設卡:收集到才能蓋,放在位置上才有效。fx 依序是每一級的效果,有幾個就能升幾級
window.BASE = [
  { id: 'ammo', name: '彈藥庫', tip: '彈匣放得下更多子彈', fx: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  { id: 'medic', name: '醫護站', tip: '撐過幾波就補 1 格生命', fx: [4, 3, 2, 1] },
  { id: 'wall', name: '圍牆', tip: '每場先替你擋下突破防線的磚塊', fx: [2, 4, 7, 10, 13, 16, 20, 24, 28, 32] },
  { id: 'tower', name: '守衛塔', tip: '自動射擊最靠近防線的敵人', fx: [1.6, 1.1, 0.7, 0.6, 0.52, 0.45, 0.39, 0.34, 0.3, 0.26] },
  { id: 'reactor', name: '能量塔', tip: '能量條集得更快', fx: [0.2, 0.4, 0.7, 0.85, 1, 1.15, 1.3, 1.45, 1.6, 1.8] },
  { id: 'vault', name: '金庫', tip: '帶回家的金幣變多', fx: [0.2, 0.4, 0.7, 0.85, 1, 1.15, 1.3, 1.45, 1.6, 1.8] },
  { id: 'shield', name: '盾牌', tip: '替戰車擋一次傷害,之後自動充能', fx: [32, 24, 16, 14, 13, 12, 11, 10, 9, 8] },
  { id: 'iron', name: '鐵球', tip: '彈匣裡幾發換成又大又重的鐵球', fx: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  { id: 'frost', name: '冰霜塔', tip: '命中時可能凍住磚塊,對魔王無效', fx: [0.06, 0.1, 0.15, 0.17, 0.19, 0.21, 0.23, 0.25, 0.27, 0.3] },
  { id: 'recall', name: '裝填塔', tip: '裝填更快,滿場都是子彈', fx: [0.12, 0.22, 0.35, 0.42, 0.5, 0.58, 0.66, 0.74, 0.82, 0.9] },
  { id: 'mine', name: '地雷場', tip: '每波在防線前補滿地雷', fx: [1, 2, 3, 4, 5, 6, 7, 8] },
  { id: 'clover', name: '幸運草', tip: '愛心、裝備箱和卡片更常掉', fx: [0.4, 0.8, 1.5, 1.8, 2.1, 2.4, 2.7, 3, 3.3, 3.6] },
];
window.TOWER_DAMAGE = { value: 1, min: 0.5, max: 20, step: 0.5 }; // 會跟著磚塊變硬的比例一起提高

// 戰車裝備,每欄裝一件(絕招可以帶兩件)。fx 是 1 到 3 級的效果,4 級起每級再加 more
window.GEAR_MAX = 10;
window.SKILLS_MAX = 2;
window.GEAR = [
  { id: 'scatter', slot: 'barrel', name: '散射砲管', tip: '一次扇形射出,適合清一整排',
    fx: [{ shots: 2, fan: 26 }, { shots: 4, fan: 32 }, { shots: 7, fan: 38 }], more: { shots: 1, fan: 1 } },
  { id: 'rapid', slot: 'barrel', name: '連發砲管', tip: '集中射向同一點,適合打魔王',
    fx: [{ shots: 2 }, { shots: 4 }, { shots: 6 }], more: { shots: 1 } },
  { id: 'pierce', slot: 'core', name: '穿透彈芯', tip: '先打穿磚塊,之後才反彈',
    fx: [{ pierce: 2 }, { pierce: 4 }, { pierce: 6 }], more: { pierce: 1 } },
  { id: 'blast', slot: 'core', name: '爆炸彈芯', tip: '命中時波及旁邊的磚塊',
    fx: [{ blast: 0.4 }, { blast: 0.7 }, { blast: 1 }], more: { blast: 0.15 } },
  { id: 'spring', slot: 'core', name: '彈力彈芯', tip: '子彈更快、彈更多次,命中也更痛',
    fx: [{ bounces: 6, zip: 0.3, power: 0.25 }, { bounces: 10, zip: 0.45, power: 0.45 }, { bounces: 14, zip: 0.6, power: 0.7 }], more: { bounces: 2, zip: 0.03, power: 0.12 } },
  { id: 'armor', slot: 'body', name: '重裝甲', tip: '撐得更久,敢靠近打',
    fx: [{ hp: 2 }, { hp: 3 }, { hp: 5 }], more: { hp: 1 } },
  { id: 'engine', slot: 'body', name: '渦輪引擎', tip: '跑得快,撿東西更輕鬆',
    fx: [{ speed: 0.2, magnet: 0.6 }, { speed: 0.35, magnet: 1.2 }, { speed: 0.5, magnet: 2 }], more: { speed: 0.05, magnet: 0.2 } },
  { id: 'clone', slot: 'skill', name: '分身術', tip: '叫出分身,在兩旁自動射擊',
    fx: [{ clones: 1, time: 7, cd: 28 }, { clones: 1, time: 9, cd: 26 }, { clones: 2, time: 9, cd: 24 }], more: { time: 0.5, cd: -1 } },
  { id: 'stun', slot: 'skill', name: '定身術', tip: '貼上符咒,全場敵人和子彈都不能動;魔王只定一半時間',
    fx: [{ time: 2.5, cd: 28 }, { time: 3.2, cd: 26 }, { time: 4, cd: 24 }], more: { time: 0.2, cd: -1 } },
  { id: 'bolt', slot: 'skill', name: '雷電術', tip: '雷劈最靠近防線的敵人',
    fx: [{ bolts: 4, cd: 24 }, { bolts: 6, cd: 22 }, { bolts: 8, cd: 20 }], more: { bolts: 1, cd: -1 } },
];

// 圖案陣形:X 是磚塊,第 4 波起會出現
window.PICTURES = {
  愛心: ['.XX.XX.', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'],
  笑臉: ['.X...X.', '.X...X.', 'X.....X', '.XXXXX.'],
  皇冠: ['X..X..X', 'XX.X.XX', 'XXXXXXX'],
  外星人: ['.X...X.', 'XXXXXXX', 'X.XXX.X', '.X...X.'],
  骷髏: ['.XXXXX.', 'X..X..X', 'XXXXXXX', '.X.X.X.'],
  大叉: ['XX...XX', '.XX.XX.', '..XXX..', '.XX.XX.', 'XX...XX'],
  雙環: ['XXX.XXX', 'X.X.X.X', 'XXX.XXX'],
};

// 特殊磚塊第幾波開始出現;第一次出現的那波一定會看到牠
window.UNLOCK = { rammer: 2, turret: 3, ice: 4, spread: 6, bomber: 7, shield: 11, splitter: 21, medic: 31, ghost: 41 };

// 魔王的名字:第 1 到 60 波,之後每 60 波再來一輪「第 2 代」
window.BOSS_NAMES = { 5: '磚塊隊長', 10: '磚塊將軍', 15: '盾兵隊長', 20: '鐵壁將軍', 25: '碎石隊長', 30: '雙生將軍',
  35: '軍醫隊長', 40: '磚塊大帝', 45: '幽靈隊長', 50: '影武者', 55: '近衛隊長', 60: '磚塊國王' };

// 故事:磚塊國的反擊,全部用沒有文字的動畫演出(game.js 的 MOVIES)。
// at 0 是序章;其餘在第一次打倒那一波的大魔王後播放。tech 是這一章研究出來的兵器,hint 只在牠第一次上場時顯示
window.STORY = [
  { at: 0 }, { at: 10, tech: 'shield', techName: '盾牌磚', hint: '下面有鐵板,從下面打不動,讓子彈反彈從上面打' },
  { at: 20, tech: 'splitter', techName: '分裂磚', hint: '打碎後會分成兩塊小磚' },
  { at: 30, tech: 'medic', techName: '修理磚', hint: '會幫旁邊的磚塊補血,先打它' },
  { at: 40, tech: 'ghost', techName: '幽靈磚', hint: '透明時子彈會穿過去,等它變實體再打' },
  { at: 50 }, { at: 60 },
];

