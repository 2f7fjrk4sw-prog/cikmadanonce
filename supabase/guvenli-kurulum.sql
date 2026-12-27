-- =====================================================================
-- Oyun Lansman Paneli: güvenli giriş ve ekip kayıtları kurulumu
-- Supabase > SQL Editor içine yapıştırıp bir kez çalıştırın.
-- Tekrar çalıştırmak güvenlidir; var olan ekipleri silmez ya da ezmez.
-- Sonuç tablosunda taşınan ekiplerin YENİ davet kodları görünür.
-- Taşınan bir ekibe koduyla İLK katılan kişi o ekibin yöneticisi olur;
-- bu yüzden kodu paylaşmadan önce ekibe kendiniz katılın.
-- =====================================================================
begin;

-- 1) Eski tabloyu dışarıya kapat.
--    Bu tablo herkese açıktı ve kullanıcı şifrelerini düz metin tutuyordu.
--    Veriler silinmez, yalnızca site üzerinden okunamaz hale gelir.
do $$
declare p record;
begin
  if to_regclass('public.team_project_state') is not null then
    for p in select policyname from pg_policies
             where schemaname = 'public' and tablename = 'team_project_state' loop
      execute format('drop policy %I on public.team_project_state', p.policyname);
    end loop;
    execute 'alter table public.team_project_state enable row level security';
    execute 'revoke all on public.team_project_state from anon, authenticated';
    if exists (select 1 from pg_publication_tables
               where pubname = 'supabase_realtime' and schemaname = 'public'
                 and tablename = 'team_project_state') then
      execute 'alter publication supabase_realtime drop table public.team_project_state';
    end if;
  end if;
end $$;

-- Kapatma işlemi ayrı tamamlanır: aşağıda bir hata çıksa bile eski tablo kapalı kalır.
commit;
begin;

-- 2) Tahmin edilemeyen davet kodu üretir (örn. 7F3A-91BC-04DE).
create or replace function public.new_invite_code() returns text
language sql volatile set search_path = '' as $$
  select upper(substr(h, 1, 4) || '-' || substr(h, 5, 4) || '-' || substr(h, 9, 4))
  from (select replace(gen_random_uuid()::text, '-', '') as h) s
$$;

-- 3) Ekipler ve üyelikler
create table if not exists public.teams (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{1,80}$'),
  team_name text not null check (length(team_name) between 1 and 120),
  game_title text not null check (length(game_title) between 1 and 160),
  target_date text not null check (target_date ~ '^\d{4}-\d{2}-\d{2}$'),
  invite_code text not null unique default public.new_invite_code(),
  state jsonb not null default '{}'::jsonb check (octet_length(state::text) < 1000000),
  version integer not null default 1,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.team_members (
  team_id text not null references public.teams (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);
create index if not exists team_members_user_idx on public.team_members (user_id);

-- Her kayıtta sürümü sunucu artırır; site eski sürümün üzerine yazamaz.
create or replace function public.bump_team_version() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.version := old.version + 1;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists teams_bump_version on public.teams;
create trigger teams_bump_version before update on public.teams
  for each row execute function public.bump_team_version();

-- 4) Erişim kuralları: herkes yalnızca üyesi olduğu ekibi görür.
create or replace function public.is_team_member(p_team_id text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.team_members m
                 where m.team_id = p_team_id and m.user_id = auth.uid())
$$;

alter table public.teams enable row level security;
alter table public.team_members enable row level security;
revoke all on public.teams, public.team_members from anon, authenticated;
grant select, delete on public.teams, public.team_members to authenticated;
-- Davet kodu, sahiplik ve sürüm sütunları siteden değiştirilemez.
grant update (team_name, game_title, target_date, state) on public.teams to authenticated;

drop policy if exists "uye ekibini gorur" on public.teams;
create policy "uye ekibini gorur" on public.teams
  for select to authenticated using (public.is_team_member(id));
drop policy if exists "uye ekibini gunceller" on public.teams;
create policy "uye ekibini gunceller" on public.teams
  for update to authenticated using (public.is_team_member(id)) with check (public.is_team_member(id));
drop policy if exists "kurucu ekibini siler" on public.teams;
create policy "kurucu ekibini siler" on public.teams
  for delete to authenticated using (created_by = auth.uid());

drop policy if exists "uye uyeleri gorur" on public.team_members;
create policy "uye uyeleri gorur" on public.team_members
  for select to authenticated using (public.is_team_member(team_id));
drop policy if exists "kisi ekipten ayrilir" on public.team_members;
create policy "kisi ekipten ayrilir" on public.team_members
  for delete to authenticated using (
    user_id = auth.uid()
    -- Yönetici ayrılamaz, ekibi silebilir; yoksa ekip yöneticisiz kalırdı.
    and not exists (select 1 from public.teams t where t.id = team_id and t.created_by = auth.uid()));

-- 5) Ekip kurma, koda katılma ve üye çıkarma
create or replace function public.create_team(
  p_id text, p_team_name text, p_game_title text, p_target_date text, p_state jsonb
) returns public.teams
language plpgsql security definer set search_path = '' as $$
declare t public.teams;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  insert into public.teams (id, team_name, game_title, target_date, state, created_by)
  values (p_id, p_team_name, p_game_title, p_target_date, coalesce(p_state, '{}'::jsonb), auth.uid())
  on conflict (id) do nothing
  returning * into t;
  if t.id is null then
    -- Aynı kişi, yanıtı alamadığı için tekrar denemiş olabilir.
    select * into t from public.teams where id = p_id and created_by = auth.uid();
    if t.id is null then raise exception 'TEAM_EXISTS'; end if;
  end if;
  insert into public.team_members (team_id, user_id) values (t.id, auth.uid())
  on conflict do nothing;
  return t;
