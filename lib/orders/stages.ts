/**
 * Fases de producción de un pedido, en orden. Es independiente del estado de
 * pago (`orders.status`): un pedido puede estar «imprimiendo» y aún sin pagar.
 *
 * Si se cambia esta lista, hay que cambiar también el `check` de
 * supabase/migrations/0012_pedidos_whatsapp_y_produccion.sql.
 */
export const STAGES = [
  { value: 'nuevo', label: 'Nuevo', emoji: '🆕' },
  { value: 'buscando_modelo', label: 'Buscando modelo', emoji: '🔎' },
  { value: 'viendo_color', label: 'Viendo color', emoji: '🎨' },
  { value: 'imprimiendo', label: 'Imprimiendo', emoji: '🖨️' },
  { value: 'mano_de_obra', label: 'Mano de obra', emoji: '🛠️' },
  { value: 'terminado', label: 'Terminado', emoji: '✅' },
  { value: 'entregado', label: 'Entregado', emoji: '📦' },
] as const;

export const CANCELLED = { value: 'cancelado', label: 'Cancelado', emoji: '✖️' } as const;

export type Stage = (typeof STAGES)[number]['value'] | typeof CANCELLED.value;

export const ALL_STAGE_VALUES: Stage[] = [...STAGES.map((s) => s.value), CANCELLED.value];

export function isStage(value: unknown): value is Stage {
  return typeof value === 'string' && (ALL_STAGE_VALUES as string[]).includes(value);
}

export function stageInfo(stage: string): { value: string; label: string; emoji: string } {
  if (stage === CANCELLED.value) return CANCELLED;
  return STAGES.find((s) => s.value === stage) ?? { value: stage, label: stage, emoji: '•' };
}

/** La fase que sigue, o null si ya está entregado o cancelado. */
export function nextStage(stage: string): Stage | null {
  const index = STAGES.findIndex((s) => s.value === stage);
  if (index === -1 || index === STAGES.length - 1) return null;
  return STAGES[index + 1].value;
}

/** Un pedido abierto todavía necesita trabajo: genera recordatorios. */
export function isOpenStage(stage: string): boolean {
  return stage !== 'entregado' && stage !== CANCELLED.value;
}

export const OPEN_STAGES: Stage[] = ALL_STAGE_VALUES.filter(isOpenStage);
