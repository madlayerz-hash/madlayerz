-- Pedidos por WhatsApp y seguimiento de producción.
--
-- 1. Permite pedidos con payment_method = 'whatsapp' (mientras no hay pago en línea).
-- 2. Agrega la fase de producción de cada pedido (independiente del estado de pago).
-- 3. Crea la tabla de suscripciones a notificaciones del teléfono del administrador.
--
-- Se ejecuta una sola vez en Supabase → SQL Editor. Es seguro repetirlo.

-- 1. Método de pago «whatsapp» -------------------------------------------------
alter table orders drop constraint if exists orders_payment_method_check;
alter table orders add constraint orders_payment_method_check
  check (payment_method in ('flow', 'mercadopago', 'whatsapp'));

-- 2. Fase de producción --------------------------------------------------------
alter table orders add column if not exists stage text;
alter table orders add column if not exists stage_updated_at timestamptz;

-- Los pedidos que ya existían son de prueba (credenciales de prueba de Mercado
-- Pago): se marcan como entregados para que no generen recordatorios.
update orders set stage = 'entregado', stage_updated_at = now() where stage is null;

alter table orders alter column stage set default 'nuevo';
alter table orders alter column stage set not null;
alter table orders alter column stage_updated_at set default now();

alter table orders drop constraint if exists orders_stage_check;
alter table orders add constraint orders_stage_check check (stage in (
  'nuevo', 'buscando_modelo', 'viendo_color', 'imprimiendo', 'mano_de_obra',
  'terminado', 'entregado', 'cancelado'
));

create index if not exists orders_stage_idx on orders (stage);

-- 3. Suscripciones a notificaciones -------------------------------------------
-- Sólo el servidor (service role) lee y escribe esta tabla: RLS activo y sin
-- políticas públicas.
create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null
);

alter table push_subscriptions enable row level security;
