// 遊戲裡的「留言」按鈕：<script src="../board/link.js" data-game="slow-tree" data-into="#menu .go"></script>
// 有 data-into 就放進那些選單；沒有就浮在左上角首頁按鈕下面，遊戲自己用 CSS 決定何時藏起來。
// 它只是連結，不碰遊戲的操作。留言版還沒接上（endpoint 空的）時不會出現，網址加 ?board=demo 可以試。
(() => {
  const me = document.currentScript, base = new URL('.', me.src);
  const cfg = document.createElement('script');
  cfg.src = new URL('config.js', base);
  cfg.onload = () => {
    const demo = new URLSearchParams(location.search).get('board') === 'demo';
    if (!window.BOARD.endpoint && !demo) return;
    const url = new URL('./', base);
    if (me.dataset.game) url.searchParams.set('g', me.dataset.game);
    if (demo) url.searchParams.set('board', 'demo');
    const make = (cls) => { const a = document.createElement('a'); a.className = cls; a.href = url; a.textContent = '💬 留言'; return a; };
    const css = document.createElement('style');
    css.textContent = `
      .mg-board-float { position: fixed; left: max(10px, env(safe-area-inset-left)); top: calc(max(10px, env(safe-area-inset-top)) + 48px); z-index: 2147483000;
        min-height: 40px; padding: 0 12px; border-radius: 10px; display: flex; align-items: center; color: #fff; text-decoration: none;
        font: 700 15px/1 "PingFang TC", "Microsoft JhengHei", "Noto Sans TC", system-ui, sans-serif; letter-spacing: 0;
        background: rgba(10, 10, 20, .62); box-shadow: 0 0 0 1.5px rgba(255, 255, 255, .35); -webkit-tap-highlight-color: transparent; }
      .mg-board-in { display: grid; place-items: center; min-height: 52px; padding: 0 20px; box-sizing: border-box; border: 4px solid var(--ink); border-radius: 16px;
        background: var(--cream); color: var(--ink); font-weight: 900; text-decoration: none; }
      .row > .mg-board-in { flex: 1 1 140px; }
      .mg-board-float:focus-visible, .mg-board-in:focus-visible { outline: 3px solid #f6c445; outline-offset: 2px; }`;
    document.head.append(css);
    if (me.dataset.into) document.querySelectorAll(me.dataset.into).forEach((el) => el.append(make('mg-board-in')));
    else document.body.append(make('mg-board-float'));
  };
  document.head.append(cfg);
})();
