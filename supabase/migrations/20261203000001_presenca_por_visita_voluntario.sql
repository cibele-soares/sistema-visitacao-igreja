-- O líder marca quem do grupo foi a cada visita; a área do voluntário mostra dia/hora marcados, presentes e mais dados do voluntário.

create table if not exists public.visita_presencas (
  visita_id uuid not null references public.visitas(id) on delete cascade,
  voluntario_id uuid not null references public.voluntarios(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (visita_id, voluntario_id)
);
-- Sem policies: só as funções security definer acessam. A policy de admin entra no PR 3.
alter table public.visita_presencas enable row level security;

-- voluntario_area (de 20260806000002_add_cesta_entregue.sql) com casaOracao, codigo,
-- podeControlarAlimentos, telefone dos colegas, dataMarcada, horaMarcada e presentes.
create or replace function public.voluntario_area(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_voluntario_id uuid;
  v_result jsonb;
begin
  select s.voluntario_id into v_voluntario_id
  from public.voluntario_sessoes s
  where s.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then raise exception 'Sessão inválida ou expirada'; end if;

  update public.voluntario_sessoes
     set last_used_at = now()
   where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');

  select jsonb_build_object(
    'voluntario', (
      select jsonb_build_object(
        'id', v.id, 'nome', v.nome, 'telefone', v.telefone,
        'disponibilidade', v.disponibilidade, 'ehLider', v.eh_lider,
        'casaOracao', v.casa_oracao, 'codigo', v.codigo,
        'podeControlarAlimentos', v.pode_controlar_alimentos
      ) from public.voluntarios v where v.id = v_voluntario_id
    ),
    'grupos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', g.id,
        'nome', g.nome,
        'liderId', g.lider_id,
        'voluntarioIds', coalesce((
          select jsonb_agg(gv.voluntario_id)
          from public.grupo_voluntarios gv where gv.grupo_id = g.id
        ), '[]'::jsonb)
      ) order by g.nome)
      from public.grupos g
      where g.lider_id = v_voluntario_id
         or exists (
           select 1 from public.grupo_voluntarios gv
           where gv.grupo_id = g.id and gv.voluntario_id = v_voluntario_id
         )
    ), '[]'::jsonb),
    'voluntarios', coalesce((
      select jsonb_agg(jsonb_build_object('id', v.id, 'nome', v.nome, 'telefone', v.telefone) order by v.nome)
      from public.voluntarios v
      where exists (
        select 1
        from public.grupo_voluntarios meu
        join public.grupo_voluntarios outro on outro.grupo_id = meu.grupo_id
        where meu.voluntario_id = v_voluntario_id and outro.voluntario_id = v.id
      ) or v.id = v_voluntario_id
    ), '[]'::jsonb),
    'pessoas', coalesce((
      select jsonb_agg(distinct jsonb_build_object(
        'id', p.id, 'nome', p.nome, 'telefone', p.telefone,
        'endereco', p.endereco, 'observacoes', p.observacoes
      ))
      from public.pessoas p
      join public.visitas vi on vi.pessoa_id = p.id
      where exists (
        select 1 from public.grupo_voluntarios gv
        where gv.grupo_id = vi.grupo_id and gv.voluntario_id = v_voluntario_id
      ) or exists (
        select 1 from public.grupos g
        where g.id = vi.grupo_id and g.lider_id = v_voluntario_id
      )
    ), '[]'::jsonb),
    'visitas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', vi.id,
        'grupoId', vi.grupo_id,
        'pessoaId', vi.pessoa_id,
        'realizada', vi.realizada,
        'naoRealizada', vi.nao_realizada,
        'dataVisita', vi.data_visita,
        'observacoes', vi.observacoes,
        'pedidoOracao', vi.pedido_oracao,
        'motivoNaoRealizada', vi.motivo_nao_realizada,
        'cestaEntregue', vi.cesta_entregue,
        'dataMarcada', vi.data_marcada,
        'horaMarcada', to_char(vi.hora_marcada, 'HH24:MI'),
        'presentes', coalesce((
          select jsonb_agg(vp.voluntario_id order by vp.created_at)
          from public.visita_presencas vp
          where vp.visita_id = vi.id
        ), '[]'::jsonb),
        'cestaItens', coalesce((
          select jsonb_agg(jsonb_build_object(
            'alimentoId', a.id, 'nome', a.nome,
            'quantidade', vci.quantidade, 'unidade', a.unidade
          ) order by a.nome)
          from public.visita_cesta_itens vci
          join public.alimentos a on a.id = vci.alimento_id
          where vci.visita_id = vi.id
        ), '[]'::jsonb)
      ) order by vi.realizada, vi.nao_realizada, vi.created_at desc)
      from public.visitas vi
      where exists (
        select 1 from public.grupo_voluntarios gv
        where gv.grupo_id = vi.grupo_id and gv.voluntario_id = v_voluntario_id
      ) or exists (
        select 1 from public.grupos g
        where g.id = vi.grupo_id and g.lider_id = v_voluntario_id
      )
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end $$;

-- Líder do grupo marca/desmarca a presença de alguém do grupo na visita.
create or replace function public.voluntario_alternar_presenca(
  p_token text,
  p_visita_id uuid,
  p_voluntario_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_voluntario_id uuid;
  v_grupo_id uuid;
begin
  select s.voluntario_id into v_voluntario_id
  from public.voluntario_sessoes s
  where s.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then raise exception 'Sessão inválida ou expirada'; end if;

  select grupo_id into v_grupo_id
  from public.visitas where id = p_visita_id for update;
  if not found then raise exception 'Visita não encontrada'; end if;

  if not exists (
    select 1 from public.grupos g where g.id = v_grupo_id and g.lider_id = v_voluntario_id
  ) then raise exception 'Só o líder do grupo marca presença'; end if;

  if not exists (
    select 1 from public.grupo_voluntarios gv where gv.grupo_id = v_grupo_id and gv.voluntario_id = p_voluntario_id
  ) then raise exception 'Essa pessoa não é do grupo'; end if;

  delete from public.visita_presencas
   where visita_id = p_visita_id and voluntario_id = p_voluntario_id;
  if not found then
    insert into public.visita_presencas (visita_id, voluntario_id)
    values (p_visita_id, p_voluntario_id);
  end if;

  return public.voluntario_area(p_token);
end $$;

revoke all on function public.voluntario_area(text) from public;
revoke all on function public.voluntario_alternar_presenca(text,uuid,uuid) from public;
grant execute on function public.voluntario_area(text) to anon, authenticated;
grant execute on function public.voluntario_alternar_presenca(text,uuid,uuid) to anon, authenticated;
