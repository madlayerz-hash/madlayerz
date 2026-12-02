'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CANCELLED, STAGES, nextStage, stageInfo } from '@/lib/orders/stages';

/** Botones para cambiar la fase de producción de un pedido. */
export function StageControl({ orderId, stage }: { orderId: string; stage: string }) {
  const router = useRouter();
  const [current, setCurrent] = useState(stage);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState('');

  const next = nextStage(current);

  async function change(target: string) {
    if (saving || target === current) return;
    setSaving(target);
    setError('');

    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: target }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload.error ?? 'No se pudo cambiar la fase.');
        return;
      }
      setCurrent(target);
      router.refresh();
    } catch {
      setError('Sin conexión. Inténtalo de nuevo.');
    } finally {
      setSaving(null);
    }
  }

  return (
    <section className="glass-card flex flex-col gap-3 p-5">
      <h2 className="text-lg font-bold" style={{ color: 'var(--heading)' }}>
        Fase: {stageInfo(current).emoji} {stageInfo(current).label}
      </h2>

      {next && (
        <button
          type="button"
          onClick={() => change(next)}
          disabled={Boolean(saving)}
          className="rounded-2xl bg-brand px-4 py-4 text-lg font-bold text-white disabled:opacity-60"
        >
          {saving === next ? 'Guardando…' : `Pasar a ${stageInfo(next).emoji} ${stageInfo(next).label}`}
        </button>
      )}

      <p className="text-sm opacity-75">O elige otra fase:</p>
      <div className="grid grid-cols-2 gap-2">
        {STAGES.map((s) => {
          const active = s.value === current;
          return (
            <button
              key={s.value}
              type="button"
              onClick={() => change(s.value)}
              disabled={Boolean(saving)}
              aria-pressed={active}
              className={`rounded-xl px-3 py-3 text-left text-sm font-semibold ${
                active ? 'bg-brand text-white' : 'border border-current/15'
              } disabled:opacity-60`}
            >
              {s.emoji} {saving === s.value ? 'Guardando…' : s.label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => change(CANCELLED.value)}
        disabled={Boolean(saving) || current === CANCELLED.value}
        className="self-start text-sm text-red-500 underline underline-offset-2 disabled:opacity-50"
      >
        {current === CANCELLED.value ? 'Pedido cancelado' : 'Cancelar pedido'}
      </button>

      {error && <p className="text-sm text-red-500">{error}</p>}
    </section>
  );
}
