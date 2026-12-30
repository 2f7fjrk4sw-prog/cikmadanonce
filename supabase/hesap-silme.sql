-- =====================================================================
-- Çıkmadan Önce: kullanıcı kendi hesabını silebilsin
-- Önce guvenli-kurulum.sql çalışmış olmalı. Bu dosyanın tamamını
-- Supabase > SQL Editor içine yapıştırıp bir kez çalıştırın.
-- Çalıştırmak hiçbir hesabı silmez; yalnızca sitedeki "Hesabımı sil" düğmesini çalışır hale getirir.
-- =====================================================================
begin;

-- Yalnızca çağıran kişinin kendi hesabını siler.
-- Başka üyesi olmayan ekipler silinir. Diğer ekipler kalır, kişinin adı ekip listesinden çıkar;
-- kurucusu oysa ekip en eski üyeye geçer.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  t record;
  heir uuid;
begin
  if me is null then raise exception 'AUTH_REQUIRED'; end if;
  for t in
    select x.id from public.teams x
    where x.created_by = me
       or exists (select 1 from public.team_members m where m.team_id = x.id and m.user_id = me)
    order by x.id for update
  loop
    select m.user_id into heir from public.team_members m
    where m.team_id = t.id and m.user_id <> me order by m.joined_at, m.user_id limit 1;
    if heir is null then
      delete from public.teams where id = t.id;
    else
      update public.teams x set
        created_by = case when x.created_by = me then heir else x.created_by end,
        state = case when jsonb_typeof(x.state -> 'teamMembers') = 'array' then
          jsonb_set(x.state, '{teamMembers}', (
            select coalesce(jsonb_agg(e.item order by e.pos), '[]'::jsonb)
            from jsonb_array_elements(x.state -> 'teamMembers') with ordinality e(item, pos)
            where e.item ->> 'id' is distinct from me::text))
          else x.state end
      where x.id = t.id;
    end if;
  end loop;
  -- Üyelikler ve açık oturumlar da bununla birlikte silinir.
  delete from auth.users where id = me;
end $$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

commit;

select 'Kurulum tamam. Hiçbir hesap silinmedi.' as "Sonuç";
