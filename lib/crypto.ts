import crypto from 'node:crypto';

/**
 * AES-256-GCM for PAN / Aadhaar / bank account numbers.
 * Key is 32 raw bytes, base64-encoded in FIELD_ENCRYPTION_KEY.
 * Format on disk: v1:<iv-b64>:<tag-b64>:<ciphertext-b64>
 * The version prefix is what lets us rotate keys later without a big-bang migration.
 */
const ALGO = 'aes-256-gcm';
const VERSION = 'v1';

function key(): Buffer {
  const raw = process.env.FIELD_ENCRYPTION_KEY;
  if (!raw) throw new Error('FIELD_ENCRYPTION_KEY is not set');
  const buf = Buffer.from(raw, 'base64');
  if (buf.length !== 32) throw new Error('FIELD_ENCRYPTION_KEY must decode to 32 bytes');
  return buf;
}

export function encryptField(plain: string | null | undefined): string | null {
  if (plain == null || plain === '') return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, key(), iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString('base64'), tag.toString('base64'), enc.toString('base64')].join(':');
}

export function decryptField(stored: string | null | undefined): string | null {
  if (!stored) return null;
  const [version, ivB64, tagB64, dataB64] = stored.split(':');
  if (version !== VERSION) throw new Error(`Unsupported ciphertext version: ${version}`);
  const decipher = crypto.createDecipheriv(ALGO, key(), Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]).toString('utf8');
}

/** For UI display: ABCPV1234D -> XXXXXX234D */
export function maskTail(value: string | null, visible = 4): string {
  if (!value) return '—';
  if (value.length <= visible) return value;
  return 'X'.repeat(value.length - visible) + value.slice(-visible);
}
