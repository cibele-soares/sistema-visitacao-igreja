-- Estoque: só baixa quando a cesta foi entregue, volta ao reabrir uma visita com cesta entregue e não fica reservado por visita não realizada.

-- finalizar_visita (de 20260806000002_add_cesta_entregue.sql): só baixa o estoque se a cesta foi entregue.
create or replace function public.finalizar_visita(
  p_visita_id uuid,
  p_data_visita date,
  p_observacoes text,
  p_pedido_oracao text,
  p_cesta_entregue boolean
)
returns public.visitas
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_visita public.visitas;
  r record;
begin
  if not public.is_admin() then raise exception 'Acesso negado'; end if;
  select * into v_visita from public.visitas where id = p_visita_id for update;
  if not found then raise exception 'Visita não encontrada'; end if;
  if v_visita.realizada then return v_visita; end if;

  if coalesce(p_cesta_entregue, false) then
    for r in
      select vci.alimento_id, vci.quantidade
      from public.visita_cesta_itens vci
      where vci.visita_id = p_visita_id
      order by vci.alimento_id
    loop
      update public.alimentos
         set quantidade = quantidade - r.quantidade
       where id = r.alimento_id and quantidade >= r.quantidade;
      if not found then raise exception 'Estoque insuficiente para concluir a visita'; end if;
    end loop;
  end if;

  update public.visitas
     set realizada = true,
         nao_realizada = false,
         motivo_nao_realizada = '',
         data_visita = coalesce(p_data_visita, current_date),
         observacoes = coalesce(p_observacoes, ''),
         pedido_oracao = coalesce(p_pedido_oracao, ''),
         cesta_entregue = coalesce(p_cesta_entregue, false)
   where id = p_visita_id
   returning * into v_visita;

  insert into public.registros_visitas
    (visita_id, realizada_em, relato, pedido_oracao, cesta_entregue, registrado_por)
  values
    (p_visita_id, now(), v_visita.observacoes, v_visita.pedido_oracao, v_visita.cesta_entregue, auth.uid());

  return v_visita;
end $$;

