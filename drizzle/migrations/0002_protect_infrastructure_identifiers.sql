revoke insert, update, delete on public.sandboxes from authenticated;
revoke insert on public.sandbox_events from authenticated;
create or replace function public.reserve_sandbox(_name text, _image text, _cpu integer, _memory integer, _disk integer)
returns public.sandboxes language plpgsql security definer set search_path = public as $$
declare result public.sandboxes;
begin
 if (select auth.uid()) is null then raise exception 'Unauthorized'; end if;
 if char_length(trim(_name)) not between 2 and 40 or _name !~ '^[a-zA-Z0-9][a-zA-Z0-9 _-]+$' then raise exception 'Invalid sandbox name'; end if;
 if _image not in ('debian:12-slim','ubuntu:24.04','python:3.12-slim','node:22-bookworm-slim') then raise exception 'Unsupported Linux image'; end if;
 if _cpu not between 1 and 4 or _memory not between 1 and 8 or _disk not between 5 and 20 then raise exception 'Unsupported resource allocation'; end if;
 insert into public.sandboxes(user_id,name,image,cpu,memory_gb,disk_gb) values ((select auth.uid()),trim(_name),_image,_cpu,_memory,_disk) returning * into result;
 return result;
end;
$$;
revoke execute on function public.reserve_sandbox(text,text,integer,integer,integer) from public,anon;
grant execute on function public.reserve_sandbox(text,text,integer,integer,integer) to authenticated;
