ALTER TABLE public.profiles ALTER COLUMN max_storage_gb SET DEFAULT 10;
UPDATE public.profiles SET max_storage_gb = 10 WHERE max_storage_gb = 20;
CREATE OR REPLACE FUNCTION public.reserve_sandbox(_name text, _image text, _cpu integer, _memory integer, _disk integer)
RETURNS public.sandboxes LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
declare result public.sandboxes;
begin
 if (select auth.uid()) is null then raise exception 'Unauthorized'; end if;
 if char_length(trim(_name)) not between 2 and 40 or _name !~ '^[a-zA-Z0-9][a-zA-Z0-9 _-]+$' then raise exception 'Invalid sandbox name'; end if;
 if _image not in ('debian:12-slim','ubuntu:24.04','python:3.12-slim','node:22-bookworm-slim') then raise exception 'Unsupported Linux image'; end if;
 if _cpu not between 1 and 4 or _memory not between 1 and 8 or _disk not between 5 and 10 then raise exception 'Unsupported resource allocation: storage limit is 10 GiB'; end if;
 insert into public.sandboxes(user_id,name,image,cpu,memory_gb,disk_gb) values ((select auth.uid()),trim(_name),_image,_cpu,_memory,_disk) returning * into result;
 return result;
end;
$$;
REVOKE EXECUTE ON FUNCTION public.reserve_sandbox(text,text,integer,integer,integer) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.reserve_sandbox(text,text,integer,integer,integer) TO authenticated,service_role;