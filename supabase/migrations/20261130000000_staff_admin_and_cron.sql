-- Personel yönetimi: yalnızca yönetici çağırabilir
create or replace function list_staff()
returns table(id uuid, full_name text, role staff_role, active boolean, email text, created_at timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not is_admin() then raise exception 'Yalnızca yönetici'; end if;
  return query select s.id, s.full_name, s.role, s.active, u.email::text, s.created_at
    from staff s join auth.users u on u.id = s.id order by s.created_at;
end $$;

create or replace function add_staff_by_email(p_email text, p_name text, p_role staff_role)
returns uuid language plpgsql security definer set search_path = public, auth as $$
declare v uuid;
begin
  if not is_admin() then raise exception 'Yalnızca yönetici personel ekleyebilir'; end if;
  select u.id into v from auth.users u where lower(u.email) = lower(trim(p_email));
  if v is null then
    raise exception 'Bu e-postayla açılmış bir hesap yok. Önce Supabase Authentication bölümünde kullanıcıyı oluşturun.';
  end if;
  insert into staff(id, full_name, role) values (v, trim(p_name), p_role)
  on conflict (id) do update set full_name = excluded.full_name, role = excluded.role, active = true;
  return v;
end $$;

create or replace function set_staff(p_id uuid, p_role staff_role, p_active boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Yalnızca yönetici'; end if;
  if (p_role <> 'admin' or not p_active) and not exists (
      select 1 from staff where active and role = 'admin' and id <> p_id) then
    raise exception 'En az bir aktif yönetici kalmalı';
  end if;
  update staff set role = p_role, active = p_active where id = p_id;
end $$;

revoke execute on function list_staff() from anon, public;
revoke execute on function add_staff_by_email(text, text, staff_role) from anon, public;
revoke execute on function set_staff(uuid, staff_role, boolean) from anon, public;
grant execute on function list_staff() to authenticated;
grant execute on function add_staff_by_email(text, text, staff_role) to authenticated;
grant execute on function set_staff(uuid, staff_role, boolean) to authenticated;

-- Gece 00.30 (İstanbul) açık kalan girişleri kapat
create extension if not exists pg_cron;
select cron.schedule('pusula-close-open-visits', '30 21 * * *', $$select public.close_open_visits()$$);
