import { describe, it, expect } from 'vitest';
import webpush from 'web-push';
import { checkVapidKeys } from './vapid-check';

describe('checkVapidKeys', () => {
  const a = webpush.generateVAPIDKeys();
  const b = webpush.generateVAPIDKeys();

  it('acepta un par correcto', () => {
    expect(checkVapidKeys(a.publicKey, a.privateKey)).toBeNull();
    expect(checkVapidKeys(` ${a.publicKey}\n`, a.privateKey)).toBeNull();
  });

  it('detecta claves faltantes, cruzadas o de pares distintos', () => {
    expect(checkVapidKeys(undefined, a.privateKey)).toBe('falta');
    expect(checkVapidKeys(a.privateKey, a.publicKey)).toBe('publica-invalida');
    expect(checkVapidKeys(a.publicKey, a.publicKey)).toBe('privada-invalida');
    expect(checkVapidKeys(a.publicKey, b.privateKey)).toBe('no-forman-par');
  });
});
