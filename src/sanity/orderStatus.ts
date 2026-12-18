export const ORDER_STATUS_OPTIONS = [
  { title: 'নতুন অর্ডার', value: 'new' },
  { title: 'কনফার্ম হয়েছে', value: 'confirmed' },
  { title: 'কুরিয়ারে দেওয়া হয়েছে', value: 'shipped' },
  { title: 'ডেলিভারি সম্পন্ন', value: 'delivered' },
  { title: 'বাতিল', value: 'cancelled' },
] as const;

export type OrderStatus = (typeof ORDER_STATUS_OPTIONS)[number]['value'];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'নতুন অর্ডার',
  confirmed: 'কনফার্ম হয়েছে',
  shipped: 'কুরিয়ারে দেওয়া হয়েছে',
  delivered: 'ডেলিভারি সম্পন্ন',
  cancelled: 'বাতিল',
};

export const ORDER_STATUS_TONES: Record<OrderStatus, 'primary' | 'caution' | 'positive' | 'critical'> = {
  new: 'primary',
  confirmed: 'caution',
  shipped: 'primary',
  delivered: 'positive',
  cancelled: 'critical',
};
