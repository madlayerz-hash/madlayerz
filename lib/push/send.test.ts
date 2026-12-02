import { describe, it, expect } from 'vitest';
import webpush from 'web-push';
import { createECDH, randomBytes } from 'crypto';

describe('web-push', () => {
  it('cifra una notificación con claves VAPID generadas (sin red)', () => {
    const vapid = webpush.generateVAPIDKeys();
    const ecdh = createECDH('prime256v1');
    ecdh.generateKeys();
    const details = webpush.generateRequestDetails(
      {
        endpoint: 'https://fcm.googleapis.com/fcm/send/prueba',
        keys: { p256dh: ecdh.getPublicKey('base64url'), auth: randomBytes(16).toString('base64url') },
      },
      JSON.stringify({ title: 'Hola' }),
      { vapidDetails: { subject: 'mailto:madlayerz@gmail.com', publicKey: vapid.publicKey, privateKey: vapid.privateKey } }
    );
    expect(details.method).toBe('POST');
    expect(details.headers.Authorization).toMatch(/^vapid t=/);
    expect(details.body).toBeTruthy();
  });
});
