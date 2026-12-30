-- 325: non-mutating per-question feedback for the success sound.
create or replace function public.course325_check(p_task uuid,p_section text,p_index integer,p_answer text)
returns boolean language plpgsql stable security definer set search_path='' as $$
declare a uuid=auth.uid(); t ustoz_private.course305%rowtype; r ustoz_private.course305_students%rowtype; expected text;
begin
 if a is null or p_section is null or p_section not in ('grammar','exercises','reading','final') or p_index is null or p_index<0 or p_index>=100 or p_answer is null or length(p_answer)>10000 then raise insufficient_privilege;end if;
 select * into t from ustoz_private.course305 where id=p_task;
 if not found or t.cancelled or (t.group_id is not null and not exists(select 1 from ustoz_private.members m where m.group_id=t.group_id and m.user_id=a)) then raise insufficient_privilege;end if;
 select * into r from ustoz_private.course305_students where task_id=p_task and user_id=a;
 if not found then raise insufficient_privilege;end if;
 if p_section='final' and ustoz_private.course305_status(r.state)->>'ready' is distinct from 'true' then raise insufficient_privilege;end if;
 expected=t.pack->p_section->p_index->>'answer';
 if expected is null or trim(p_answer)='' then return false;end if;
 return ustoz_private.course305_norm(p_answer)=ustoz_private.course305_norm(expected);
end $$;
revoke all on function public.course325_check(uuid,text,integer,text) from public,anon,authenticated;
grant execute on function public.course325_check(uuid,text,integer,text) to authenticated;
