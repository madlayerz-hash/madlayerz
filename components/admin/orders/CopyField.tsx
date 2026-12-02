'use client';

import { useState } from 'react';

export function CopyField({ name, value }: { name: string; value: string }) {
  const [copied, setCopied] = useState<'nombre' | 'valor' | null>(null);

  async function copy(text: string, what: 'nombre' | 'valor') {
    await navigator.clipboard.writeText(text).catch(() => undefined);
    setCopied(what);
    setTimeout(() => setCopied(null), 1500);
  }

  return (
    <div className="glass-surface flex flex-col gap-2 rounded-xl p-3">
      <div className="flex items-center justify-between gap-2">
        <code className="text-sm font-bold">{name}</code>
        <button type="button" onClick={() => copy(name, 'nombre')} className="text-xs underline">
          {copied === 'nombre' ? 'Copiado' : 'Copiar nombre'}
        </button>
      </div>
      <code className="break-all text-xs opacity-80">{value}</code>
      <button
        type="button"
        onClick={() => copy(value, 'valor')}
        className="self-start rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white"
      >
        {copied === 'valor' ? 'Copiado ✓' : 'Copiar valor'}
      </button>
    </div>
  );
}
