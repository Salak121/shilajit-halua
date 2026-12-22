export const ORDER_PURCHASE_CURRENCY = 'BDT' as const;

export interface OrderSuccessDataLayerEvent {
  event: 'order_success';
  event_id: string;
  transaction_id: string;
  value: number;
  currency: typeof ORDER_PURCHASE_CURRENCY;
}

export const buildOrderSuccessDataLayerEvent = (
  orderNumber: string,
  total: number,
): OrderSuccessDataLayerEvent => ({
  event: 'order_success',
  event_id: orderNumber,
  transaction_id: orderNumber,
  value: total,
  currency: ORDER_PURCHASE_CURRENCY,
});
