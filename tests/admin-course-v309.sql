-- Rollback-only smoke test; replace __PACK__ with generated C.format/W-Fragen pack JSON before running.
begin;
do $$
declare
 admin_id uuid; candidate uuid; student uuid; outsider uuid; tid uuid; p jsonb := $pack$__PACK__$pack$::jsonb;
 before_groups bigint; before_members bigint; r jsonb; k text; i int; answers jsonb; marks jsonb;
begin
 for candidate in select id from auth.users where email_confirmed_at is not null loop
  perform set_config('request.jwt.claim.sub',candidate::text,true);
  if public.chat_is_admin() then admin_id=candidate;exit;end if;
 end loop;
 select pr.id into student from public.profiles pr join auth.users u on u.id=pr.id where pr.id<>admin_id order by pr.id limit 1;
 select pr.id into outsider from public.profiles pr join auth.users u on u.id=pr.id where pr.id not in (admin_id,student) order by pr.id limit 1;
 if admin_id is null or student is null or outsider is null then raise exception 'Missing fixtures';end if;
 select count(*) into before_groups from ustoz_private.groups;select count(*) into before_members from ustoz_private.members;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);
 if jsonb_array_length(public.ustoz_course305('admin_roster','{}'))<2 then raise exception 'Roster empty';end if;
 r=public.ustoz_course305('send',jsonb_build_object('title','[ROLLBACK] W-Fragen','level','A1','lesson_no',999,'users',jsonb_build_array(student),'pack',p));
 tid=(r->>'id')::uuid;
 if not exists(select 1 from ustoz_private.course305 where id=tid and group_id is null) then raise exception 'Direct send failed';end if;
 if not exists(select 1 from jsonb_array_elements(public.ustoz_course305('teacher_list','{}')) j where j.value->>'id'=tid::text) then raise exception 'Admin list missing assignment';end if;
 perform set_config('request.jwt.claim.sub',outsider::text,true);
 begin perform public.ustoz_course305('admin_roster','{}');raise exception 'Outsider roster allowed';exception when insufficient_privilege then null;end;
 begin perform public.ustoz_course305('teacher_list','{}');raise exception 'Outsider list allowed';exception when insufficient_privilege then null;end;
 begin perform public.ustoz_course305('student_detail',jsonb_build_object('task',tid));raise exception 'Outsider task allowed';exception when insufficient_privilege then null;end;
 begin perform public.ustoz_course305('send',jsonb_build_object('title','blocked','level','A1','lesson_no',999,'users',jsonb_build_array(outsider),'pack',p));raise exception 'Outsider send allowed';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',student::text,true);
 if not exists(select 1 from jsonb_array_elements(public.ustoz_course305('student_list','{}')) j where j.value->>'id'=tid::text) then raise exception 'Student list missing direct task';end if;
 r=public.ustoz_course305('student_detail',jsonb_build_object('task',tid));
 if (r->'status'->>'count')::int<>0 then raise exception 'New state invalid';end if;
 for i in 0..6 loop
  select jsonb_agg(ustoz_private.course305_word_answer(w.value,i) order by w.ord) into answers from jsonb_array_elements(p->'words') with ordinality w(value,ord);
  r=public.ustoz_course305('submit',jsonb_build_object('task',tid,'section','v'||i,'answers',answers));
 end loop;
 foreach k in array array['grammar','exercises','reading','listening'] loop
  select jsonb_agg(q.value->>'answer' order by q.ord) into answers from jsonb_array_elements(p->k) with ordinality q(value,ord);
  r=public.ustoz_course305('submit',jsonb_build_object('task',tid,'section',k,'answers',answers));
 end loop;
 perform public.ustoz_course305('request_review',jsonb_build_object('task',tid,'section','words'));
 perform public.ustoz_course305('request_review',jsonb_build_object('task',tid,'section','writing','answers',jsonb_build_array('Wie heißt du?','Wo wohnst du?')));
 perform public.ustoz_course305('request_review',jsonb_build_object('task',tid,'section','speaking'));
 perform set_config('request.jwt.claim.sub',admin_id::text,true);
 foreach k in array array['words','writing','speaking'] loop
  select jsonb_agg(true) into marks from generate_series(1,jsonb_array_length(p->k));
  r=public.ustoz_course305('review',jsonb_build_object('task',tid,'student',student,'section',k,'marks',marks,'feedback','Test'));
 end loop;
 if (r->>'ready')::boolean is distinct from true then raise exception 'Final did not unlock';end if;
 if (select count(*) from ustoz_private.admin_course305_words where user_id=student)<30 then raise exception 'Review schedule missing';end if;
 perform set_config('request.jwt.claim.sub',student::text,true);
 select jsonb_agg(q.value->>'answer' order by q.ord) into answers from jsonb_array_elements(p->'final') with ordinality q(value,ord);
 r=public.ustoz_course305('submit',jsonb_build_object('task',tid,'section','final','answers',answers));
 if (r->'status'->>'done')::boolean is distinct from true then raise exception 'Final not complete';end if;
 perform set_config('request.jwt.claim.sub',admin_id::text,true);
 perform public.ustoz_course305('cancel',jsonb_build_object('task',tid));
 if (select count(*) from ustoz_private.groups)<>before_groups or (select count(*) from ustoz_private.members)<>before_members then raise exception 'Group membership changed';end if;
end $$;
rollback;
select 'PASS: direct admin send, roster access, isolated student, all eight sections, reviews, spaced repetition, cancellation, untouched groups' as result;
