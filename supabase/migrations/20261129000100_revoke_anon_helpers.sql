revoke execute on function is_staff() from anon, public;
revoke execute on function is_admin() from anon, public;
grant execute on function is_staff() to authenticated;
grant execute on function is_admin() to authenticated;
revoke execute on function guard_refund() from anon, public;
