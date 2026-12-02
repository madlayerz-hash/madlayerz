import { createECDH } from 'crypto';

function decode(base64url: string): Buffer | null {
  if (!/^[A-Za-z0-9_-]+=*$/.test(base64url)) return null;
  try {
    return Buffer.from(base64url, 'base64url');
  } catch {
    return null;
  }
}

export type VapidProblem = 'falta' | 'publica-invalida' | 'privada-invalida' | 'no-forman-par' | null;

/**
 * Revisa que las claves VAPID tengan el formato correcto y sean pareja.
 * La pública son 65 bytes que empiezan con 0x04 (≈87 caracteres, empieza con
 * «B»); la privada son 32 bytes (≈43 caracteres).
 */
export function checkVapidKeys(publicKey?: string, privateKey?: string): VapidProblem {
  if (!publicKey || !privateKey) return 'falta';

  const pub = decode(publicKey.trim());
  if (!pub || pub.length !== 65 || pub[0] !== 0x04) return 'publica-invalida';

  const priv = decode(privateKey.trim());
  if (!priv || priv.length !== 32) return 'privada-invalida';

  try {
    const ecdh = createECDH('prime256v1');
    ecdh.setPrivateKey(priv);
    if (!ecdh.getPublicKey().equals(pub)) return 'no-forman-par';
  } catch {
    return 'privada-invalida';
  }
  return null;
}

export const VAPID_PROBLEM_TEXT: Record<Exclude<VapidProblem, null>, string> = {
  falta: 'Falta una de las dos claves VAPID.',
  'publica-invalida':
    'VAPID_PUBLIC_KEY no tiene el formato de una clave pública (debe medir unos 87 caracteres y empezar con «B»). Puede que esté pegada la privada.',
  'privada-invalida': 'VAPID_PRIVATE_KEY no tiene el formato de una clave privada (unos 43 caracteres).',
  'no-forman-par': 'Las dos claves VAPID son válidas, pero no son pareja: vienen de generaciones distintas.',
};
