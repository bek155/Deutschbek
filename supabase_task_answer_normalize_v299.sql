-- Accept keyboard apostrophe variants in Uzbek and canonical Unicode equivalents.
create or replace function task_private.norm(v text) returns text
language sql immutable set search_path='' as $$
 select lower(regexp_replace(trim(translate(normalize(coalesce(v,''),NFC),U&'\2018\2019\02BB\02BC\0060',repeat(chr(39),5))),'[[:space:]]+',' ','g'));
$$;
revoke all on function task_private.norm(text) from public,anon,authenticated;
