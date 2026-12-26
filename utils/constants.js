const GENDERS = Object.freeze(['women', 'men', 'kids']);

const ORDER_STATUSES = Object.freeze({
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PACKING: 'packing',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
});

const CANCELLABLE_STATUSES = new Set([ORDER_STATUSES.PENDING, ORDER_STATUSES.CONFIRMED]);

const PRICING_DEFAULTS = Object.freeze({
  CURRENCY: 'INR',
  TAX_RATE: 0.05, // 5%
  PACKAGING_FEE: 15,
  DEFAULT_DELIVERY_FEE: 40,
  FREE_DELIVERY_THRESHOLD: 999,
  DEFAULT_RADIUS_KM: 10,
  MAX_RADIUS_KM: 50,
});

module.exports = {
  GENDERS,
  ORDER_STATUSES,
  CANCELLABLE_STATUSES,
  PRICING_DEFAULTS,
};