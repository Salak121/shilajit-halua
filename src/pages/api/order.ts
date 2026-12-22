import type { APIRoute } from 'astro';
import { env, waitUntil } from 'cloudflare:workers';
import { createClient } from '@sanity/client';
import { deliverMetaPurchase } from '../../lib/metaCapi';
import { encryptOrderPayload } from '../../lib/orderCrypto';
import type { DecryptedOrder, PublicCoupon, PublicDeliveryArea, PublicPack } from '../../lib/orderTypes';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });

const cleanText = (value: unknown, maxLength: number) =>
  typeof value === 'string' ? value.trim().slice(0, maxLength) : '';

const normalizePhone = (value: string) => value.replace(/\D/g, '').replace(/^880/, '0');

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

const generateOrderNumber = () => {
  const dhakaNow = new Date(Date.now() + DHAKA_OFFSET_MS);
  const date = [
    dhakaNow.getUTCFullYear(),
    String(dhakaNow.getUTCMonth() + 1).padStart(2, '0'),
    String(dhakaNow.getUTCDate()).padStart(2, '0'),
  ].join('');
  const random = crypto.getRandomValues(new Uint32Array(1))[0] % 10000;
  return `SH-${date}-${String(random).padStart(4, '0')}`;
};

const ORDER_NUMBER_MAX_ATTEMPTS = 5;

const isDuplicateDocumentError = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { statusCode?: unknown; response?: { statusCode?: unknown } };
  return candidate.statusCode === 409 || candidate.response?.statusCode === 409;
};

