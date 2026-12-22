import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildOrderSuccessDataLayerEvent } from '../src/lib/orderTrackingContract';

const mocks = vi.hoisted(() => ({
  env: {} as Record<string, unknown>,
  pending: [] as Promise<unknown>[],
  waitUntil: vi.fn(),
  createClient: vi.fn(),
  sanityFetch: vi.fn(),
  sanityCreate: vi.fn(),
  metaFetch: vi.fn(),
}));

vi.mock('cloudflare:workers', () => ({
  env: mocks.env,
  waitUntil: mocks.waitUntil,
}));

vi.mock('@sanity/client', () => ({
  createClient: mocks.createClient,
}));

import { POST } from '../src/pages/api/order';

const TEST_IP = '203.0.113.10';
const TEST_UA = 'Mozilla/5.0 Test Agent';
const TEST_REFERER = 'https://shilajit-halua.mabusalak15.workers.dev/?utm_source=test';
const TEST_FBC = 'fb.1.1767225600000.IwAR123';
const TEST_FBP = 'fb.1.1767225600000.1234567890';
const TEST_META_TOKEN = 'test-meta-access-token';
const TEST_PHONE = '01712345678';
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

const ORDER_CONFIG = {
  packs: [{ _key: 'pack-1', title: '৫০০ টাকার প্যাক', price: 500 }],
  deliveryAreas: [{ _key: 'dhaka', label: 'ঢাকার ভেতরে', charge: 60 }],
  coupons: [{ code: 'SAVE50', amount: 50, active: true }],
};

const VALID_BODY = {
  name: 'Test Customer',
  phone: TEST_PHONE,
  address: 'House 1, Road 2, Dhanmondi, Dhaka',
  note: 'Test order',
  packKey: 'pack-1',
  deliveryKey: 'dhaka',
  qty: 2,
  couponCode: 'save50',
};

interface OrderResponse {
  ok: boolean;
  orderNumber: string;
  total: number;
  message?: string;
}

interface CapturedPurchaseEvent {
  event_name: string;
  event_time: number;
  event_id: string;
  action_source: string;
  event_source_url: string;
  user_data: Record<string, unknown>;
  custom_data: {
    value: number;
    currency: string;
    order_id: string;
  };
}

const makeRequest = (
  body: Record<string, unknown> = VALID_BODY,
  headers: Record<string, string> = {},
): Request =>
  new Request('https://shilajit-halua.mabusalak15.workers.dev/api/order', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'user-agent': TEST_UA,
      referer: TEST_REFERER,
      cookie: `_fbp=${TEST_FBP}; _fbc=${TEST_FBC}`,
      ...headers,
    },
    body: JSON.stringify(body),
  });

const invokeOrder = async (request: Request): Promise<Response> => {
  const response = await POST({ request, clientAddress: TEST_IP } as Parameters<typeof POST>[0]);
  if (!(response instanceof Response)) throw new Error('Expected an order API response');
  return response;
};

const metaHttpResponse = (
  status = 200,
  payload: unknown = { events_received: 1, messages: [] },
) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' },
  });

const flushWaitUntil = async () => {
  const pending = mocks.pending.splice(0);
  await Promise.allSettled(pending);
};

const warnSpy = vi.spyOn(console, 'warn');
const errorSpy = vi.spyOn(console, 'error');

beforeEach(() => {
  vi.clearAllMocks();
  mocks.pending.length = 0;
  warnSpy.mockReset().mockImplementation(() => {});
  errorSpy.mockReset().mockImplementation(() => {});

  for (const key of Object.keys(mocks.env)) delete mocks.env[key];
  Object.assign(mocks.env, {
    SANITY_WRITE_TOKEN: 'test-sanity-write-token',
    ORDER_ENCRYPTION_KEY: 'test-order-encryption-key',
    ORDER_RATE_LIMITER: { limit: vi.fn().mockResolvedValue({ success: true }) },
    META_PIXEL_ID: '1477036234593977',
    META_CAPI_ACCESS_TOKEN: TEST_META_TOKEN,
    META_CAPI_API_VERSION: 'v23.0',
  });

  mocks.waitUntil.mockImplementation((task: Promise<unknown>) => {
    mocks.pending.push(task);
  });
  mocks.createClient.mockReturnValue({
    fetch: mocks.sanityFetch,
    create: mocks.sanityCreate,
  });
  mocks.sanityFetch.mockImplementation(async (query: string) => {
    if (query.includes('orderSettings')) return ORDER_CONFIG;
    return null;
  });
  mocks.sanityCreate.mockImplementation(async (document: Record<string, unknown>) => document);
  mocks.metaFetch.mockImplementation(async () => metaHttpResponse());
  vi.stubGlobal('fetch', mocks.metaFetch);
});

afterEach(async () => {
  await flushWaitUntil();
  vi.unstubAllGlobals();
});

afterAll(() => {
  warnSpy.mockRestore();
  errorSpy.mockRestore();
});

