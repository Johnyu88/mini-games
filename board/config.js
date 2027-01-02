// 留言版設定。後台是 Supabase，key 是可以公開的 publishable key，只能呼叫留言的兩個函式。
// 空的時候留言版是關的：遊戲裡看不到留言按鈕。
window.BOARD = {
  endpoint: 'https://ywsfyowxqovajktvmolt.supabase.co/rest/v1/rpc/',
  key: 'sb_publishable_9iJeE1hiPLu41g2HfVWDVA_7pRQLgGb',
  max: 200,
  games: [
    ['slow-tree', '慢慢爬樹'], ['giant-climb', '慢慢爬巨人'], ['fps-ruins', '廢墟工業區'], ['duo-mao-mao', '躲貓貓'],
    ['dongzhi', '冬至・點燈'], ['cloud-shadow', '雲影'], ['brick-tank', '磚塊戰車'], ['bobo-chop', '切不到啵啵'], ['brick-breaker', '慢慢打磚塊'],
  ],
};
