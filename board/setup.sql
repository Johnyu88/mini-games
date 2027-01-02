-- 小遊戲留言版的資料庫（Supabase）。表放在 private，網站碰不到；網站只能呼叫最下面兩個函式。
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.board_comments (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  game text not null check (game in ('slow-tree', 'giant-climb', 'fps-ruins', 'duo-mao-mao', 'dongzhi', 'cloud-shadow', 'brick-tank', 'bobo-chop', 'brick-breaker')),
  name text not null default '',
  body text not null,
  status text not null default '顯示' check (status in ('顯示', '藏')),
  reply text not null default '',
  reviewed_at timestamptz,          -- AI 整理看過的時間
  sender text                       -- 裝置和網路位址的雜湊，只用來擋洗版，一天後清掉
);
create index on private.board_comments (game, id desc);
create index on private.board_comments (created_at);
alter table private.board_comments enable row level security;

create table private.board_words (word text primary key, kind text not null check (kind in ('bad', 'fine')));
alter table private.board_words enable row level security;
insert into private.board_words (word, kind) values
  ('幹', 'bad'), ('操你', 'bad'), ('操妳', 'bad'), ('操他', 'bad'), ('操她', 'bad'), ('我操', 'bad'), ('肏', 'bad'), ('機掰', 'bad'), ('雞掰', 'bad'), ('機歪', 'bad'), ('雞歪', 'bad'), ('雞巴', 'bad'), ('雞八', 'bad'), ('懶叫', 'bad'), ('靠北', 'bad'), ('靠杯', 'bad'), ('靠腰', 'bad'), ('靠邀', 'bad'), ('他媽', 'bad'), ('你媽的', 'bad'), ('妳媽的', 'bad'), ('媽的', 'bad'), ('你娘', 'bad'), ('妳娘', 'bad'), ('草泥馬', 'bad'), ('王八蛋', 'bad'), ('婊子', 'bad'), ('賤人', 'bad'), ('賤貨', 'bad'), ('破麻', 'bad'), ('啥小', 'bad'), ('殺小', 'bad'), ('狗娘養', 'bad'), ('屌你', 'bad'), ('傻逼', 'bad'), ('傻屄', 'bad'), ('屄', 'bad'), ('ㄍㄋㄋ', 'bad'), ('ㄐㄅ', 'bad'), ('fuck', 'bad'), ('motherfuck', 'bad'), ('shit', 'bad'), ('bullshit', 'bad'), ('bitch', 'bad'), ('asshole', 'bad'), ('cunt', 'bad'), ('dick', 'bad'), ('pussy', 'bad'),
  ('樹幹', 'fine'), ('枝幹', 'fine'), ('主幹', 'fine'), ('骨幹', 'fine'), ('軀幹', 'fine'), ('幹嘛', 'fine'), ('幹麻', 'fine'), ('幹麼', 'fine'), ('幹么', 'fine'), ('幹什麼', 'fine'), ('幹啥', 'fine'), ('能幹', 'fine'), ('才幹', 'fine'), ('幹部', 'fine'), ('幹活', 'fine'), ('幹勁', 'fine'), ('幹練', 'fine'), ('幹線', 'fine'), ('幹掉', 'fine'), ('幹得', 'fine'), ('苦幹', 'fine'), ('媽媽的', 'fine'), ('他媽媽', 'fine'), ('操作', 'fine'), ('操控', 'fine'), ('操場', 'fine'), ('操縱', 'fine'), ('操心', 'fine');

-- 髒話：先拿掉正常的詞（樹幹、操作），再忽略空白和標點去比對，所以「機 掰」「f.u.c.k」也抓得到
create function private.board_dirty(t text) returns boolean language plpgsql stable set search_path = '' as $$
declare w record; joined text;
begin
  t := lower(normalize(t, NFKC));
  for w in select word from private.board_words where kind = 'fine' order by length(word) desc loop t := replace(t, w.word, '〇'); end loop;
  joined := regexp_replace(t, '[^[:alnum:]〇]', '', 'g');
  for w in select word from private.board_words where kind = 'bad' loop
    if w.word ~ '^[a-z]+$' then
      if t ~ ('(^|[^a-z])' || regexp_replace(w.word, '(.)', '\1+[^[:alnum:]]*', 'g') || '(s|y|ty|er|ers|ed|in|ing)?($|[^a-z])') then return true; end if;
    elsif position(w.word in joined) > 0 then return true;
    end if;
  end loop;
  return false;