describe('order API Meta Purchase tracking', () => {
  it('sends one server Purchase after saving, matching the browser dataLayer event', async () => {
    const before = Math.floor(Date.now() / 1_000);
    const response = await invokeOrder(makeRequest());
    const after = Math.floor(Date.now() / 1_000);

    expect(response.status).toBe(200);
    const result = (await response.json()) as OrderResponse;
    expect(result).toEqual({
      ok: true,
      orderNumber: expect.stringMatching(/^SH-\d{8}-\d{4}$/),
      total: 1010,
    });

    expect(mocks.sanityCreate).toHaveBeenCalledTimes(1);
    const savedDocument = mocks.sanityCreate.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(savedDocument._id).toBe(`order-${result.orderNumber}`);
    expect(savedDocument.orderNumber).toBe(result.orderNumber);
    expect(savedDocument.total).toBe(1010);
    expect(savedDocument.couponCode).toBe('SAVE50');
    expect(String(savedDocument.encryptedPayload)).not.toContain(TEST_PHONE);

    await flushWaitUntil();
    expect(mocks.metaFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mocks.metaFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://graph.facebook.com/v23.0/1477036234593977/events');
    expect(url).not.toContain(TEST_META_TOKEN);
    expect(init.method).toBe('POST');

    const payload = JSON.parse(String(init.body)) as {
      access_token: string;
      data: CapturedPurchaseEvent[];
    };
    expect(payload.access_token).toBe(TEST_META_TOKEN);
    expect(payload.data).toHaveLength(1);
    const event = payload.data[0];

    expect(event).toEqual({
      event_name: 'Purchase',
      event_time: expect.any(Number),
      event_id: result.orderNumber,
      action_source: 'website',
      event_source_url: TEST_REFERER,
      user_data: {
        ph: [sha256('8801712345678')],
        client_ip_address: TEST_IP,
        client_user_agent: TEST_UA,
        fbc: TEST_FBC,
        fbp: TEST_FBP,
      },
      custom_data: {
        value: 1010,
        currency: 'BDT',
        order_id: result.orderNumber,
      },
    });
    expect(event.event_time).toBeGreaterThanOrEqual(before);
    expect(event.event_time).toBeLessThanOrEqual(after);

    const browserEvent = buildOrderSuccessDataLayerEvent(result.orderNumber, result.total);
    expect(event.event_id).toBe(browserEvent.event_id);
    expect(event.custom_data.value).toBe(browserEvent.value);
    expect(event.custom_data.currency).toBe(browserEvent.currency);
    expect(event.custom_data.order_id).toBe(browserEvent.transaction_id);
    expect(warnSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('does not schedule Meta tracking until the Sanity save succeeds', async () => {
    let releaseSave!: () => void;
    const saveGate = new Promise<void>((resolve) => {
      releaseSave = resolve;
    });
    mocks.sanityCreate.mockImplementation(async (document: Record<string, unknown>) => {
      await saveGate;
      return document;
    });

    const responsePromise = invokeOrder(makeRequest());
    try {
      await vi.waitFor(() => expect(mocks.sanityCreate).toHaveBeenCalledTimes(1));
      expect(mocks.metaFetch).not.toHaveBeenCalled();
      expect(mocks.waitUntil).not.toHaveBeenCalled();
    } finally {
      releaseSave();
    }

    const response = await responsePromise;
    expect(response.status).toBe(200);
    await flushWaitUntil();
    expect(mocks.metaFetch).toHaveBeenCalledTimes(1);
    const [, init] = mocks.metaFetch.mock.calls[0] as [string, RequestInit];
    const payload = JSON.parse(String(init.body)) as { data: CapturedPurchaseEvent[] };
    const saved = mocks.sanityCreate.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(payload.data[0].event_id).toBe(saved.orderNumber);
  });

  it('rejects an invalid phone without saving or tracking', async () => {
    const response = await invokeOrder(makeRequest({ ...VALID_BODY, phone: '12345' }));
    expect(response.status).toBe(400);
    expect(mocks.createClient).not.toHaveBeenCalled();
    expect(mocks.sanityCreate).not.toHaveBeenCalled();
    expect(mocks.waitUntil).not.toHaveBeenCalled();
    expect(mocks.metaFetch).not.toHaveBeenCalled();
  });

  it('rejects an incomplete order without saving or tracking', async () => {
    const incomplete: Record<string, unknown> = { ...VALID_BODY };
    delete incomplete.address;

    const response = await invokeOrder(makeRequest(incomplete));
    expect(response.status).toBe(400);
    expect(mocks.createClient).not.toHaveBeenCalled();
    expect(mocks.sanityCreate).not.toHaveBeenCalled();
    expect(mocks.waitUntil).not.toHaveBeenCalled();
    expect(mocks.metaFetch).not.toHaveBeenCalled();
  });

  it('does not schedule Meta tracking when Sanity rejects the save', async () => {
    mocks.sanityCreate.mockRejectedValueOnce(new Error('Sanity write failed'));

    const response = await invokeOrder(makeRequest());
    expect(response.status).toBe(500);
    expect((await response.json()) as OrderResponse).toMatchObject({ ok: false });
    expect(mocks.waitUntil).not.toHaveBeenCalled();
    expect(mocks.metaFetch).not.toHaveBeenCalled();
  });

  it('keeps the saved order successful and logs safely when Meta rejects delivery', async () => {
    mocks.metaFetch.mockImplementation(async () =>
      metaHttpResponse(401, { error: { code: 190 } }),
    );

    const response = await invokeOrder(makeRequest());
    expect(response.status).toBe(200);
    const result = (await response.json()) as OrderResponse;
    expect(result.ok).toBe(true);
    expect(result.total).toBe(1010);

    await flushWaitUntil();
    expect(mocks.metaFetch).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith('Meta CAPI Purchase delivery failed', {
      eventId: result.orderNumber,
      attempts: 1,
      httpStatus: 401,
      errorCode: '190',
      retryable: false,
    });

    const logs = JSON.stringify([warnSpy.mock.calls, errorSpy.mock.calls]);
    for (const sensitive of [
      TEST_META_TOKEN,
      TEST_PHONE,
      '8801712345678',
      'House 1, Road 2',
      TEST_IP,
      TEST_UA,
      TEST_FBC,
      TEST_FBP,
      'utm_source=test',
    ]) {
      expect(logs).not.toContain(sensitive);
    }
  });

  it('returns success without a Meta request when CAPI is not configured', async () => {
    delete mocks.env.META_CAPI_ACCESS_TOKEN;

    const response = await invokeOrder(makeRequest());
    expect(response.status).toBe(200);
    expect(((await response.json()) as OrderResponse).ok).toBe(true);

    await flushWaitUntil();
    expect(mocks.metaFetch).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith('Meta CAPI Purchase tracking skipped', {
      reason: 'missing_access_token',
    });
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('skips an already-used order number before creating the document', async () => {
    let orderNumberQueries = 0;
    mocks.sanityFetch.mockImplementation(async (query: string) => {
      if (query.includes('orderSettings')) return ORDER_CONFIG;
      if (query.includes('orderNumber')) {
        orderNumberQueries += 1;
        return orderNumberQueries === 1 ? 'existing-order-document' : null;
      }
      return null;
    });

    const response = await invokeOrder(makeRequest());
    expect(response.status).toBe(200);
    const result = (await response.json()) as OrderResponse;
    expect(orderNumberQueries).toBe(2);
    expect(mocks.sanityCreate).toHaveBeenCalledTimes(1);
    const saved = mocks.sanityCreate.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(saved.orderNumber).toBe(result.orderNumber);
    expect(saved._id).toBe(`order-${result.orderNumber}`);

    await flushWaitUntil();
    const [, init] = mocks.metaFetch.mock.calls[0] as [string, RequestInit];
    const payload = JSON.parse(String(init.body)) as { data: CapturedPurchaseEvent[] };
    expect(payload.data[0].event_id).toBe(result.orderNumber);
  });

  it('retries with another generated document when Sanity reports a duplicate id', async () => {
    mocks.sanityCreate
      .mockRejectedValueOnce(
        Object.assign(new Error('Document with this id already exists'), { statusCode: 409 }),
      )
      .mockImplementation(async (document: Record<string, unknown>) => document);

    const response = await invokeOrder(makeRequest());
    expect(response.status).toBe(200);
    const result = (await response.json()) as OrderResponse;
    expect(mocks.sanityCreate).toHaveBeenCalledTimes(2);
    const secondAttempt = mocks.sanityCreate.mock.calls[1]?.[0] as Record<string, unknown>;
    expect(secondAttempt.orderNumber).toBe(result.orderNumber);
    expect(secondAttempt._id).toBe(`order-${result.orderNumber}`);

    await flushWaitUntil();
    const [, init] = mocks.metaFetch.mock.calls[0] as [string, RequestInit];
    const payload = JSON.parse(String(init.body)) as { data: CapturedPurchaseEvent[] };
    expect(payload.data[0].event_id).toBe(result.orderNumber);
    expect(payload.data).toHaveLength(1);
  });
});

describe('browser order event contract', () => {
  it('keeps the duplicate-submit guard active around the order request', () => {
    const source = readFileSync(new URL('../src/scripts/main.ts', import.meta.url), 'utf8');
    const guardAt = source.indexOf('if (orderSubmitting) return;');
    const flagAt = source.indexOf('orderSubmitting = true;');
    const fetchAt = source.indexOf("fetch('/api/order'");
    const resetAt = source.indexOf('orderSubmitting = false;', fetchAt);

    expect(guardAt).toBeGreaterThan(-1);
    expect(flagAt).toBeGreaterThan(guardAt);
    expect(fetchAt).toBeGreaterThan(flagAt);
    expect(resetAt).toBeGreaterThan(fetchAt);
    expect(source).toContain(
      'window.dataLayer.push(buildOrderSuccessDataLayerEvent(orderNumber, result.total))',
    );
  });
});