end $$;

create or replace function public.join_team_by_code(p_code text) returns public.teams
language plpgsql security definer set search_path = '' as $$
declare t public.teams;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into t from public.teams where invite_code = upper(trim(p_code)) for update;
  if t.id is null then raise exception 'CODE_NOT_FOUND'; end if;
  -- Eski sürümden taşınan, henüz üyesi olmayan ekibin ilk üyesi yönetici olur.
  if t.created_by is null and not exists (select 1 from public.team_members where team_id = t.id) then
    update public.teams set created_by = auth.uid() where id = t.id returning * into t;
  end if;
  insert into public.team_members (team_id, user_id) values (t.id, auth.uid())
  on conflict do nothing;
  return t;
end $$;

-- Üye çıkarılınca davet kodu da değişir; çıkarılan kişi eski kodla geri giremez.
create or replace function public.remove_team_member(p_team_id text, p_user_id uuid) returns public.teams
language plpgsql security definer set search_path = '' as $$
declare t public.teams;
begin
  if not exists (select 1 from public.teams where id = p_team_id and created_by = auth.uid())
     or not public.is_team_member(p_team_id) then
    raise exception 'OWNER_ONLY';
  end if;
  if p_user_id = auth.uid() then raise exception 'OWNER_CANNOT_REMOVE_SELF'; end if;
  delete from public.team_members where team_id = p_team_id and user_id = p_user_id;
  update public.teams set invite_code = public.new_invite_code() where id = p_team_id returning * into t;
  return t;
end $$;

revoke execute on function public.new_invite_code() from public, anon, authenticated;
revoke execute on function public.bump_team_version() from public, anon, authenticated;
revoke execute on function public.is_team_member(text) from public, anon;
revoke execute on function public.create_team(text, text, text, text, jsonb) from public, anon;
revoke execute on function public.join_team_by_code(text) from public, anon;
revoke execute on function public.remove_team_member(text, uuid) from public, anon;
grant execute on function public.is_team_member(text) to authenticated;
grant execute on function public.create_team(text, text, text, text, jsonb) to authenticated;
grant execute on function public.join_team_by_code(text) to authenticated;
grant execute on function public.remove_team_member(text, uuid) to authenticated;

