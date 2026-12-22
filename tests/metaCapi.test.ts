import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import {
  buildMetaPurchaseEvent,
  deliverMetaPurchase,
  getMetaEventsEndpoint,
  normalizeEmailForMeta,
  normalizePhoneForMeta,
  readCookieValue,
  resolveEventSourceUrl,
  resolveMetaCapiConfig,
  sendMetaPurchaseEvent,
  sha256Hex,
  type MetaCapiConfig,
  type MetaPurchaseEvent,
} from '../src/lib/metaCapi';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

const config: MetaCapiConfig = {
  pixelId: '1477036234593977',
  accessToken: 'meta-access-token-for-tests',
  apiVersion: 'v23.0',
};

const purchaseEvent: MetaPurchaseEvent = {
  event_name: 'Purchase',
  event_time: 1767225600,
  event_id: 'SH-20261219-0001',
  action_source: 'website',
  event_source_url: 'https://shilajit-halua.mabusalak15.workers.dev/',
  user_data: {
    ph: ['hashed-phone'],
    client_ip_address: '203.0.113.10',
    client_user_agent: 'Mozilla/5.0 Test',
  },
  custom_data: {
    value: 1010,
    currency: 'BDT',
    order_id: 'SH-20261219-0001',
  },
};

const metaResponse = (status = 200, payload: unknown = { events_received: 1, messages: [] }) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' },
  });

const metaInput = {
  orderNumber: 'SH-20261219-0001',
  total: 1010,
  phone: '01712345678',
  email: ' Buyer@Example.COM ',
  eventTime: 1767225600,
  requestUrl: 'https://shilajit-halua.mabusalak15.workers.dev/api/order',
  referer: 'https://shilajit-halua.mabusalak15.workers.dev/?utm_source=test#order',
  cookieHeader: '_fbp=fb.1.1767225600000.1234567890; _fbc=fb.1.1767225600000.IwAR123',
  clientIpAddress: '203.0.113.10',
  clientUserAgent: 'Mozilla/5.0 Test',
};

describe('Meta CAPI configuration', () => {
  it('uses the production defaults and validates overrides', () => {
    expect(resolveMetaCapiConfig({})).toEqual({ ok: false, reason: 'missing_access_token' });
    expect(resolveMetaCapiConfig({ META_CAPI_ACCESS_TOKEN: 'token with spaces' })).toEqual({
      ok: false,
      reason: 'invalid_access_token',
    });
    expect(resolveMetaCapiConfig({ META_CAPI_ACCESS_TOKEN: 'token', META_PIXEL_ID: 'abc' })).toEqual({
      ok: false,
      reason: 'invalid_pixel_id',
    });
    expect(
      resolveMetaCapiConfig({ META_CAPI_ACCESS_TOKEN: 'token', META_CAPI_API_VERSION: '23.0' }),
    ).toEqual({ ok: false, reason: 'invalid_api_version' });

    expect(resolveMetaCapiConfig({ META_CAPI_ACCESS_TOKEN: 'token' })).toEqual({
      ok: true,
      config: { ...config, accessToken: 'token' },
    });
    expect(
      resolveMetaCapiConfig({
        META_CAPI_ACCESS_TOKEN: 'token',
        META_PIXEL_ID: '123456789',
        META_CAPI_API_VERSION: 'v24.0',
      }),
    ).toEqual({
      ok: true,
      config: { pixelId: '123456789', accessToken: 'token', apiVersion: 'v24.0' },
    });
  });
});

