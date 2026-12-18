const LEGACY_PBKDF2_ITERATIONS = 210_000;
const ENVELOPE_VERSION = 2;
const ADDITIONAL_DATA = new TextEncoder().encode('shilajit-halua-order-v2');
const LEGACY_ADDITIONAL_DATA = new TextEncoder().encode('shilajit-halua-order-v1');

interface OrderEnvelope {
  v: number;
  alg: 'AES-256-GCM';
  kdf: 'PBKDF2-SHA256' | 'HKDF-SHA256';
  iterations?: number;
  salt: string;
  iv: string;
  data: string;
}

const bytesToBase64 = (bytes: Uint8Array): string => {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
};

const base64ToBytes = (value: string): Uint8Array<ArrayBuffer> => {
  const binary = atob(value);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const deriveLegacyKey = async (passphrase: string, salt: Uint8Array<ArrayBuffer>, iterations: number) => {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase.trim()),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
};

const deriveKey = async (secret: string, salt: Uint8Array<ArrayBuffer>) => {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret.trim()),
    'HKDF',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt, info: ADDITIONAL_DATA },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
};

export const encryptOrderPayload = async (payload: unknown, passphrase: string): Promise<string> => {
  if (!passphrase.trim()) throw new Error('Missing encryption passphrase');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: ADDITIONAL_DATA },
    key,
    plaintext,
  );
  const envelope: OrderEnvelope = {
    v: ENVELOPE_VERSION,
    alg: 'AES-256-GCM',
    kdf: 'HKDF-SHA256',
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(ciphertext)),
  };
  return JSON.stringify(envelope);
};

export const decryptOrderPayload = async <T = unknown>(
  encryptedPayload: string,
  passphrase: string,
): Promise<T> => {
  if (!passphrase.trim()) throw new Error('Missing encryption passphrase');
  let envelope: OrderEnvelope;
  try {
    envelope = JSON.parse(encryptedPayload) as OrderEnvelope;
  } catch {
    throw new Error('Invalid encrypted order payload');
  }
  const isLegacy = envelope?.v === 1 && envelope.kdf === 'PBKDF2-SHA256';
  const isCurrent = envelope?.v === ENVELOPE_VERSION && envelope.kdf === 'HKDF-SHA256';
  if (
    !envelope ||
    envelope.alg !== 'AES-256-GCM' ||
    (!isLegacy && !isCurrent) ||
    (isLegacy &&
      (!Number.isInteger(envelope.iterations) ||
        Number(envelope.iterations) < 100_000 ||
        Number(envelope.iterations) > 2_000_000))
  ) {
    throw new Error('Unsupported encrypted order payload');
  }
  const salt = base64ToBytes(envelope.salt);
  const iv = base64ToBytes(envelope.iv);
  const data = base64ToBytes(envelope.data);
  const key = isLegacy
    ? await deriveLegacyKey(passphrase, salt, Number(envelope.iterations))
    : await deriveKey(passphrase, salt);
  const plaintext = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv,
      additionalData: isLegacy ? LEGACY_ADDITIONAL_DATA : ADDITIONAL_DATA,
    },
    key,
    data,
  );
  return JSON.parse(new TextDecoder().decode(plaintext)) as T;
};
