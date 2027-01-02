// 留言版設定。endpoint 是 Google Apps Script 的網頁應用程式網址（做法在 README.md）。
// 空的時候留言版是關的：遊戲裡看不到留言按鈕。
window.BOARD = {
  endpoint: '',
  max: 200,
  games: [
    ['slow-tree', '慢慢爬樹'], ['giant-climb', '慢慢爬巨人'], ['fps-ruins', '廢墟工業區'], ['duo-mao-mao', '躲貓貓'],
    ['dongzhi', '冬至・點燈'], ['cloud-shadow', '雲影'], ['brick-tank', '磚塊戰車'],
  ],
};