interface OrderSettingsConfig {
  packs?: PublicPack[];
  deliveryAreas?: PublicDeliveryArea[];
  coupons?: PublicCoupon[];
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  try {
    let ip = 'unknown';
    try {
      if (clientAddress) ip = clientAddress;
    } catch {
      ip = 'unknown';
    }

    const { success: withinLimit } = await env.ORDER_RATE_LIMITER.limit({
      key: `order:${ip}`,
    });
    if (!withinLimit) {
      return json(
        { ok: false, message: 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।' },
        429,
      );
    }

    const writeToken = env.SANITY_WRITE_TOKEN;
    const encryptionKey = env.ORDER_ENCRYPTION_KEY;
    if (!writeToken || !encryptionKey) {
      console.error('Order endpoint is not configured: missing SANITY_WRITE_TOKEN or ORDER_ENCRYPTION_KEY');
      return json(
        { ok: false, message: 'অর্ডার সিস্টেম এখন প্রস্তুত নয়। সরাসরি কল করে অর্ডার করুন।' },
        503,
      );
    }

    const rawBody = await request.text();
    if (rawBody.length === 0 || rawBody.length > 20_000) {
      return json({ ok: false, message: 'অনুরোধটি গ্রহণ করা যায়নি।' }, 400);
    }

    let body: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return json({ ok: false, message: 'অনুরোধটি গ্রহণ করা যায়নি।' }, 400);
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return json({ ok: false, message: 'অনুরোধটি গ্রহণ করা যায়নি।' }, 400);
    }

    if (cleanText(body.website, 200)) {
      return json({ ok: false, message: 'অনুরোধটি গ্রহণ করা যায়নি।' }, 400);
    }

    const name = cleanText(body.name, 80);
    const phone = normalizePhone(cleanText(body.phone, 40));
    const address = cleanText(body.address, 300);
    const note = cleanText(body.note, 500);
    const packKey = cleanText(body.packKey, 100);
    const deliveryKey = cleanText(body.deliveryKey, 100);
    const requestedCoupon = cleanText(body.couponCode, 24).toUpperCase();
    const qty = Number(body.qty);

    if (name.length < 2) {
      return json({ ok: false, message: 'অনুগ্রহ করে আপনার নাম লিখুন।' }, 400);
    }
    if (!/^01[3-9]\d{8}$/.test(phone)) {
      return json({ ok: false, message: 'সঠিক মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।' }, 400);
    }
    if (address.length < 5) {
      return json({ ok: false, message: 'সম্পূর্ণ ঠিকানা লিখুন।' }, 400);
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) {
      return json({ ok: false, message: 'প্যাকের পরিমাণ ১ থেকে ১০ এর মধ্যে হতে হবে।' }, 400);
    }

    const client = createClient({
      projectId: '4dl4ku3d',
      dataset: 'production',
      apiVersion: '2024-10-01',
      token: writeToken,
      useCdn: false,
    });

    const config = await client.fetch<OrderSettingsConfig | null>(
      `*[_id == "orderSettings"][0]{
        packs[]{ _key, title, price, oldPrice },
        deliveryAreas[]{ _key, label, charge },
        coupons[]{ code, amount, active }
      }`,
    );
    if (!config) {
      console.error('Order endpoint is not configured: orderSettings document is missing');
      return json(
        { ok: false, message: 'অর্ডার সিস্টেম এখন প্রস্তুত নয়। সরাসরি কল করে অর্ডার করুন।' },
        503,
      );
    }

    const pack = (config.packs ?? []).find((item) => item._key === packKey);
    const deliveryArea = (config.deliveryAreas ?? []).find((item) => item._key === deliveryKey);
    if (!pack || !Number.isFinite(Number(pack.price)) || Number(pack.price) <= 0) {
      return json(
        { ok: false, message: 'নির্বাচিত প্যাকটি পাওয়া যায়নি। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।' },
        400,
      );
    }
    if (!deliveryArea || !Number.isFinite(Number(deliveryArea.charge))) {
      return json(
        { ok: false, message: 'ডেলিভারি এলাকা সঠিক নয়। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।' },
        400,
      );
    }

    const unitPrice = Math.round(Number(pack.price));
    const productTotal = unitPrice * qty;
    const deliveryCharge = Math.max(0, Math.round(Number(deliveryArea.charge)));

    let appliedCoupon: PublicCoupon | null = null;
    if (requestedCoupon) {
      appliedCoupon =
        (config.coupons ?? []).find(
          (coupon) =>
            coupon.active !== false &&
            String(coupon.code ?? '').trim().toUpperCase() === requestedCoupon,
        ) ?? null;
      if (!appliedCoupon) {
        return json({ ok: false, message: 'কুপন কোডটি সঠিক নয় বা নিষ্ক্রিয় আছে।' }, 400);
      }
    }

    const discount = appliedCoupon
      ? Math.min(Math.max(0, Math.round(Number(appliedCoupon.amount) || 0)), productTotal + deliveryCharge)
      : 0;
    const total = Math.max(0, productTotal + deliveryCharge - discount);
    const couponCode = appliedCoupon ? String(appliedCoupon.code).trim().toUpperCase() : '';
    let orderNumber = '';

    for (let attempt = 0; attempt < ORDER_NUMBER_MAX_ATTEMPTS; attempt += 1) {
      const candidate = generateOrderNumber();
      const existingOrderId = await client.fetch<string | null>(
        `*[_type == "order" && orderNumber == $orderNumber][0]._id`,
        { orderNumber: candidate },
      );
      if (existingOrderId) continue;

      const payload: DecryptedOrder = {
        orderNumber: candidate,
        name,
        phone,
        address,
        note,
        packTitle: pack.title,
        qty,
        unitPrice,
        productTotal,
        deliveryArea: deliveryArea.label,
        deliveryCharge,
        couponCode,
        discount,
        total,
      };
      const encryptedPayload = await encryptOrderPayload(payload, encryptionKey);

      try {
        await client.create({
          _id: `order-${candidate}`,
          _type: 'order',
          orderNumber: candidate,
          status: 'new',
          createdAt: new Date().toISOString(),
          packTitle: pack.title,
          packKey: pack._key,
          qty,
          unitPrice,
          productTotal,
          deliveryArea: deliveryArea.label,
          deliveryCharge,
          couponCode,
          discount,
          total,
          source: 'website',
          encryptedPayload,
        });
        orderNumber = candidate;
        break;
      } catch (error) {
        if (isDuplicateDocumentError(error)) continue;
        throw error;
      }
    }

    if (!orderNumber) {
      console.error('Unable to allocate a unique order number');
      return json(
        { ok: false, message: 'অর্ডার সংরক্ষণ করা যায়নি। একটু পর আবার চেষ্টা করুন অথবা সরাসরি কল করুন।' },
        500,
      );
    }

    try {
      waitUntil(
        deliverMetaPurchase({
          env,
          input: {
            orderNumber,
            total,
            phone,
            eventTime: Math.floor(Date.now() / 1_000),
            requestUrl: request.url,
            referer: request.headers.get('referer'),
            cookieHeader: request.headers.get('cookie'),
            clientIpAddress: ip,
            clientUserAgent: request.headers.get('user-agent'),
          },
        }).catch((error) => {
          console.error('Meta CAPI tracking task failed', {
            reason: error instanceof Error ? error.name : 'unknown_error',
          });
        }),
      );
    } catch (error) {
      console.error('Unable to schedule Meta CAPI tracking', {
        reason: error instanceof Error ? error.name : 'unknown_error',
      });
    }

    return json({ ok: true, orderNumber, total });
  } catch (error) {
    console.error('Failed to create order', error instanceof Error ? error.message : 'unknown error');
    return json(
      { ok: false, message: 'অর্ডার সংরক্ষণ করা যায়নি। একটু পর আবার চেষ্টা করুন অথবা সরাসরি কল করুন।' },
      500,
    );
  }
};
