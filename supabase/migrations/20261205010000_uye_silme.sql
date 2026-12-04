-- Yönetici: üyeyi sil ya da (geçmişi varsa) KVKK uyarınca anonimleştir
create or replace function admin_forget_member(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare m members; has_hist boolean;
begin
  if not is_admin() then raise exception 'Yalnızca yönetici'; end if;
  select * into m from members where id = p_id;
  if m.id is null then raise exception 'Üye bulunamadı'; end if;
  has_hist := exists (select 1 from memberships where member_id = p_id);
  -- kişisel veri taşıyan yan kayıtlar
  delete from leads where member_id = p_id or phone = m.phone;
  update seat_reservations set full_name = 'Silinmiş üye', phone = '0000000000', member_id = null where member_id = p_id or phone = m.phone;
  update room_bookings set contact_name = null where member_id = p_id;
  if not has_hist then
    delete from members where id = p_id;           -- notlar, mesajlar, etkinlik kayıtları birlikte silinir
    return 'deleted';
  end if;
  delete from member_notes where member_id = p_id;
  delete from message_log where member_id = p_id;
  delete from event_registrations where member_id = p_id;
  update members set full_name = 'Silinmiş üye #' || member_no, phone = 'silindi-' || member_no, guardian_phone = null, birth_year = null,
    ranking_consent = false, kvkk_accepted_at = null, qr_secret = encode(extensions.gen_random_bytes(18), 'hex'), updated_at = now()
  where id = p_id;
  return 'anonymized';
end $$;
revoke execute on function admin_forget_member(uuid) from anon;
grant execute on function admin_forget_member(uuid) to authenticated;
