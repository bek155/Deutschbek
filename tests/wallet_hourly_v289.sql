-- Run after the hourly migration.
do $$
begin
  if wealth_private.hourly_balance(20,0)<>20
    or wealth_private.hourly_balance(20,1)<>19
    or wealth_private.hourly_balance(20,2)<>18
    or wealth_private.hourly_balance(20,20)<>0
    or wealth_private.hourly_balance(20,120)<>-100
    or wealth_private.hourly_balance(20,150)<>-100
    or wealth_private.hourly_balance(-95,2)<>-97
    or wealth_private.hourly_balance(-100,50)<>-100 then
    raise exception 'Hourly wallet balance regression';
  end if;
end; $$;
