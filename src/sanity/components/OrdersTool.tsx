import { useCallback, useEffect, useMemo, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useClient } from 'sanity';
import { Dialog, Spinner } from '@sanity/ui';
import { ArrowRightIcon } from '@sanity/icons/ArrowRight';
import { BillIcon } from '@sanity/icons/Bill';
import { CalendarIcon } from '@sanity/icons/Calendar';
import { CheckmarkIcon } from '@sanity/icons/Checkmark';
import { CheckmarkCircleIcon } from '@sanity/icons/CheckmarkCircle';
import { ChevronRightIcon } from '@sanity/icons/ChevronRight';
import { ClockIcon } from '@sanity/icons/Clock';
import { CommentIcon } from '@sanity/icons/Comment';
import { CopyIcon } from '@sanity/icons/Copy';
import { ErrorOutlineIcon } from '@sanity/icons/ErrorOutline';
import { MobileDeviceIcon } from '@sanity/icons/MobileDevice';
import { PackageIcon } from '@sanity/icons/Package';
import { PinIcon } from '@sanity/icons/Pin';
import { RefreshIcon } from '@sanity/icons/Refresh';
import { RocketIcon } from '@sanity/icons/Rocket';
import { SearchIcon } from '@sanity/icons/Search';
import { TagIcon } from '@sanity/icons/Tag';
import { UserIcon } from '@sanity/icons/User';
import { decryptOrderPayload } from '../../lib/orderCrypto';
import type { DecryptedOrder, OrderSummary } from '../../lib/orderTypes';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_OPTIONS,
  type OrderStatus,
} from '../orderStatus';
import ordersToolCss from './ordersTool.css?raw';

const ORDERS_QUERY = `*[_type == "order"] | order(createdAt desc) {
  _id,
  _type,
  orderNumber,
  status,
  createdAt,
  packTitle,
  packKey,
  qty,
  unitPrice,
  productTotal,
  deliveryArea,
  deliveryCharge,
  couponCode,
  discount,
  total,
  encryptedPayload
}`;

const ORDER_ACCESS_KEY = (import.meta.env.PUBLIC_ORDER_ACCESS_KEY ?? '').trim();
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

const toBn = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => BN_DIGITS[Number(digit)]);

const taka = (value: number | undefined) =>
  `৳${toBn(Math.max(0, Number(value ?? 0)).toLocaleString('en-US'))}`;

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
};

const getWhatsAppUrl = (orderNumber: string, phone: string) => {
  const digits = phone.replace(/\D/g, '');
  const international = digits.startsWith('0') ? `880${digits.slice(1)}` : digits;
  const text = `আসসালামু আলাইকুম, আপনার শিলাজিত হালুয়া অর্ডার (${orderNumber}) সম্পর্কে যোগাযোগ করছি।`;
  return `https://wa.me/${international}?text=${encodeURIComponent(text)}`;
};

const buildCopyText = (order: OrderSummary, data: DecryptedOrder) =>
  [
    `অর্ডার নম্বর: ${order.orderNumber}`,
    `নাম: ${data.name}`,
    `মোবাইল: ${data.phone}`,
    `ঠিকানা: ${data.address}`,
    data.note ? `নোট: ${data.note}` : '',
    `পণ্য: ${data.packTitle}${data.qty > 1 ? ` × ${toBn(data.qty)}` : ''}`,
    `পণ্যের মূল্য: ${taka(data.productTotal)}`,
    `ডেলিভারি: ${data.deliveryArea} — ${taka(data.deliveryCharge)}`,
    data.discount > 0
      ? `কুপন ছাড়: −${taka(data.discount)}${data.couponCode ? ` (${data.couponCode})` : ''}`
      : '',
    `সর্বমোট বিল: ${taka(data.total)}`,
  ]
    .filter(Boolean)
    .join('\n');

interface StatusVisual {
  label: string;
  bg: string;
  fg: string;
  border: string;
  bar: string;
  soft: string;
  accent: string;
}

