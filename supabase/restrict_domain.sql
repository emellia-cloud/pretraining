-- Optional but recommended: only allow @ryzewith.com emails to create accounts.
create or replace function public.only_ryze_emails()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if lower(new.email) not like '%@ryzewith.com' then
    raise exception 'Only @ryzewith.com email addresses can sign up';
  end if;
  return new;
end $$;

drop trigger if exists only_ryze_emails on auth.users;
create trigger only_ryze_emails before insert on auth.users
  for each row execute function public.only_ryze_emails();
