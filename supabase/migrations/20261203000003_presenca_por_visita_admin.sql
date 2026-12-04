-- O responsável vê e marca quem foi a cada visita.

drop policy if exists admin_visita_presencas on public.visita_presencas;
create policy admin_visita_presencas on public.visita_presencas for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

revoke all on public.visita_presencas from anon;
-- Explícito como nas outras tabelas privadas (20260701000000): não depende do default do Supabase.
grant select, insert, update, delete on table public.visita_presencas to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.visita_presencas; exception when duplicate_object then null; end;
  end if;
end $$;
