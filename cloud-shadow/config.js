// PROTOTYPE - NOT FOR PRODUCTION
// Question: 推動太陽來移動雲影,會不會比單純等平台更好玩?
// All tuning and level data live here. Distances are px in a 960x540 view, times are seconds.
// 影子位置 = 雲的位置 + (影子高度 - 雲的高度) * 太陽傾斜。離雲越遠的影子滑得越多。
var CONFIG = {
  move_speed: 260, accel_ground: 2600, accel_air: 1700,
  gravity: 1900, jump_v: 690, deep_jump_v: 990,   // 一般跳約 125 px 高,深影跳約 258 px 高
  fall_gravity: 1250,                              // 只在下落時使用,越小落得越慢;上升仍用 gravity
  dust: 1,                                         // 落地塵土量,0 為關閉
  jump_cut: 0.45,                                  // 提早放開跳躍鍵時保留的上升速度比例
  coyote: 0.1, buffer: 0.13, max_fall: 620,
  half_w: 12, ledge_help: 10,
  tilt_max: 0.6, tilt_speed: 0.62,                 // 太陽傾斜範圍與每秒變化
  carry_max: 210,                                  // 從移動影子起跳時最多帶走的速度
  wisp_life: 0.95, wisp_regrow: 1.8,
  dead_time: 0.6, death_y: 575, dew_radius: 30,
  volume: 0.5
};
// [left, right, top, 章節名, 提示]
var ISLANDS = [
  { l: -400, r: 240, y: 420, name: '一、雲影', hint: '← → 走動   空白鍵跳   只有影子踩得住' },
  { l: 900, r: 1120, y: 400, name: '二、風', hint: '風會推著雲走,等一等,再跳' },
  { l: 1990, r: 2210, y: 380, name: '三、太陽', hint: '按住 Q 把影子拉過來   站上去後按住 E 搭便車', sun: true },
  { l: 2960, r: 3160, y: 400, name: '四、遠近', hint: '離雲越遠的影子,滑得越多' },
  { l: 4180, r: 4400, y: 390, name: '五、薄雲', hint: '薄雲的影子一踩就開始散' },
  { l: 5200, r: 5420, y: 400, name: '六、深影', hint: '按住 E 讓兩片影子疊起來,從最深的地方起跳' },
  { l: 6010, r: 6230, y: 230, name: '七、夕照', hint: '快到家了' },
  { l: 7640, r: 8500, y: 250, name: '家', hint: '', home: true }
];
// x 中心, w 寬, y 影子高度, cy 雲的高度, amp/T/ph 風的擺動, wisp 薄雲
var CLOUDS = [
  { x: 350, w: 150, y: 420, cy: 110, amp: 18, T: 6, ph: 0 },
  { x: 560, w: 150, y: 400, cy: 80, amp: 28, T: 6, ph: 1 },
  { x: 770, w: 140, y: 380, cy: 130, amp: 32, T: 5.5, ph: 2 },

  { x: 1240, w: 130, y: 400, cy: 100, amp: 40, T: 5, ph: 0 },
  { x: 1440, w: 120, y: 370, cy: 70, amp: 90, T: 5, ph: 0.5 },
  { x: 1680, w: 120, y: 400, cy: 130, amp: 100, T: 6, ph: 3.1 },
  { x: 1880, w: 110, y: 350, cy: 90, amp: 45, T: 4.5, ph: 1 },

  { x: 2580, w: 175, y: 400, cy: 60, amp: 0, T: 6, ph: 0 },

  { x: 3385, w: 145, y: 410, cy: 50, amp: 12, T: 6, ph: 0 },
  { x: 3700, w: 145, y: 330, cy: 170, amp: 12, T: 7, ph: 2 },
  { x: 3960, w: 140, y: 420, cy: 60, amp: 12, T: 6, ph: 4 },

  { x: 4520, w: 110, y: 390, cy: 120, amp: 20, T: 5, ph: 0, wisp: true },
  { x: 4700, w: 105, y: 360, cy: 80, amp: 40, T: 5, ph: 1.5, wisp: true },
  { x: 4890, w: 105, y: 390, cy: 130, amp: 40, T: 4.6, ph: 3, wisp: true },
  { x: 5080, w: 110, y: 350, cy: 100, amp: 20, T: 5, ph: 4, wisp: true },

  { x: 5560, w: 150, y: 420, cy: 45, amp: 0, T: 6, ph: 0 },
  { x: 5750, w: 150, y: 420, cy: 200, amp: 0, T: 6, ph: 0 },

  { x: 6380, w: 145, y: 330, cy: 70, amp: 35, T: 5, ph: 0 },
  { x: 6600, w: 130, y: 380, cy: 210, amp: 15, T: 5, ph: 2, wisp: true },
  { x: 6950, w: 120, y: 420, cy: 50, amp: 12, T: 6, ph: 1 },
  { x: 7180, w: 135, y: 420, cy: 40, amp: 0, T: 6, ph: 0 },
  { x: 7370, w: 135, y: 420, cy: 200, amp: 0, T: 6, ph: 0 }
];
// 露珠,每段三顆
var DEWS = [
  [455, 300], [665, 290], [770, 265],
  [1340, 300], [1560, 270], [1780, 270],
  [2400, 290], [2580, 285], [2800, 290],
  [3300, 310], [3700, 220], [3850, 290],
  [4610, 270], [4795, 265], [4985, 260],
  [5500, 310], [5660, 200], [5900, 190],
  [6480, 250], [6780, 290], [7480, 190]
];
