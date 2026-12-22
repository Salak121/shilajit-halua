import { ORDER_PURCHASE_CURRENCY } from './orderTrackingContract';

export const META_PIXEL_ID_DEFAULT = '1477036234593977';
export const META_CAPI_API_VERSION_DEFAULT = 'v23.0';
export const META_PURCHASE_CURRENCY = ORDER_PURCHASE_CURRENCY;

const META_GRAPH_ORIGIN = 'https://graph.facebook.com';
const FALLBACK_SITE_URL = 'https://shilajit-halua.mabusalak15.workers.dev/';
const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_TIMEOUT_MS = 5_000;
const DEFAULT_RETRY_DELAYS_MS = [500, 1_500] as const;

export interface MetaCapiEnv {
  readonly META_PIXEL_ID?: string;
  readonly META_CAPI_ACCESS_TOKEN?: string;
  readonly META_CAPI_API_VERSION?: string;
}

export interface MetaCapiConfig {
  readonly pixelId: string;
  readonly accessToken: string;
  readonly apiVersion: string;
}

export type MetaCapiConfigResult =
  | { ok: true; config: MetaCapiConfig }
  | {
      ok: false;
      reason: 'missing_access_token' | 'invalid_access_token' | 'invalid_pixel_id' | 'invalid_api_version';
    };

export const resolveMetaCapiConfig = (env: MetaCapiEnv): MetaCapiConfigResult => {
  const accessToken = typeof env.META_CAPI_ACCESS_TOKEN === 'string' ? env.META_CAPI_ACCESS_TOKEN.trim() : '';
  if (!accessToken) return { ok: false, reason: 'missing_access_token' };
  if (!/^\S+$/.test(accessToken)) return { ok: false, reason: 'invalid_access_token' };

  const pixelId = typeof env.META_PIXEL_ID === 'string' && env.META_PIXEL_ID.trim()
    ? env.META_PIXEL_ID.trim()
    : META_PIXEL_ID_DEFAULT;
  if (!/^\d{5,20}$/.test(pixelId)) return { ok: false, reason: 'invalid_pixel_id' };

  const apiVersion = typeof env.META_CAPI_API_VERSION === 'string' && env.META_CAPI_API_VERSION.trim()
    ? env.META_CAPI_API_VERSION.trim()
    : META_CAPI_API_VERSION_DEFAULT;
  if (!/^v\d{1,3}\.\d{1,2}$/.test(apiVersion)) return { ok: false, reason: 'invalid_api_version' };

  return { ok: true, config: { pixelId, accessToken, apiVersion } };
};

export const getMetaEventsEndpoint = (config: MetaCapiConfig): string =>
  `${META_GRAPH_ORIGIN}/${config.apiVersion}/${config.pixelId}/events`;

export interface MetaUserData {
  em?: string[];
  ph?: string[];
  client_ip_address?: string;
  client_user_agent?: string;
  fbc?: string;
  fbp?: string;
}

export interface MetaPurchaseEvent {
  event_name: 'Purchase';
  event_time: number;
  event_id: string;
  action_source: 'website';
  event_source_url: string;
  user_data: MetaUserData;
  custom_data: {
    value: number;
    currency: typeof META_PURCHASE_CURRENCY;
    order_id: string;
  };
}

export interface MetaPurchaseEventInput {
  orderNumber: string;
  total: number;
  phone?: string | null;
  email?: string | null;
  eventTime: number;
  requestUrl: string;
  referer?: string | null;
  cookieHeader?: string | null;
  clientIpAddress?: string | null;
  clientUserAgent?: string | null;
}

export const normalizePhoneForMeta = (value: string | null | undefined): string | null => {
  if (typeof value !== 'string') return null;
  const digits = value.replace(/\D/g, '');
  let normalized = digits;
  if (/^01[3-9]\d{8}$/.test(digits)) normalized = `88${digits}`;
  if (!/^8801[3-9]\d{8}$/.test(normalized)) return null;
  return normalized;
};

export const normalizeEmailForMeta = (value: string | null | undefined): string | null => {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (normalized.length === 0 || normalized.length > 254) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return null;
  return normalized;
};

export const sha256Hex = async (value: string): Promise<string> => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
};

export const readCookieValue = (
  cookieHeader: string | null | undefined,
  name: string,
): string | undefined => {
  if (typeof cookieHeader !== 'string' || !cookieHeader) return undefined;
  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() !== name) continue;
    let value = part.slice(separator + 1).trim();
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }
    try {
      value = decodeURIComponent(value);
    } catch {
      return undefined;
    }
    return value || undefined;
  }
  return undefined;
};

const normalizeBrowserId = (value: string | undefined): string | undefined => {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (trimmed.length > 512 || !/^fb\.\d+\.\d+\.\S+$/.test(trimmed)) return undefined;
  return trimmed;
};

