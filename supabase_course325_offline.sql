-- 325 offline feedback: cache a verification hash, not answer text.
CREATE OR REPLACE FUNCTION ustoz_private.course305_safe_pack(p jsonb, ready boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare k text; result jsonb=p;
begin
 foreach k in array array['grammar','exercises','reading','listening','final'] loop
  if k='final' and not ready then result=result-'final';
  else result=jsonb_set(result,array[k],coalesce((select jsonb_agg((value-'answer')||jsonb_build_object('feedbackHash',encode(sha256(convert_to(coalesce(q.value->>'q','')||chr(10)||ustoz_private.course305_norm(q.value->>'answer'),'UTF8')),'hex'),'options',coalesce((select jsonb_agg(o.value order by md5(o.value::text || (q.value->>'q')),o.value::text) from jsonb_array_elements(q.value->'options') o),'[]'::jsonb)) order by ord) from jsonb_array_elements(p->k) with ordinality q(value,ord)),'[]'));end if;
 end loop;return result;
end $function$
;