const STATUS_VISUALS: Record<OrderStatus, StatusVisual> = {
  new: {
    label: ORDER_STATUS_LABELS.new,
    bg: '#ecfdf5',
    fg: '#166534',
    border: '#a7f3d0',
    bar: '#22c55e',
    soft: '#f0fdf4',
    accent: '#16a34a',
  },
  confirmed: {
    label: ORDER_STATUS_LABELS.confirmed,
    bg: '#fdf6e7',
    fg: '#8a6410',
    border: '#f1dfb4',
    bar: '#c8961e',
    soft: '#fffaf0',
    accent: '#c8961e',
  },
  shipped: {
    label: ORDER_STATUS_LABELS.shipped,
    bg: '#eef4ff',
    fg: '#1d4ed8',
    border: '#c7d7fe',
    bar: '#3b82f6',
    soft: '#f5f8ff',
    accent: '#3b82f6',
  },
  delivered: {
    label: ORDER_STATUS_LABELS.delivered,
    bg: '#166534',
    fg: '#ffffff',
    border: '#166534',
    bar: '#0d2118',
    soft: '#f0fdf4',
    accent: '#166534',
  },
  cancelled: {
    label: ORDER_STATUS_LABELS.cancelled,
    bg: '#fef2f2',
    fg: '#b91c1c',
    border: '#fecaca',
    bar: '#ef4444',
    soft: '#fff5f5',
    accent: '#dc2626',
  },
};

const STATUS_ICONS: Record<OrderStatus, typeof ClockIcon> = {
  new: ClockIcon,
  confirmed: CheckmarkCircleIcon,
  shipped: RocketIcon,
  delivered: PackageIcon,
  cancelled: ErrorOutlineIcon,
};

const getStatusVisual = (status: string): StatusVisual =>
  STATUS_VISUALS[status as OrderStatus] ?? {
    label: ORDER_STATUS_LABELS[status as OrderStatus] ?? status,
    bg: '#eef3ee',
    fg: '#3f4d45',
    border: '#d2d8d3',
    bar: '#98a49d',
    soft: '#f6f9f4',
    accent: '#5f6c66',
  };

