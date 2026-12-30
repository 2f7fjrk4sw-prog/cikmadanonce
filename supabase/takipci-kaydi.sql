-- =====================================================================
-- Çıkmadan Önce: Steam takipçi sayısını her gün kendiliğinden kaydeder
-- Önce guvenli-kurulum.sql çalışmış olmalı. Bu dosyanın tamamını
-- Supabase > SQL Editor içine yapıştırıp bir kez çalıştırın.
-- Tekrar çalıştırmak güvenlidir; toplanan sayılar silinmez.
-- Çalışmasa da site bozulmaz: takipçi sayısı o zaman yalnızca siteyi açtığınız günler kaydedilir.
-- =====================================================================
create extension if not exists http with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

begin;

-- 1) Tablolar. Dışarıya kapalıdır; site yalnızca aşağıdaki follow_game işlevini kullanır.
create table if not exists public.followed_games (
  app_id integer primary key check (app_id > 0),
  added_by uuid references auth.users (id) on delete set null,
  last_seen timestamptz not null default now(),
  last_try timestamptz
);
create table if not exists public.follower_days (
  app_id integer not null references public.followed_games (app_id) on delete cascade,
  day date not null,
  followers integer not null check (followers >= 0),
  primary key (app_id, day)
);
create index if not exists followed_games_added_by_idx on public.followed_games (added_by);
alter table public.followed_games enable row level security;
alter table public.follower_days enable row level security;
revoke all on public.followed_games, public.follower_days from anon, authenticated;

-- 2) Bir oyunun sayısını Steam'den okuyup bugünün satırına yazar. Alınamazsa null döner, hata vermez.
create or replace function public.save_followers(p_app_id integer) returns integer
language plpgsql set search_path = '' as $$
declare n integer;
begin
  update public.followed_games set last_try = now() where app_id = p_app_id;
  begin
    perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '8');
    select substring(r.content from '<memberCount>([0-9]{1,9})')::integer into n
    from extensions.http_get('https://steamcommunity.com/games/' || p_app_id || '/memberslistxml/?xml=1') r
    where r.status = 200;
  exception when others then
    n := null;
  end;
  if n is not null then
    insert into public.follower_days (app_id, day, followers)
    values (p_app_id, (now() at time zone 'Europe/Istanbul')::date, n)
    on conflict (app_id, day) do nothing;
  end if;
  return n;
end $$;

-- 3) Bugün kaydı olmayan oyunları sırayla dener. 90 gündür kimsenin açmadığı oyun atlanır.
create or replace function public.save_all_followers() returns void
language plpgsql set search_path = '' as $$
declare g record;
begin
  for g in
    select f.app_id from public.followed_games f
    where f.last_seen > now() - interval '90 days'
      and (f.last_try is null or f.last_try < now() - interval '25 minutes')
      and not exists (select 1 from public.follower_days d
                      where d.app_id = f.app_id and d.day = (now() at time zone 'Europe/Istanbul')::date)
    order by f.last_try nulls first
    limit 10
  loop
    perform public.save_followers(g.app_id);
    perform pg_sleep(0.3);
  end loop;
end $$;

-- 4) Sitenin çağırdığı tek işlev: oyunu günlük kayda alır, biriken sayıları verir.
create or replace function public.follow_game(p_app_id integer)
returns table (day date, followers integer)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  update public.followed_games f set last_seen = now() where f.app_id = p_app_id;
  if not found then
    -- Bir hesap en çok 10 yeni oyun ekleyebilir; kimse listeyi doldurup Steam'e istek yağdıramaz.
    if (select count(*) from public.followed_games f where f.added_by = auth.uid()) >= 10 then
      raise exception 'TOO_MANY_GAMES';
    end if;
    insert into public.followed_games (app_id, added_by) values (p_app_id, auth.uid())
    on conflict (app_id) do nothing;
  end if;
  return query
    select d.day, d.followers from public.follower_days d
    where d.app_id = p_app_id order by d.day desc limit 1000;
end $$;

revoke execute on function public.save_followers(integer) from public, anon, authenticated;
revoke execute on function public.save_all_followers() from public, anon, authenticated;
revoke execute on function public.follow_game(integer) from public, anon;
grant execute on function public.follow_game(integer) to authenticated;

commit;

-- 5) Yarım saatte bir çalışır; o gün kaydı olan oyuna yeniden istek gitmez.
select cron.schedule('takipci-kaydi', '*/30 * * * *', 'select public.save_all_followers()');

-- 6) Deneme: Steam'e şimdi ulaşılabiliyor mu?
create or replace function pg_temp.steam_denemesi() returns text language plpgsql as $$
begin
  if exists (select 1 from extensions.http_get('https://steamcommunity.com/games/1774880/memberslistxml/?xml=1') r
             where r.status = 200 and r.content like '%<memberCount>%') then
    return 'Kurulum tamam, Steam''den sayı alındı.';
  end if;
  return 'Kurulum tamam ama Steam şu an sayı vermedi. Yarım saatte bir yeniden denenecek.';
exception when others then
  return 'Kurulum tamam ama Steam''e ulaşılamadı: ' || sqlerrm;
end $$;
select pg_temp.steam_denemesi() as "Sonuç";