const normalizeClientIp = (value: string | null | undefined): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const ip = value.trim();
  if (!ip || ip.length > 64 || ip === 'unknown') return undefined;
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(ip)) {
    return ip.split('.').every((part) => Number(part) <= 255) ? ip : undefined;
  }
  if (/^[0-9a-fA-F:.]+$/.test(ip) && ip.includes(':')) return ip;
  return undefined;
};

const normalizeUserAgent = (value: string | null | undefined): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().slice(0, 512);
  return trimmed || undefined;
};

export const resolveEventSourceUrl = (
  referer: string | null | undefined,
  requestUrl: string | null | undefined,
): string => {
  let fallback = FALLBACK_SITE_URL;
  try {
    if (requestUrl) {
      const current = new URL(requestUrl);
      if (current.protocol === 'https:' || current.protocol === 'http:') {
        fallback = `${current.origin}/`;
      }
    }
    if (!referer) return fallback;
    const source = new URL(referer);
    if (source.protocol !== 'https:' && source.protocol !== 'http:') return fallback;
    if (source.origin !== new URL(fallback).origin) return fallback;
    source.hash = '';
    const href = source.href;
    return href.length <= 2_048 ? href : fallback;
  } catch {
    return fallback;
  }
};

export const buildMetaPurchaseEvent = async (
  input: MetaPurchaseEventInput,
): Promise<MetaPurchaseEvent> => {
  const orderNumber = input.orderNumber.trim();
  if (!orderNumber) throw new Error('Missing order number for Meta CAPI');
  if (!Number.isFinite(input.total) || input.total < 0) {
    throw new Error('Invalid order total for Meta CAPI');
  }
  if (!Number.isInteger(input.eventTime) || input.eventTime <= 0) {
    throw new Error('Invalid event time for Meta CAPI');
  }

  const normalizedPhone = normalizePhoneForMeta(input.phone);
  const normalizedEmail = normalizeEmailForMeta(input.email);
  const clientIpAddress = normalizeClientIp(input.clientIpAddress);
  const clientUserAgent = normalizeUserAgent(input.clientUserAgent);
  const fbc = normalizeBrowserId(readCookieValue(input.cookieHeader, '_fbc'));
  const fbp = normalizeBrowserId(readCookieValue(input.cookieHeader, '_fbp'));

  const userData: MetaUserData = {};
  if (normalizedPhone) userData.ph = [await sha256Hex(normalizedPhone)];
  if (normalizedEmail) userData.em = [await sha256Hex(normalizedEmail)];
  if (clientIpAddress) userData.client_ip_address = clientIpAddress;
  if (clientUserAgent) userData.client_user_agent = clientUserAgent;
  if (fbc) userData.fbc = fbc;
  if (fbp) userData.fbp = fbp;

  return {
    event_name: 'Purchase',
    event_time: input.eventTime,
    event_id: orderNumber,
    action_source: 'website',
    event_source_url: resolveEventSourceUrl(input.referer, input.requestUrl),
    user_data: userData,
    custom_data: {
      value: input.total,
      currency: META_PURCHASE_CURRENCY,
      order_id: orderNumber,
    },
  };
};

export interface MetaCapiLogger {
  warn(message: string, details?: Record<string, unknown>): void;
  error(message: string, details?: Record<string, unknown>): void;
}

const defaultLogger: MetaCapiLogger = {
  warn: (message, details) => {
    if (details === undefined) console.warn(message);
    else console.warn(message, details);
  },
  error: (message, details) => {
    if (details === undefined) console.error(message);
    else console.error(message, details);
  },
};

export interface MetaCapiSendOptions {
  config: MetaCapiConfig;
  event: MetaPurchaseEvent;
  fetchImpl?: MetaCapiFetch;
  sleep?: (delayMs: number) => Promise<void>;
  timeoutMs?: number;
  maxAttempts?: number;
  retryDelaysMs?: readonly number[];
}

export type MetaCapiFetch = (url: string, init: RequestInit) => Promise<Response>;

export interface MetaCapiSendResult {
  ok: boolean;
  attempts: number;
  status?: number;
  errorCode?: string;
  retryable: boolean;
  eventsReceived?: number;
}

interface AttemptResult {
  ok: boolean;
  status?: number;
  errorCode?: string;
  retryable: boolean;
  eventsReceived?: number;
}

const wait = (delayMs: number) => new Promise<void>((resolve) => setTimeout(resolve, delayMs));

const isRetryableStatus = (status: number) => status === 408 || status === 425 || status === 429 || status >= 500;

const readResponseJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const readMetaError = (payload: unknown): { code?: string; transient: boolean } => {
  if (!payload || typeof payload !== 'object') return { transient: false };
  const error = (payload as { error?: unknown }).error;
  if (!error || typeof error !== 'object') return { transient: false };
  const record = error as Record<string, unknown>;
  const rawCode = record.code ?? record.error_subcode;
  const code = typeof rawCode === 'number' || typeof rawCode === 'string'
    ? String(rawCode).slice(0, 32)
    : undefined;
  return { code, transient: record.is_transient === true };
};

