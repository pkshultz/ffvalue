-- Lets people delete their own account. Security definer, because API roles cannot
-- touch auth.users. It takes no arguments, so it can only ever delete the caller.
-- Everything else goes with the account through "on delete cascade".
create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.delete_account() from public, anon, authenticated;
grant execute on function public.delete_account() to authenticated;