describe('Meta CAPI event preparation', () => {
  it('normalizes and hashes identifiers, cookies, IP, and the source URL', async () => {
    expect(normalizePhoneForMeta('01712345678')).toBe('8801712345678');
    expect(normalizePhoneForMeta('+880 1712-345678')).toBe('8801712345678');
    expect(normalizePhoneForMeta('12345')).toBeNull();
    expect(normalizeEmailForMeta(' Buyer@Example.COM ')).toBe('buyer@example.com');
    expect(normalizeEmailForMeta('not-an-email')).toBeNull();
    expect(readCookieValue('a=1; _fbp=fb.1.2.3; _fbc=fb.1.2.Click', '_fbp')).toBe('fb.1.2.3');
    expect(readCookieValue(undefined, '_fbp')).toBeUndefined();
    expect(await sha256Hex('8801712345678')).toBe(sha256('8801712345678'));

    const event = await buildMetaPurchaseEvent(metaInput);
    expect(event).toEqual({
      event_name: 'Purchase',
      event_time: 1767225600,
      event_id: 'SH-20261219-0001',
      action_source: 'website',
      event_source_url: 'https://shilajit-halua.mabusalak15.workers.dev/?utm_source=test',
      user_data: {
        ph: [sha256('8801712345678')],
        em: [sha256('buyer@example.com')],
        client_ip_address: '203.0.113.10',
        client_user_agent: 'Mozilla/5.0 Test',
        fbc: 'fb.1.1767225600000.IwAR123',
        fbp: 'fb.1.1767225600000.1234567890',
      },
      custom_data: {
        value: 1010,
        currency: 'BDT',
        order_id: 'SH-20261219-0001',
      },
    });
    expect(JSON.stringify(event)).not.toContain('01712345678');
    expect(JSON.stringify(event)).not.toContain('buyer@example.com');
  });

  it('falls back to the site root for missing or cross-origin referrers', () => {
    const requestUrl = 'https://shilajit-halua.mabusalak15.workers.dev/api/order';
    expect(resolveEventSourceUrl('https://evil.example/page', requestUrl)).toBe(
      'https://shilajit-halua.mabusalak15.workers.dev/',
    );
    expect(resolveEventSourceUrl(null, requestUrl)).toBe(
      'https://shilajit-halua.mabusalak15.workers.dev/',
    );
  });
});

