'use client';

import { useCallback, useEffect, useState } from 'react';
import { createBrowserSupabaseClient } from '@/lib/supabase/browser-client';
import {
  MODEL_BUCKET,
  SITE_LABELS,
  bambuStudioLink,
  fileExtension,
  isAllowedModelFile,
  isValidModelUrl,
  modelSearchLinks,
  modelSite,
} from '@/lib/orders/models';

interface ModelData {
  modelUrl: string | null;
  fileName: string | null;
  hasFile: boolean;
  fileUrl: string | null;
  openUrl: string | null;
}

const button = 'rounded-full px-3 py-2 text-xs font-semibold';

/**
 * Accesos al modelo 3D de un producto dentro de un pedido: abrirlo en
 * MakerWorld/Bambu Handy, en Bambu Studio o descargarlo; buscarlo si aún no
 * está guardado; y guardar el enlace o subir el archivo para la próxima vez.
 */
export function ModelPanel({ productId, productName }: { productId: string; productName: string }) {
  const [model, setModel] = useState<ModelData | null>(null);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState(false);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const response = await fetch(`/api/admin/product-models/${productId}`).catch(() => null);
    const payload = await response?.json().catch(() => ({}));
    if (!response?.ok) {
      setLoadError(
        String(payload?.error ?? '').includes('product_models')
          ? 'Falta ejecutar la migración 0013 en Supabase.'
          : 'No se pudo cargar el modelo.'
      );
      return;
    }
    setLoadError('');
    setModel(payload);
    setUrl(payload.modelUrl ?? '');
  }, [productId]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveUrl() {
    const value = url.trim();
    if (value && !isValidModelUrl(value)) {
      setMessage('Pega un enlace completo (https://…).');
      return;
    }
    setBusy('url');
    setMessage('');
    const response = await fetch(`/api/admin/product-models/${productId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modelUrl: value || null }),
    }).catch(() => null);
    setBusy('');
    if (!response?.ok) {
      setMessage('No se pudo guardar el enlace.');
      return;
    }
    setMessage(value ? 'Enlace guardado.' : 'Enlace quitado.');
    await load();
  }

  async function upload(file: File) {
    if (!isAllowedModelFile(file.name)) {
      setMessage('Formato no admitido. Usa .3mf, .stl, .step u .obj.');
      return;
    }
    setBusy('archivo');
    setMessage(`Subiendo ${file.name}…`);
    try {
      const prepare = await fetch(`/api/admin/product-models/${productId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name }),
      });
      const target = await prepare.json();
      if (!prepare.ok) throw new Error(target.error ?? 'No se pudo preparar la subida.');

      const { error } = await createBrowserSupabaseClient()
        .storage.from(MODEL_BUCKET)
        .uploadToSignedUrl(target.path, target.token, file);
      if (error) throw new Error(error.message);

      const confirm = await fetch(`/api/admin/product-models/${productId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: target.path, fileName: file.name }),
      });
      if (!confirm.ok) throw new Error((await confirm.json().catch(() => ({}))).error ?? 'No se pudo registrar.');

      setMessage('Archivo guardado.');
      await load();
    } catch (error) {
      setMessage(`Error: ${(error as Error).message}`);
    } finally {
      setBusy('');
    }
  }

  async function removeFile() {
    setBusy('borrar');
    const response = await fetch(`/api/admin/product-models/${productId}`, {
      method: 'DELETE',
    }).catch(() => null);
    setBusy('');
    setMessage(response?.ok ? 'Archivo quitado.' : 'No se pudo quitar el archivo.');
    await load();
  }

  if (loadError) return <p className="text-xs text-red-500">{loadError}</p>;
  if (!model) return <p className="text-xs opacity-60">Cargando modelo 3D…</p>;

  const site = model.modelUrl ? modelSite(model.modelUrl) : null;
  const is3mf = model.fileName ? fileExtension(model.fileName) === '3mf' : false;
  const hasAnything = Boolean(model.modelUrl || model.hasFile);

  return (
    <div className="flex flex-col gap-2 pt-1">
      <div className="flex flex-wrap gap-2">
        {model.modelUrl && site && (
          <a
            href={model.modelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${button} bg-brand text-white`}
          >
            🧊 {site === 'makerworld' ? 'Abrir en MakerWorld / Bambu Handy' : `Ver modelo en ${SITE_LABELS[site]}`}
          </a>
        )}
        {model.hasFile && is3mf && model.openUrl && (
          <a href={bambuStudioLink(model.openUrl)} className={`${button} bg-brand text-white`}>
            🖥️ Abrir en Bambu Studio
          </a>
        )}
        {model.hasFile && model.fileUrl && (
          <a href={model.fileUrl} className={`${button} border border-current/20`}>
            ⬇️ Descargar {model.fileName}
          </a>
        )}
        {!hasAnything &&
          modelSearchLinks(productName).map((link) => (
            <a
              key={link.label}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`${button} border border-current/20`}
            >
              🔎 Buscar en {link.label}
            </a>
          ))}
        <button type="button" onClick={() => setEditing(!editing)} className={`${button} underline underline-offset-2`}>
          {editing ? 'Cerrar' : hasAnything ? 'Editar modelo' : 'Guardar modelo'}
        </button>
      </div>

      {editing && (
        <div className="flex flex-col gap-2 rounded-xl border border-current/15 p-3 text-sm">
          <label htmlFor={`url-${productId}`} className="text-xs font-semibold">
            Enlace del modelo (MakerWorld, Cults3D…)
          </label>
          <div className="flex gap-2">
            <input
              id={`url-${productId}`}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://makerworld.com/…"
              className="min-w-0 flex-1 rounded-full border border-current/20 bg-transparent px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={saveUrl}
              disabled={Boolean(busy)}
              className={`${button} bg-brand text-white disabled:opacity-60`}
            >
              {busy === 'url' ? 'Guardando…' : 'Guardar'}
            </button>
          </div>

          <label className="text-xs font-semibold">Archivo propio (.3mf, .stl, .step, .obj)</label>
          <input
            type="file"
            accept=".3mf,.stl,.step,.stp,.obj"
            disabled={Boolean(busy)}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload(file);
              e.target.value = '';
            }}
            className="text-xs"
          />
          <p className="text-xs opacity-70">
            Usa .3mf para poder abrirlo con un toque en Bambu Studio. Bambu Handy sólo imprime modelos de MakerWorld.
          </p>
          {model.hasFile && (
            <button
              type="button"
              onClick={removeFile}
              disabled={Boolean(busy)}
              className="self-start text-xs text-red-500 underline underline-offset-2"
            >
              Quitar archivo
            </button>
          )}
        </div>
      )}

      {message && <p className="text-xs opacity-80">{message}</p>}
    </div>
  );
}
