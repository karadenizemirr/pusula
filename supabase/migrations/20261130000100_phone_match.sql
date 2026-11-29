-- Telefonla aramada baştaki 0 / +90 farkını yok say: son 10 haneyi karşılaştır
create or replace function check_in_out(p_code text, p_hall hall default 'odak')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_member members%rowtype;
  v_ms memberships%rowtype;
  v_open visits%rowtype;
  v_code text := trim(p_code);
  v_digits text := regexp_replace(trim(p_code), '\D', '', 'g');
  v_ticket memberships%rowtype;
begin
  if not is_staff() then raise exception 'yetkisiz'; end if;

  select ms.* into v_ticket from memberships ms join packages p on p.id = ms.package_id
   where ms.ticket_code = v_code and p.kind = 'single_entry';
  if found then
    select * into v_open from visits where membership_id = v_ticket.id and checked_out_at is null;
    if found then
      update visits set checked_out_at = now() where id = v_open.id;
      return jsonb_build_object('result','checked_out','name','Tek giriş','detail','Bilet');
    end if;
    if v_ticket.ends_on < current_date or exists (select 1 from visits where membership_id = v_ticket.id) then
      return jsonb_build_object('result','denied','name','Tek giriş','detail','Bilet kullanılmış ya da süresi geçmiş');
    end if;
    insert into visits(membership_id, hall, created_by) values (v_ticket.id, p_hall, auth.uid());
    return jsonb_build_object('result','checked_in','name','Tek giriş','detail','Bilet · ' || coalesce(v_ticket.pos_receipt_no,''));
  end if;

  select * into v_member from members
   where qr_secret = replace(v_code, 'P:', '')
      or member_no::text = v_code
      or (length(v_digits) >= 10 and right(regexp_replace(phone, '\D', '', 'g'), 10) = right(v_digits, 10))
   limit 1;
  if not found then
    return jsonb_build_object('result','not_found');
  end if;

  select * into v_open from visits where member_id = v_member.id and checked_out_at is null;
  if found then
    update visits set checked_out_at = now() where id = v_open.id;
    return jsonb_build_object('result','checked_out','member_id',v_member.id,'name',v_member.full_name,
      'minutes', round(extract(epoch from now() - v_open.checked_in_at)/60));
  end if;

  select ms.* into v_ms from memberships ms join packages p on p.id = ms.package_id
   where ms.member_id = v_member.id and p.kind in ('membership','combo')
     and ms.status = 'active' and ms.ends_on >= current_date
   order by ms.ends_on desc limit 1;
  if not found then
    return jsonb_build_object('result','denied','member_id',v_member.id,'name',v_member.full_name,
      'detail','Aktif üyelik yok');
  end if;

  insert into visits(member_id, membership_id, hall, created_by) values (v_member.id, v_ms.id, p_hall, auth.uid());
  return jsonb_build_object('result','checked_in','member_id',v_member.id,'name',v_member.full_name,
    'days_left', v_ms.ends_on - current_date);
end $$;
