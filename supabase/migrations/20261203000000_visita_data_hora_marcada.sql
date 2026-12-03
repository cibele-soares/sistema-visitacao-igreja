-- A visita passa a ter dia e hora marcados (opcionais), separados da data em que foi realizada.

alter table public.visitas
  add column if not exists data_marcada date null,
  add column if not exists hora_marcada time null;