end $$;

create function private.board_clean(t text) returns text language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(regexp_replace(normalize(coalesce(t, ''), NFC), '[\u0001-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]', '', 'g'), '\n{3,}', E'\n\n', 'g'), E' \n\u3000')
$$;

create function public.board_list(p_game text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('ok', true, 'items', coalesce(jsonb_agg(jsonb_build_object('name', name, 'text', body, 'time', floor(extract(epoch from created_at) * 1000), 'reply', reply) order by id desc), '[]'::jsonb))
  from (select * from private.board_comments where game = p_game and status = '顯示' order by id desc limit 60) c
$$;

create function public.board_post(p_game text, p_name text, p_text text, p_client text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  body_ text := private.board_clean(left(p_text, 2000)); name_ text := left(replace(private.board_clean(left(p_name, 200)), E'\n', ' '), 12);
  h json := nullif(current_setting('request.headers', true), '')::json;
  net text := md5('board' || coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), ''));
  who text := md5(coalesce(p_client, '')) || net; hide boolean; c private.board_comments;
begin
  if p_game is null or p_game not in ('slow-tree', 'giant-climb', 'fps-ruins', 'duo-mao-mao', 'dongzhi', 'cloud-shadow', 'brick-tank', 'bobo-chop', 'brick-breaker') then return '{"ok":false,"error":"沒有這個遊戲"}'; end if;
  if coalesce(p_client, '') !~ '^[0-9a-f]{24}$' then return '{"ok":false,"error":"看不懂這則留言"}'; end if;
  if body_ = '' then return '{"ok":false,"error":"先寫點什麼吧。"}'; end if;
  if length(body_) > 200 then return '{"ok":false,"error":"太長了，最多 200 個字。"}'; end if;
  if normalize(body_ || ' ' || name_, NFKC) ~* 'https?:|www\.|[a-z0-9-]+\.(com|net|org|tw|cc|io|me|ly|gg|xyz|top|shop|link|site|app)\M|\S+@\S+\.\S+|(\d[[:space:]-]?){8,}' then return '{"ok":false,"error":"不能貼網址、信箱或電話。"}'; end if;
  if name_ ~ '慢慢蟲團隊|管理員|官方' then return '{"ok":false,"error":"這個名字有人用了，換一個吧。"}'; end if;

  perform pg_advisory_xact_lock(7203); -- 一次處理一則，限制才算得準
  if exists (select 1 from private.board_comments where sender = who and created_at > now() - interval '20 seconds') then return '{"ok":false,"error":"慢慢來，20 秒後再留下一則。"}'; end if;
  if (select count(*) from private.board_comments where right(sender, 32) = net and created_at > now() - interval '10 minutes') >= 10
    or (select count(*) from private.board_comments where created_at > now() - interval '1 minute') >= 30 then return '{"ok":false,"error":"太多人在留言，等一下再送。"}'; end if;
  if exists (select 1 from private.board_comments where game = p_game and body = body_ and created_at > now() - interval '1 day') then return '{"ok":false,"error":"這句剛剛有人說過了。"}'; end if;

  update private.board_comments set sender = null where sender is not null and created_at < now() - interval '1 day';
  hide := private.board_dirty(body_) or private.board_dirty(name_);
  insert into private.board_comments (game, name, body, status, sender) values (p_game, name_, body_, case when hide then '藏' else '顯示' end, who) returning * into c;
  if hide then return '{"ok":true,"hidden":true}'; end if;
  return jsonb_build_object('ok', true, 'item', jsonb_build_object('name', c.name, 'text', c.body, 'time', floor(extract(epoch from c.created_at) * 1000), 'reply', ''));
end $$;

revoke all on function public.board_list(text), public.board_post(text, text, text, text) from public;
grant execute on function public.board_list(text), public.board_post(text, text, text, text) to anon;