const requestMetaOnce = async (
  options: MetaCapiSendOptions,
  timeoutMs: number,
): Promise<AttemptResult> => {
  const fetchImpl = options.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(getMetaEventsEndpoint(options.config), {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        data: [options.event],
        access_token: options.config.accessToken,
      }),
      signal: controller.signal,
    });
    const payload = await readResponseJson(response);
    if (response.ok) {
      const eventsReceived = payload && typeof payload === 'object'
        ? (payload as { events_received?: unknown }).events_received
        : undefined;
      return {
        ok: true,
        status: response.status,
        retryable: false,
        eventsReceived: typeof eventsReceived === 'number' ? eventsReceived : undefined,
      };
    }
    const metaError = readMetaError(payload);
    return {
      ok: false,
      status: response.status,
      errorCode: metaError.code,
      retryable: isRetryableStatus(response.status) || metaError.transient,
    };
  } catch {
    return {
      ok: false,
      errorCode: controller.signal.aborted ? 'timeout' : 'network_error',
      retryable: true,
    };
  } finally {
    clearTimeout(timer);
  }
};

export const sendMetaPurchaseEvent = async (options: MetaCapiSendOptions): Promise<MetaCapiSendResult> => {
  const maxAttempts = Math.max(1, Math.floor(options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS));
  const timeoutMs = Math.max(1, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const sleep = options.sleep ?? wait;
  const retryDelays = options.retryDelaysMs ?? DEFAULT_RETRY_DELAYS_MS;
  let attempts = 0;
  let last: AttemptResult = { ok: false, retryable: true };

  while (attempts < maxAttempts) {
    attempts += 1;
    last = await requestMetaOnce(options, timeoutMs);
    if (last.ok || !last.retryable || attempts >= maxAttempts) break;
    const delay = retryDelays[Math.min(attempts - 1, retryDelays.length - 1)] ?? 0;
    await sleep(delay);
  }

  return {
    ok: last.ok,
    attempts,
    status: last.status,
    errorCode: last.errorCode,
    retryable: last.retryable,
    eventsReceived: last.eventsReceived,
  };
};

export interface MetaPurchaseDeliveryInput {
  orderNumber: string;
  total: number;
  phone?: string | null;
  email?: string | null;
  eventTime?: number;
  requestUrl: string;
  referer?: string | null;
  cookieHeader?: string | null;
  clientIpAddress?: string | null;
  clientUserAgent?: string | null;
}

export interface DeliverMetaPurchaseOptions {
  env: MetaCapiEnv;
  input: MetaPurchaseDeliveryInput;
  fetchImpl?: MetaCapiFetch;
  sleep?: (delayMs: number) => Promise<void>;
  timeoutMs?: number;
  maxAttempts?: number;
  retryDelaysMs?: readonly number[];
  now?: () => number;
  logger?: MetaCapiLogger;
}

export interface MetaPurchaseOutcome {
  delivered: boolean;
  skipped: boolean;
  reason?: string;
  attempts: number;
  httpStatus?: number;
  errorCode?: string;
  retryable?: boolean;
  eventsReceived?: number;
}

export const deliverMetaPurchase = async (
  options: DeliverMetaPurchaseOptions,
): Promise<MetaPurchaseOutcome> => {
  const logger = options.logger ?? defaultLogger;
  const configResult = resolveMetaCapiConfig(options.env);
  if (!configResult.ok) {
    logger.warn('Meta CAPI Purchase tracking skipped', { reason: configResult.reason });
    return { delivered: false, skipped: true, reason: configResult.reason, attempts: 0 };
  }

  try {
    const now = options.now ?? Date.now;
    const eventTime = typeof options.input.eventTime === 'number'
      && Number.isInteger(options.input.eventTime)
      && options.input.eventTime > 0
      ? options.input.eventTime
      : Math.floor(now() / 1_000);
    const event = await buildMetaPurchaseEvent({ ...options.input, eventTime });
    const result = await sendMetaPurchaseEvent({
      config: configResult.config,
      event,
      fetchImpl: options.fetchImpl,
      sleep: options.sleep,
      timeoutMs: options.timeoutMs,
      maxAttempts: options.maxAttempts,
      retryDelaysMs: options.retryDelaysMs,
    });
    if (result.ok) {
      return {
        delivered: true,
        skipped: false,
        attempts: result.attempts,
        httpStatus: result.status,
        eventsReceived: result.eventsReceived,
      };
    }

    logger.error('Meta CAPI Purchase delivery failed', {
      eventId: event.event_id,
      attempts: result.attempts,
      httpStatus: result.status,
      errorCode: result.errorCode ?? 'unknown_error',
      retryable: result.retryable,
    });
    return {
      delivered: false,
      skipped: false,
      attempts: result.attempts,
      httpStatus: result.status,
      errorCode: result.errorCode ?? 'unknown_error',
      retryable: result.retryable,
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'unknown_error';
    logger.error('Meta CAPI Purchase could not be prepared', { reason });
    return {
      delivered: false,
      skipped: false,
      reason,
      attempts: 0,
      errorCode: 'invalid_event',
      retryable: false,
    };
  }
};
