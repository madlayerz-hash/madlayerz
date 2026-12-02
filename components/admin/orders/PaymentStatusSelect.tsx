'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const STATUSES = [
  { value: 'pendiente_pago', label: 'Pendiente de pago' },
  { value: 'pagado', label: 'Pagado' },
  { value: 'enviado', label: 'Enviado' },
  { value: 'entregado', label: 'Entregado' },
  { value: 'cancelado', label: 'Cancelado' },
];

export function PaymentStatusSelect({ orderId, status }: { orderId: string; status: string }) {
  const router = useRouter();
  const [error, setError] = useState('');

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setError('');
    const response = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: e.target.value }),
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      setError(payload.error ?? 'No se pudo actualizar el pago.');
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={`pago-${orderId}`} className="text-sm font-semibold">
        Estado del pago
      </label>
      <select
        id={`pago-${orderId}`}
        defaultValue={status}
        onChange={handleChange}
        className="rounded-full border border-current/20 bg-transparent px-3 py-2"
      >
        {STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
}
