-- Deutschbek: Bozor va Admin panel uchun Supabase sozlamasi.
-- Supabase → SQL Editor ga qo‘yib, bir marta ishga tushiring.
-- Admin email: dxabibilloyev@gmail.com (index.html dagi ADMIN_EMAIL bilan bir xil bo‘lsin).

-- 1) Pro Plus muddati
alter table public.profiles add column if not exists plan_until timestamptz;

-- 2) Buyurtmalar jadvali
create table if not exists public.orders (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  username    text,
  kind        text not null check (kind in ('pro','tokens')),
  amount      int  not null default 1,      -- pro: oylar soni, tokens: tokenlar soni
  price       int  not null default 0,      -- so‘m
  status      text not null default 'pending'
              check (status in ('pending','approved','done','rejected')),
  created_at  timestamptz not null default now()
);
alter table public.orders enable row level security;

drop policy if exists orders_insert_own   on public.orders;
drop policy if exists orders_select       on public.orders;
drop policy if exists orders_admin_all    on public.orders;
drop policy if exists orders_apply_own    on public.orders;

-- foydalanuvchi faqat o‘ziga "kutilmoqda" buyurtma yaratadi
create policy orders_insert_own on public.orders for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and price > 0);
-- o‘zining buyurtmalarini ko‘radi; admin hammasini
create policy orders_select on public.orders for select to authenticated
  using (user_id = auth.uid() or (auth.jwt() ->> 'email') = 'dxabibilloyev@gmail.com');
-- admin hamma narsani qila oladi (tasdiqlash, rad etish, token berish)
create policy orders_admin_all on public.orders for all to authenticated
  using ((auth.jwt() ->> 'email') = 'dxabibilloyev@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'dxabibilloyev@gmail.com');
-- foydalanuvchi tasdiqlangan buyurtmani "qo‘llandi" (done) qiladi
create policy orders_apply_own on public.orders for update to authenticated
  using (user_id = auth.uid() and status = 'approved')
  with check (user_id = auth.uid() and status = 'done');

-- 3) Admin boshqa foydalanuvchilar profilini o‘qiy va o‘zgartira oladi
drop policy if exists profiles_admin_update on public.profiles;
drop policy if exists profiles_admin_select on public.profiles;
create policy profiles_admin_select on public.profiles for select to authenticated
  using ((auth.jwt() ->> 'email') = 'dxabibilloyev@gmail.com');
create policy profiles_admin_update on public.profiles for update to authenticated
  using ((auth.jwt() ->> 'email') = 'dxabibilloyev@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'dxabibilloyev@gmail.com');

-- 4) Foydalanuvchi o‘zini o‘zi Pro qila olmasligi uchun (faqat admin plan/plan_until ni o‘zgartiradi)
create or replace function public.guard_plan() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null
     and (auth.jwt() ->> 'email') is distinct from 'dxabibilloyev@gmail.com'
     and (new.plan is distinct from old.plan or new.plan_until is distinct from old.plan_until) then
    new.plan := old.plan;
    new.plan_until := old.plan_until;
  end if;
  return new;
end $$;
drop trigger if exists trg_guard_plan on public.profiles;
create trigger trg_guard_plan before update on public.profiles
  for each row execute function public.guard_plan();