-- 6) Eski ekipleri taşı. Kullanıcı hesapları ve şifreler TAŞINMAZ.
--    Eski tabloya herkes yazabildiği için bozuk satırlar kurulumu durdurmaz, atlanır.
create or replace function pg_temp.safe_json(p jsonb) returns jsonb language plpgsql as $$
declare r jsonb;
begin
  r := case when jsonb_typeof(p) = 'string' then (p #>> '{}')::jsonb else p end;
  return case when jsonb_typeof(r) = 'object' then r else '{}'::jsonb end;
exception when others then return '{}'::jsonb;
end $$;

do $$
begin
  if to_regclass('public.team_project_state') is not null then
    execute $q$
      with raw as (
        select id, updated_at,
               pg_temp.safe_json(state) as s
        from public.team_project_state
        where id = 'default' or id = 'teams_directory' or id like 'team\_%'
      ),
      dir as (
        select distinct on (t ->> 'id') t ->> 'id' as id, t
        from raw, jsonb_array_elements(
          case when jsonb_typeof(raw.s -> 'teams') = 'array' then raw.s -> 'teams' else '[]'::jsonb end) t
        where raw.id = 'teams_directory' and coalesce(t ->> 'id', '') <> ''
      ),
      ids as (
        select id from dir
        union select substr(id, 6) from raw where id like 'team\_%'
        union select 'team_default' from raw where id = 'default'
      ),
      merged as (
        select ids.id, dir.t, coalesce(st.s, legacy.s, '{}'::jsonb) as s,
               coalesce(st.updated_at, legacy.updated_at, now()) as updated_at
        from ids
        left join dir on dir.id = ids.id
        left join raw st on st.id = 'team_' || ids.id
        left join raw legacy on legacy.id = 'default' and ids.id = 'team_default'
        where ids.id ~ '^[A-Za-z0-9_-]{1,80}$'
          and octet_length(coalesce(st.s, legacy.s, '{}'::jsonb)::text) < 900000
      )
      insert into public.teams (id, team_name, game_title, target_date, state, created_by, updated_at)
      select id,
        left(coalesce(nullif(s ->> 'teamName', ''), nullif(t ->> 'teamName', ''), 'Ana Ekip'), 120),
        left(coalesce(nullif(s ->> 'myGameTitle', ''), nullif(t ->> 'gameTitle', ''), 'Oyunumuz'), 160),
        case when s ->> 'targetDate' ~ '^\d{4}-\d{2}-\d{2}$' then s ->> 'targetDate'
             when t ->> 'targetDate' ~ '^\d{4}-\d{2}-\d{2}$' then t ->> 'targetDate'
             else to_char(now() + interval '90 days', 'YYYY-MM-DD') end,
        jsonb_strip_nulls(jsonb_build_object(
          'competitors', case when jsonb_typeof(s -> 'competitors') = 'array' then s -> 'competitors' end,
          'checklist', case when jsonb_typeof(s -> 'checklist') = 'array' then s -> 'checklist' end,
          'teamMembers', case when jsonb_typeof(s -> 'teamMembers') = 'array' then
            (select coalesce(jsonb_agg(m - 'passcode' - 'password'), '[]'::jsonb)
             from jsonb_array_elements(s -> 'teamMembers') m where jsonb_typeof(m) = 'object') end)),
        null, updated_at
      from merged
      on conflict (id) do nothing
    $q$;
  end if;
end $$;

-- 7) Canlı güncelleme ve "kim çevrim içi" bilgisi (yalnızca ekip üyelerine)
do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'teams') then
    alter publication supabase_realtime add table public.teams;
  end if;
end $$;

drop policy if exists "uye cevrim ici listesini gorur" on realtime.messages;
create policy "uye cevrim ici listesini gorur" on realtime.messages
  for select to authenticated using (
    extension = 'presence' and realtime.topic() like 'ekip:%'
    and public.is_team_member(substr(realtime.topic(), 6)));
drop policy if exists "uye cevrim ici gorunur" on realtime.messages;
create policy "uye cevrim ici gorunur" on realtime.messages
  for insert to authenticated with check (
    extension = 'presence' and realtime.topic() like 'ekip:%'
    and public.is_team_member(substr(realtime.topic(), 6)));

commit;

-- 8) Bu kodları yalnızca ilgili ekip üyeleriyle paylaşın.
select team_name as "Ekip", game_title as "Oyun", invite_code as "Yeni davet kodu"
from public.teams order by created_at, team_name;
