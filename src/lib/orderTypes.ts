export interface DecryptedOrder {
  name: string;
  phone: string;
  address: string;
  note: string;
  orderNumber: string;
  packTitle: string;
  qty: number;
  unitPrice: number;
  productTotal: number;
  deliveryArea: string;
  deliveryCharge: number;
  couponCode: string;
  discount: number;
  total: number;
}

export interface OrderSummary {
  _id: string;
  _type: 'order';
  orderNumber: string;
  status: string;
  createdAt: string;
  packTitle?: string;
  packKey?: string;
  qty?: number;
  unitPrice?: number;
  productTotal?: number;
  deliveryArea?: string;
  deliveryCharge?: number;
  couponCode?: string;
  discount?: number;
  total?: number;
  encryptedPayload: string;
}

export interface OrderLookupPayload {
  packKey: string;
  deliveryKey: string;
  couponCode: string;
  qty: number;
}

export interface PublicPack {
  _key: string;
  title: string;
  price: number;
  oldPrice?: number;
}

export interface PublicDeliveryArea {
  _key: string;
  label: string;
  charge: number;
}

export interface PublicCoupon {
  code: string;
  amount: number;
  active?: boolean;
}