describe('Meta CAPI delivery', () => {
  it('posts the Purchase event to the configured Graph endpoint without putting the token in the URL', async () => {
    const fetchImpl = vi.fn(async (_url: string, _init: RequestInit) => metaResponse());
    const result = await sendMetaPurchaseEvent({ config, event: purchaseEvent, fetchImpl });

    expect(result).toMatchObject({ ok: true, attempts: 1, status: 200, eventsReceived: 1 });
    expect(getMetaEventsEndpoint(config)).toBe(
      'https://graph.facebook.com/v23.0/1477036234593977/events',
    );
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://graph.facebook.com/v23.0/1477036234593977/events');
    expect(url).not.toContain(config.accessToken);
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({
      accept: 'application/json',
      'content-type': 'application/json',
    });
    expect(JSON.parse(String(init.body))).toEqual({
      data: [purchaseEvent],
      access_token: config.accessToken,
    });
  });

  it('retries transient failures with the identical event and event_id', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(metaResponse(500, { error: { code: 2 } }))
      .mockRejectedValueOnce(new TypeError('network unavailable'))
      .mockResolvedValueOnce(metaResponse());
    const sleep = vi.fn(async () => undefined);

    const result = await sendMetaPurchaseEvent({
      config,
      event: purchaseEvent,
      fetchImpl,
      sleep,
      retryDelaysMs: [100, 250],
    });

    expect(result).toMatchObject({ ok: true, attempts: 3, status: 200, eventsReceived: 1 });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls).toEqual([[100], [250]]);
    const bodies = fetchImpl.mock.calls.map(([, init]) => String((init as RequestInit).body));
    expect(new Set(bodies).size).toBe(1);
    expect(JSON.parse(bodies[0]).data[0].event_id).toBe(purchaseEvent.event_id);
  });

  it('does not retry non-transient Meta errors', async () => {
    const fetchImpl = vi.fn(async () => metaResponse(401, { error: { code: 190 } }));
    const sleep = vi.fn(async () => undefined);

    const result = await sendMetaPurchaseEvent({ config, event: purchaseEvent, fetchImpl, sleep });

    expect(result).toMatchObject({
      ok: false,
      attempts: 1,
      status: 401,
      errorCode: '190',
      retryable: false,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });

  it('times out and retries stalled requests', async () => {
    const fetchImpl = vi.fn((_url: string, init: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        const abort = () => reject(new DOMException('Aborted', 'AbortError'));
        if (init.signal?.aborted) abort();
        else init.signal?.addEventListener('abort', abort, { once: true });
      }),
    );
    const sleep = vi.fn(async () => undefined);

    const result = await sendMetaPurchaseEvent({
      config,
      event: purchaseEvent,
      fetchImpl,
      timeoutMs: 5,
      maxAttempts: 2,
      retryDelaysMs: [0],
      sleep,
    });

    expect(result).toMatchObject({
      ok: false,
      attempts: 2,
      errorCode: 'timeout',
      retryable: true,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('skips gracefully when the Meta access token is not configured', async () => {
    const fetchImpl = vi.fn(async () => metaResponse());
    const logger = { warn: vi.fn(), error: vi.fn() };

    const result = await deliverMetaPurchase({
      env: {},
      input: metaInput,
      fetchImpl,
      logger,
    });

    expect(result).toEqual({
      delivered: false,
      skipped: true,
      reason: 'missing_access_token',
      attempts: 0,
    });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalledWith('Meta CAPI Purchase tracking skipped', {
      reason: 'missing_access_token',
    });
    expect(logger.error).not.toHaveBeenCalled();
  });

  it('logs only safe failure metadata and never customer data or the token', async () => {
    const secretToken = 'secret-meta-token-value';
    const fetchImpl = vi.fn(async () => metaResponse(500, { error: { code: 2 } }));
    const logger = { warn: vi.fn(), error: vi.fn() };

    const result = await deliverMetaPurchase({
      env: {
        META_CAPI_ACCESS_TOKEN: secretToken,
        META_PIXEL_ID: config.pixelId,
        META_CAPI_API_VERSION: config.apiVersion,
      },
      input: {
        ...metaInput,
        phone: '01712345678',
        email: 'buyer@example.com',
        clientIpAddress: '203.0.113.10',
        clientUserAgent: 'Mozilla/5.0 SensitiveAgent',
        referer: 'https://shilajit-halua.mabusalak15.workers.dev/?utm_source=test',
      },
      fetchImpl,
      sleep: vi.fn(async () => undefined),
      logger,
    });

    expect(result).toMatchObject({
      delivered: false,
      skipped: false,
      attempts: 3,
      httpStatus: 500,
      errorCode: '2',
    });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(logger.error).toHaveBeenCalledWith('Meta CAPI Purchase delivery failed', {
      eventId: metaInput.orderNumber,
      attempts: 3,
      httpStatus: 500,
      errorCode: '2',
      retryable: true,
    });
    const logged = JSON.stringify([logger.warn.mock.calls, logger.error.mock.calls]);
    for (const sensitive of [
      secretToken,
      '01712345678',
      '8801712345678',
      'buyer@example.com',
      '203.0.113.10',
      'SensitiveAgent',
      'fb.1.1767225600000.1234567890',
      'fb.1.1767225600000.IwAR123',
    ]) {
      expect(logged).not.toContain(sensitive);
    }
  });

  it('sends after the order is saved without exposing customer data to logs', async () => {
    const fetchImpl = vi.fn(async () => metaResponse());
    const logger = { warn: vi.fn(), error: vi.fn() };

    const result = await deliverMetaPurchase({
      env: { META_CAPI_ACCESS_TOKEN: 'test-token' },
      input: metaInput,
      fetchImpl,
      logger,
    });

    expect(result).toMatchObject({ delivered: true, skipped: false, attempts: 1 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(logger.warn).not.toHaveBeenCalled();
    expect(logger.error).not.toHaveBeenCalled();
  });
});
