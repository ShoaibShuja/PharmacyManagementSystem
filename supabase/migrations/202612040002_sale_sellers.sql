create function public.get_sale_sellers(sale_ids uuid[])
returns table (sale_id uuid, seller_name text)
language sql stable security definer
set search_path = ''
as $$
  select s.id, coalesce(nullif(trim(p.full_name), ''), p.email)
  from public.sales s
  join public.profiles p on p.id = s.cashier_id
  where s.id = any(sale_ids)
    and (private.is_staff() or s.cashier_id = auth.uid());
$$;

revoke all on function public.get_sale_sellers(uuid[]) from public, anon;
grant execute on function public.get_sale_sellers(uuid[]) to authenticated;
