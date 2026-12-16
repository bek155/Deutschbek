-- Deutschbek A1 unlock migration. Run in the project's Supabase SQL Editor.
-- Retains the deployed function's other rules and existing grants.
do $migration$
declare
  signature regprocedure := 'public.unlock_plan_lesson(text,integer)'::regprocedure;
  old_limit constant text := $$when 'A1' then 30$$;
  new_limit constant text := $$when 'A1' then 50$$;
  old_free constant text := $$(slot = 0 or plan = 'plus')$$;
  new_free constant text := $$((slot < 20 and mod(slot, 2) = 0) or plan = 'plus')$$;
  definition text := pg_get_functiondef(signature);
begin
  if strpos(definition, new_limit) > 0 and strpos(definition, new_free) > 0 then
    raise notice 'Deutschbek A1 migration already applied';
    return;
  end if;
  if length(definition) - length(replace(definition, old_limit, '')) <> length(old_limit)
     or length(definition) - length(replace(definition, old_free, '')) <> length(old_free) then
    raise exception 'Unexpected unlock_plan_lesson definition. No changes were made.';
  end if;
  execute replace(replace(definition, old_limit, new_limit), old_free, new_free);
end;
$migration$;

select strpos(pg_get_functiondef('public.unlock_plan_lesson(text,integer)'::regprocedure),
              $$when 'A1' then 50$$) > 0 as a1_limit_50,
       strpos(pg_get_functiondef('public.unlock_plan_lesson(text,integer)'::regprocedure),
              $$slot < 20 and mod(slot, 2) = 0$$) > 0 as ten_odd_topics_free;
