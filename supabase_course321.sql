-- Deutschbek 321: teacher-supplied MP3 files, scoped to the assignment.
create table if not exists ustoz_private.course321_listening (
 task_id uuid not null references ustoz_private.course305(id) on delete cascade,
 slot integer not null check(slot between 1 and 2),
 payload bytea not null check(octet_length(payload) between 4 and 2097152),
 revision uuid not null default gen_random_uuid(),
 updated_at timestamptz not null default now(),
 primary key(task_id,slot)
);
alter table ustoz_private.course321_listening enable row level security;
revoke all on ustoz_private.course321_listening from public,anon,authenticated;
create or replace function public.course321_listening(p_action text,p_task uuid,p_slot integer,p_audio text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a uuid=auth.uid(); t ustoz_private.course305%rowtype; teacher boolean; recipient boolean; raw bytea; record_audio ustoz_private.course321_listening%rowtype;
begin
 if a is null or p_slot is null or p_slot not between 1 and 2 then raise insufficient_privilege;end if;
 select * into t from ustoz_private.course305 where id=p_task;
 if not found or t.cancelled then raise insufficient_privilege;end if;
 teacher=coalesce(case when t.group_id is null then public.chat_is_admin() else ustoz_private.manage_group(a,t.group_id) end,false);
 recipient=exists(select 1 from ustoz_private.course305_students s where s.task_id=p_task and s.user_id=a)
 and (t.group_id is null or exists(select 1 from ustoz_private.members m where m.group_id=t.group_id and m.user_id=a));
 if not teacher and not recipient then raise insufficient_privilege;end if;
 if p_action='put' then
  if not teacher then raise insufficient_privilege;end if;
  if p_audio is null or length(p_audio)>2796204 then raise exception 'MP3 fayl 2 MB dan oshmasin';end if;
  raw=decode(p_audio,'base64');
  if octet_length(raw)<4 or octet_length(raw)>2097152 then raise exception 'MP3 fayl hajmi noto‘g‘ri';end if;
  if substring(raw from 1 for 3)<>decode('494433','hex') and not (get_byte(raw,0)=255 and (get_byte(raw,1)&224)=224) then raise exception 'MP3 formatidagi audio tanlang';end if;
  insert into ustoz_private.course321_listening(task_id,slot,payload) values(p_task,p_slot,raw)
   on conflict(task_id,slot) do update set payload=excluded.payload,revision=gen_random_uuid(),updated_at=now()
   returning * into record_audio;
 elsif p_action in ('get','meta') then
  select * into record_audio from ustoz_private.course321_listening where task_id=p_task and slot=p_slot;
  if not found then return jsonb_build_object('available',false);end if;
 else raise exception 'Noma’lum amal';end if;
 return jsonb_build_object('available',true,'revision',record_audio.revision,'size',octet_length(record_audio.payload))||
 case when p_action='get' then jsonb_build_object('audio',replace(encode(record_audio.payload,'base64'),chr(10),'')) else '{}'::jsonb end;
end $$;
revoke all on function public.course321_listening(text,uuid,integer,text) from public,anon,authenticated;
grant execute on function public.course321_listening(text,uuid,integer,text) to authenticated;