export function OrdersTool() {
  const client = useClient({ apiVersion: '2025-02-19' });

  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [decrypted, setDecrypted] = useState<Record<string, DecryptedOrder>>({});
  const [decryptErrors, setDecryptErrors] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [copied, setCopied] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setSelectedId(null);
    setStatusError('');
    setCopied(false);

    try {
      const result = await client.fetch<OrderSummary[]>(ORDERS_QUERY);
      const list = Array.isArray(result) ? result : [];
      setOrders(list);
      setDecrypted({});
      setDecryptErrors({});

      if (list.length === 0) return;

      if (!ORDER_ACCESS_KEY) {
        setLoadError('অর্ডারের গ্রাহক তথ্য খুলতে PUBLIC_ORDER_ACCESS_KEY সেট করা প্রয়োজন।');
        return;
      }

      const entries = await Promise.all(
        list.map(async (order): Promise<{ id: string; data: DecryptedOrder } | { id: string; error: string }> => {
          try {
            const data = await decryptOrderPayload<DecryptedOrder>(
              order.encryptedPayload,
              ORDER_ACCESS_KEY,
            );
            return { id: order._id, data };
          } catch (error) {
            console.error('Failed to decrypt order', order.orderNumber, error);
            return { id: order._id, error: 'গ্রাহকের তথ্য খোলা যায়নি।' };
          }
        }),
      );

      const nextDecrypted: Record<string, DecryptedOrder> = {};
      const nextErrors: Record<string, string> = {};

      entries.forEach((entry) => {
        if ('error' in entry) nextErrors[entry.id] = entry.error;
        else nextDecrypted[entry.id] = entry.data;
      });

      setDecrypted(nextDecrypted);
      setDecryptErrors(nextErrors);
    } catch (error) {
      console.error('Failed to load orders', error);
      setOrders([]);
      setDecrypted({});
      setDecryptErrors({});
      setLoadError('অর্ডার লোড করা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const openOrder = (order: OrderSummary) => {
    setSelectedId(order._id);
    setStatusError('');
    setCopied(false);
  };

  const closeDialog = () => {
    setSelectedId(null);
    setStatusError('');
    setCopied(false);
  };

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    if (updatingStatus) return;
    setUpdatingStatus(true);
    setStatusError('');
    try {
      await client.patch(orderId).set({ status: nextStatus }).commit();
      setOrders((previous) =>
        previous.map((order) => (order._id === orderId ? { ...order, status: nextStatus } : order)),
      );
    } catch (error) {
      console.error('Failed to update order status', error);
      setStatusError('অবস্থা সেভ করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const copyDetails = async (order: OrderSummary, data: DecryptedOrder) => {
    try {
      await navigator.clipboard.writeText(buildCopyText(order, data));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setStatusError('তথ্য কপি করা যায়নি। ব্রাউজারের অনুমতি দেখুন বা ম্যানুয়ালি সিলেক্ট করুন।');
    }
  };

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: orders.length };
    ORDER_STATUS_OPTIONS.forEach((option) => {
      counts[option.value] = 0;
    });
    orders.forEach((order) => {
      counts[order.status] = (counts[order.status] ?? 0) + 1;
    });
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (!query) return true;
      const details = decrypted[order._id];
      const haystack = [
        order.orderNumber,
        order.packTitle,
        order.deliveryArea,
        details?.name,
        details?.phone,
        details?.address,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [orders, search, statusFilter, decrypted]);

  const selectedOrder = selectedId
    ? orders.find((order) => order._id === selectedId) ?? null
    : null;
  const selectedDetails = selectedId ? decrypted[selectedId] : undefined;
  const selectedDecryptError = selectedId ? decryptErrors[selectedId] : undefined;
  const selectedStatus = selectedOrder?.status ?? 'new';
  const selectedStatusVisual = getStatusVisual(selectedStatus);

  return (
    <div className="halua-orders-root">
      <style>{ordersToolCss}</style>
      <div className="halua-orders-shell">
        <section className="halua-hero">
          <div className="halua-hero-glow halua-hero-glow--one" />
          <div className="halua-hero-glow halua-hero-glow--two" />
          <div className="halua-hero-content">
            <div>
              <span className="halua-hero-eyebrow">শিলাজিত হালুয়া • অর্ডার ম্যানেজমেন্ট</span>
              <h1>অর্ডার সমূহ</h1>
              <p>
                গ্রাহক, পণ্য, বিল আর ডেলিভারির অবস্থা — সবকিছু এক জায়গায় গুছিয়ে দেখুন।
              </p>
            </div>
            <div className="halua-hero-actions">
              <div className="halua-hero-pill">
                <span className="halua-hero-pill-label">নতুন অর্ডার</span>
                <strong>{toBn(statusCounts.new ?? 0)} টি</strong>
              </div>
              <button
                type="button"
                className="halua-btn halua-btn--hero"
                onClick={() => void loadOrders()}
                disabled={loading}
              >
                {loading ? <Spinner /> : <RefreshIcon />}
                <span>{loading ? 'লোড হচ্ছে…' : 'রিফ্রেশ করুন'}</span>
              </button>
            </div>
          </div>
        </section>

        <section className="halua-stats" aria-label="অর্ডারের সারসংক্ষেপ">
          <button
            type="button"
            className={`halua-stat${statusFilter === 'all' ? ' is-active' : ''}`}
            onClick={() => setStatusFilter('all')}
            aria-pressed={statusFilter === 'all'}
            style={
              {
                '--stat-color': '#166534',
                '--stat-bg': '#f0fdf4',
                '--stat-border': '#bbf7d0',
              } as CSSProperties
            }
          >
            <span className="halua-stat-icon">
              <BillIcon />
            </span>
            <span className="halua-stat-copy">
              <span className="halua-stat-label">সব অর্ডার</span>
              <strong>{toBn(orders.length)}</strong>
            </span>
          </button>

          {ORDER_STATUS_OPTIONS.map((option) => {
            const visual = STATUS_VISUALS[option.value];
            const StatusIcon = STATUS_ICONS[option.value];
            const active = statusFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                className={`halua-stat${active ? ' is-active' : ''}`}
                onClick={() => setStatusFilter(option.value)}
                aria-pressed={active}
                style={
                  {
                    '--stat-color': visual.accent,
                    '--stat-bg': visual.soft,
                    '--stat-border': visual.border,
                  } as CSSProperties
                }
              >
                <span className="halua-stat-icon">
                  <StatusIcon />
                </span>
                <span className="halua-stat-copy">
                  <span className="halua-stat-label">{option.title}</span>
                  <strong>{toBn(statusCounts[option.value] ?? 0)}</strong>
                </span>
              </button>
            );
          })}
        </section>

        <div className="halua-toolbar">
          <div className="halua-search">
            <span className="halua-search-icon">
              <SearchIcon />
            </span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="অর্ডার নম্বর, নাম, ফোন বা ঠিকানা দিয়ে খুঁজুন"
              aria-label="অর্ডার খুঁজুন"
            />
            {search && (
              <button type="button" className="halua-search-clear" onClick={() => setSearch('')}>
                মুছুন
              </button>
            )}
          </div>
          <div className="halua-result-count">
            দেখানো হচ্ছে <strong>{toBn(filteredOrders.length)}</strong> / {toBn(orders.length)} টি
            অর্ডার
          </div>
        </div>

        {loadError ? (
          <div className="halua-state halua-state--error">
            <span className="halua-state-icon">
              <ErrorOutlineIcon />
            </span>
            <strong>অর্ডার লোড করা যায়নি</strong>
            <span>{loadError}</span>
            <button
              type="button"
              className="halua-btn halua-btn--call"
              onClick={() => void loadOrders()}
            >
              <RefreshIcon />
              আবার চেষ্টা করুন
            </button>
          </div>
        ) : loading && orders.length === 0 ? (
          <div className="halua-state">
            <Spinner />
            <strong>অর্ডার লোড হচ্ছে…</strong>
            <span>গ্রাহকের এনক্রিপ্টেড তথ্যও নিরাপদে খোলা হচ্ছে।</span>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="halua-state">
            <span className="halua-state-icon">
              <PackageIcon />
            </span>
            <strong>
              {orders.length === 0 ? 'এখনো কোনো অর্ডার আসেনি' : 'কোনো অর্ডার পাওয়া যায়নি'}
            </strong>
            <span>
              {orders.length === 0
                ? 'ওয়েবসাইট থেকে নতুন অর্ডার এলে এখানে সাথে সাথে দেখা যাবে।'
                : 'অন্য কিছু লিখে খুঁজুন অথবা উপরের ফিল্টার পরিবর্তন করুন।'}
            </span>
          </div>
        ) : (
          <div className="halua-order-list">
            {filteredOrders.map((order) => {
              const visual = getStatusVisual(order.status);
              const details = decrypted[order._id];
              const decryptError = decryptErrors[order._id];
              const qty = Number(order.qty ?? 1);

              return (
                <article
                  key={order._id}
                  className="halua-order-card"
                  role="button"
                  tabIndex={0}
                  aria-label={`অর্ডার ${order.orderNumber} এর বিস্তারিত দেখুন`}
                  onClick={() => openOrder(order)}
                  onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      openOrder(order);
                    }
                  }}
                >
                  <div
                    className="halua-order-card-bar"
                    style={{ background: visual.bar }}
                    aria-hidden="true"
                  />
                  <div className="halua-order-card-body">
                    <div className="halua-order-top">
                      <div className="halua-order-id-group">
                        <span className="halua-order-number">{order.orderNumber}</span>
                        <StatusPill status={order.status} />
                      </div>
                      <span className="halua-order-date">
                        <CalendarIcon />
                        {formatDate(order.createdAt)}
                      </span>
                    </div>

                    <div className="halua-order-grid">
                      <div className="halua-cell">
                        <span className="halua-cell-label">গ্রাহক</span>
                        {details ? (
                          <>
                            <span className="halua-cell-value">{details.name}</span>
                            <span className="halua-cell-sub">{details.phone}</span>
                          </>
                        ) : decryptError ? (
                          <span className="halua-cell-error">{decryptError}</span>
                        ) : (
                          <span className="halua-cell-sub">তথ্য খোলা হচ্ছে…</span>
                        )}
                      </div>

                      <div className="halua-cell">
                        <span className="halua-cell-label">পণ্য</span>
                        <span className="halua-cell-value">
                          {order.packTitle}
                          {qty > 1 ? ` × ${toBn(qty)}` : ''}
                        </span>
                        <span className="halua-cell-sub">{order.deliveryArea}</span>
                      </div>

                      <div className="halua-cell">
                        <span className="halua-cell-label">ঠিকানা</span>
                        {details ? (
                          <span className="halua-cell-value">{details.address}</span>
                        ) : (
                          <span className="halua-cell-sub">এনক্রিপ্টেড তথ্য</span>
                        )}
                      </div>
                    </div>

                    <div className="halua-order-footer">
                      <div className="halua-order-tags">
                        {details?.discount && details.discount > 0 ? (
                          <span className="halua-tag halua-tag--gold">
                            <TagIcon />
                            {details.couponCode || 'কুপন'} · −{taka(details.discount)}
                          </span>
                        ) : null}
                        {details?.note ? (
                          <span className="halua-tag">
                            <CommentIcon />
                            গ্রাহকের নোট আছে
                          </span>
                        ) : null}
                      </div>

                      <div className="halua-order-total-wrap">
                        <div className="halua-order-total">
                          <span>সর্বমোট বিল</span>
                          <strong>{taka(order.total)}</strong>
                        </div>
                        <span className="halua-order-arrow" aria-hidden="true">
                          <ChevronRightIcon />
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {selectedOrder && (
        <Dialog
          id="shilajit-order-detail"
          header={
            <div className="halua-dialog-heading">
              <span>অর্ডার {selectedOrder.orderNumber}</span>
              <StatusPill status={selectedOrder.status} />
            </div>
          }
          onClose={closeDialog}
          width={2}
          footer={
            <div className="halua-dialog-footer">
              <span>অবস্থা পরিবর্তন সাথে সাথে সেভ হয়ে যাবে।</span>
              <button type="button" className="halua-btn halua-btn--soft" onClick={closeDialog}>
                বন্ধ করুন
              </button>
            </div>
          }
        >
          <div className="halua-dialog-body">
            {selectedDetails ? (
              <>
                <div
                  className="halua-dialog-summary"
                  style={{
                    background: selectedStatusVisual.soft,
                    borderColor: selectedStatusVisual.border,
                  }}
                >
                  <div>
                    <StatusPill status={selectedStatus} />
                    <h2>{taka(selectedDetails.total)}</h2>
                    <p>
                      সর্বমোট বিল • {selectedDetails.packTitle}
                      {selectedDetails.qty > 1 ? ` × ${toBn(selectedDetails.qty)}` : ''}
                    </p>
                  </div>
                  <div className="halua-dialog-summary-meta">
                    <span>
                      <CalendarIcon />
                      {formatDate(selectedOrder.createdAt)}
                    </span>
                    <span>
                      <PackageIcon />
                      {selectedDetails.deliveryArea}
                    </span>
                    <span>
                      <TagIcon />
                      {selectedDetails.couponCode || 'কুপন ছাড় ছাড়া'}
                    </span>
                  </div>
                </div>

                <section className="halua-panel">
                  <div className="halua-panel-head">
                    <span className="halua-panel-icon">
                      <UserIcon />
                    </span>
                    <div>
                      <h3>গ্রাহকের তথ্য</h3>
                      <p>অর্ডারটি ডেলিভারি করতে নিচের তথ্য ব্যবহার করুন।</p>
                    </div>
                  </div>

                  <div className="halua-customer-grid">
                    <div className="halua-info-block">
                      <span className="halua-info-label">নাম</span>
                      <strong>{selectedDetails.name}</strong>
                    </div>
                    <div className="halua-info-block">
                      <span className="halua-info-label">মোবাইল</span>
                      <strong>{selectedDetails.phone}</strong>
                    </div>
                    <div className="halua-info-block halua-info-block--wide">
                      <span className="halua-info-label">ঠিকানা</span>
                      <span>{selectedDetails.address}</span>
                    </div>
                  </div>

                  {selectedDetails.note && (
                    <div className="halua-note">
                      <strong>গ্রাহকের নোট</strong>
                      <p>{selectedDetails.note}</p>
                    </div>
                  )}

                  <div className="halua-contact-actions">
                    <a className="halua-btn halua-btn--call" href={`tel:${selectedDetails.phone}`}>
                      <MobileDeviceIcon />
                      কল করুন
                    </a>
                    <a
                      className="halua-btn halua-btn--whatsapp"
                      href={getWhatsAppUrl(selectedOrder.orderNumber, selectedDetails.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <CommentIcon />
                      WhatsApp
                    </a>
                    <button
                      type="button"
                      className="halua-btn halua-btn--soft"
                      onClick={() => void copyDetails(selectedOrder, selectedDetails)}
                    >
                      {copied ? <CheckmarkIcon /> : <CopyIcon />}
                      {copied ? 'কপি হয়েছে' : 'সব তথ্য কপি করুন'}
                    </button>
                  </div>
                </section>

                <section className="halua-panel">
                  <div className="halua-panel-head">
                    <span className="halua-panel-icon halua-panel-icon--gold">
                      <PackageIcon />
                    </span>
                    <div>
                      <h3>অর্ডারের বিবরণ</h3>
                      <p>পণ্য, ডেলিভারি চার্জ ও মোট বিলের হিসাব।</p>
                    </div>
                  </div>

                  <div className="halua-detail-list">
                    <div className="halua-detail-row">
                      <span>পণ্য</span>
                      <strong>
                        {selectedDetails.packTitle}
                        {selectedDetails.qty > 1 ? ` × ${toBn(selectedDetails.qty)}` : ''}
                      </strong>
                    </div>
                    <div className="halua-detail-row">
                      <span>পণ্যের মূল্য</span>
                      <strong>{taka(selectedDetails.productTotal)}</strong>
                    </div>
                    <div className="halua-detail-row">
                      <span>ডেলিভারি</span>
                      <strong>
                        {selectedDetails.deliveryArea} — {taka(selectedDetails.deliveryCharge)}
                      </strong>
                    </div>
                    {selectedDetails.discount > 0 && (
                      <div className="halua-detail-row halua-detail-row--discount">
                        <span>
                          কুপন ছাড়
                          {selectedDetails.couponCode ? ` (${selectedDetails.couponCode})` : ''}
                        </span>
                        <strong>−{taka(selectedDetails.discount)}</strong>
                      </div>
                    )}
                    <div className="halua-detail-row halua-detail-row--total">
                      <span>
                        <TagIcon />
                        সর্বমোট বিল
                      </span>
                      <strong>{taka(selectedDetails.total)}</strong>
                    </div>
                  </div>
                </section>

                <section className="halua-panel">
                  <div className="halua-panel-head">
                    <span className="halua-panel-icon halua-panel-icon--gold">
                      <ArrowRightIcon />
                    </span>
                    <div>
                      <h3>অর্ডারের অবস্থা</h3>
                      <p>সঠিক অবস্থা বেছে নিন — সাথে সাথে সেভ হয়ে যাবে।</p>
                    </div>
                  </div>

                  <div className="halua-status-grid">
                    {ORDER_STATUS_OPTIONS.map((option) => {
                      const optionVisual = STATUS_VISUALS[option.value];
                      const active = selectedOrder.status === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          className={`halua-status-option${active ? ' is-active' : ''}`}
                          onClick={() => void handleStatusChange(selectedOrder._id, option.value)}
                          disabled={updatingStatus}
                          aria-pressed={active}
                          style={
                            active
                              ? {
                                  background: optionVisual.bg,
                                  borderColor: optionVisual.border,
                                  color: optionVisual.fg,
                                }
                              : undefined
                          }
                        >
                          <span
                            className="halua-status-option-dot"
                            style={{
                              background:
                                active && option.value === 'delivered'
                                  ? '#bbf7d0'
                                  : optionVisual.bar,
                            }}
                          />
                          <span>{option.title}</span>
                          {active && <CheckmarkIcon />}
                        </button>
                      );
                    })}
                  </div>

                  {statusError && (
                    <div className="halua-inline-error">
                      <ErrorOutlineIcon />
                      <span>{statusError}</span>
                    </div>
                  )}

                  <p className="halua-status-note">
                    {updatingStatus
                      ? 'অবস্থা সেভ হচ্ছে…'
                      : 'গ্রাহককে জানাতে সঠিক অবস্থা বেছে নিন।'}
                  </p>
                </section>
              </>
            ) : selectedDecryptError ? (
              <div className="halua-state halua-state--error">
                <span className="halua-state-icon">
                  <ErrorOutlineIcon />
                </span>
                <strong>গ্রাহকের তথ্য খোলা যায়নি</strong>
                <span>{selectedDecryptError}</span>
                <button
                  type="button"
                  className="halua-btn halua-btn--call"
                  onClick={() => void loadOrders()}
                >
                  <RefreshIcon />
                  আবার চেষ্টা করুন
                </button>
              </div>
            ) : (
              <div className="halua-state">
                <Spinner />
                <strong>গ্রাহকের তথ্য খোলা হচ্ছে…</strong>
                <span>একটু অপেক্ষা করুন।</span>
              </div>
            )}
          </div>
        </Dialog>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const visual = getStatusVisual(status);
  return (
    <span
      className="halua-status-pill"
      style={{ background: visual.bg, color: visual.fg, borderColor: visual.border }}
    >
      <span
        className="halua-status-pill-dot"
        style={{ background: status === 'delivered' ? '#86efac' : visual.bar }}
      />
      {visual.label}
    </span>
  );
}
