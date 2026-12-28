-- Follow-up: answer choices are no longer ordered by the author’s correct-first representation.
create or replace function ustoz_private.course305_safe_pack(p jsonb,ready boolean) returns jsonb language plpgsql immutable set search_path='' as $$
declare k text; result jsonb=p;
begin
 foreach k in array array['grammar','exercises','reading','listening','final'] loop
  if k='final' and not ready then result=result-'final';
  else result=jsonb_set(result,array[k],coalesce((select jsonb_agg((value-'answer')||jsonb_build_object('options',coalesce((select jsonb_agg(o.value order by md5(o.value::text || (q.value->>'q')),o.value::text) from jsonb_array_elements(q.value->'options') o),'[]'::jsonb)) order by ord) from jsonb_array_elements(p->k) with ordinality q(value,ord)),'[]'));end if;
 end loop;return result;
end $$;

revoke all on function ustoz_private.course305_safe_pack(jsonb,boolean) from public,anon,authenticated;