-- voluntario_finalizar_visita (de 20260806000002_add_cesta_entregue.sql): idem.
create or replace function public.voluntario_finalizar_visita(
  p_token text,
  p_visita_id uuid,
  p_data_visita date,
  p_observacoes text,
  p_pedido_oracao text,
  p_cesta_entregue boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_voluntario_id uuid;
  v_grupo_id uuid;
  v_realizada boolean;
  r record;
begin
  select s.voluntario_id into v_voluntario_id
  from public.voluntario_sessoes s
  where s.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then raise exception 'Sessão inválida ou expirada'; end if;

  select grupo_id, realizada into v_grupo_id, v_realizada
  from public.visitas where id = p_visita_id for update;
  if not found then raise exception 'Visita não encontrada'; end if;

  if not (
    exists (select 1 from public.grupo_voluntarios gv where gv.grupo_id = v_grupo_id and gv.voluntario_id = v_voluntario_id)
    or exists (select 1 from public.grupos g where g.id = v_grupo_id and g.lider_id = v_voluntario_id)
  ) then raise exception 'Acesso negado a esta visita'; end if;

  if not v_realizada then
    if coalesce(p_cesta_entregue, false) then
      for r in
        select vci.alimento_id, vci.quantidade
        from public.visita_cesta_itens vci
        where vci.visita_id = p_visita_id
        order by vci.alimento_id
      loop
        update public.alimentos
           set quantidade = quantidade - r.quantidade
         where id = r.alimento_id and quantidade >= r.quantidade;
        if not found then raise exception 'Estoque insuficiente para concluir a visita'; end if;
      end loop;
    end if;

    update public.visitas
       set realizada = true,
           nao_realizada = false,
           motivo_nao_realizada = '',
           data_visita = coalesce(p_data_visita, current_date),
           observacoes = coalesce(p_observacoes, ''),
           pedido_oracao = coalesce(p_pedido_oracao, ''),
           cesta_entregue = coalesce(p_cesta_entregue, false)
     where id = p_visita_id;

    insert into public.registros_visitas
      (visita_id, realizada_em, relato, pedido_oracao, cesta_entregue, registrado_por_voluntario)
    values
      (p_visita_id, now(), coalesce(p_observacoes, ''), coalesce(p_pedido_oracao, ''), coalesce(p_cesta_entregue, false), v_voluntario_id);
  end if;

  return public.voluntario_area(p_token);
end $$;

-- reabrir_visita (de 20260805000000_visita_nao_realizada.sql): devolve ao estoque a cesta
-- entregue de uma visita realizada e zera também cesta_entregue.
create or replace function public.reabrir_visita(p_visita_id uuid)
returns public.visitas
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_visita public.visitas;
  r record;
begin
  if not public.is_admin() then raise exception 'Acesso negado'; end if;

  select * into v_visita from public.visitas where id = p_visita_id for update;
  if not found then raise exception 'Visita não encontrada'; end if;

  if v_visita.realizada and v_visita.cesta_entregue then
    for r in
      select vci.alimento_id, vci.quantidade
      from public.visita_cesta_itens vci
      where vci.visita_id = p_visita_id
      order by vci.alimento_id
    loop
      update public.alimentos
         set quantidade = quantidade + r.quantidade
       where id = r.alimento_id;
    end loop;
  end if;

  update public.visitas
     set realizada = false,
         nao_realizada = false,
         data_visita = null,
         observacoes = '',
         pedido_oracao = '',
         motivo_nao_realizada = '',
         cesta_entregue = false
   where id = p_visita_id
   returning * into v_visita;

  if not found then raise exception 'Visita não encontrada'; end if;
  return v_visita;
end $$;

-- definir_item_cesta (de 20260701000000_secure_complete_schema.sql): visita não realizada
-- deixa de reservar estoque.
create or replace function public.definir_item_cesta(
  p_visita_id uuid,
  p_alimento_id uuid,
  p_quantidade integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_estoque integer;
  v_reservado integer;
  v_realizada boolean;
begin
  if not public.is_admin() then raise exception 'Acesso negado'; end if;
  select realizada into v_realizada from public.visitas where id = p_visita_id for update;
  if not found then raise exception 'Visita não encontrada'; end if;
  if v_realizada then raise exception 'Não é possível alterar a cesta de uma visita realizada'; end if;

  if p_quantidade <= 0 then
    delete from public.visita_cesta_itens
    where visita_id = p_visita_id and alimento_id = p_alimento_id;
    return;
  end if;

  select quantidade into v_estoque from public.alimentos where id = p_alimento_id for update;
  if not found then raise exception 'Alimento não encontrado'; end if;

  select coalesce(sum(vci.quantidade), 0)::integer into v_reservado
  from public.visita_cesta_itens vci
  join public.visitas vi on vi.id = vci.visita_id
  where vci.alimento_id = p_alimento_id
    and vi.realizada = false and vi.nao_realizada = false
    and vci.visita_id <> p_visita_id;

  if v_reservado + p_quantidade > v_estoque then
    raise exception 'Estoque insuficiente. Disponível para reserva: %', greatest(v_estoque - v_reservado, 0);
  end if;

  insert into public.visita_cesta_itens (visita_id, alimento_id, quantidade)
  values (p_visita_id, p_alimento_id, p_quantidade)
  on conflict (visita_id, alimento_id) do update set quantidade = excluded.quantidade;
end $$;

revoke all on function public.finalizar_visita(uuid,date,text,text,boolean) from public;
revoke all on function public.voluntario_finalizar_visita(text,uuid,date,text,text,boolean) from public;
revoke all on function public.reabrir_visita(uuid) from public;
revoke all on function public.definir_item_cesta(uuid,uuid,integer) from public;
grant execute on function public.finalizar_visita(uuid,date,text,text,boolean) to authenticated;
grant execute on function public.voluntario_finalizar_visita(text,uuid,date,text,text,boolean) to anon, authenticated;
grant execute on function public.reabrir_visita(uuid) to authenticated;
grant execute on function public.definir_item_cesta(uuid,uuid,integer) to authenticated;
