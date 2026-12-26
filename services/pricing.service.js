const { PRICING_DEFAULTS } = require('../utils/constants');

function resolveSelectedAddons(product, selectedAddonIds = []) {
  const groups = Array.isArray(product.addonGroups) ? product.addonGroups : [];
  const optionMap = new Map();
  const groupByOptionId = new Map();

  for (const group of groups) {
    for (const opt of group.options || []) {
      optionMap.set(opt.id, opt);
      groupByOptionId.set(opt.id, group);
    }
  }

  const normalized = [];
  let addonsTotal = 0;

  for (const id of selectedAddonIds) {
    const opt = optionMap.get(id);
    if (!opt) {
      const err = new Error(`Invalid add-on option: ${id}`);
      err.statusCode = 400;
      throw err;
    }
    const group = groupByOptionId.get(id);
    const price = Number(opt.price || 0);
    addonsTotal += price;
    normalized.push({
      groupId: group.id,
      groupTitle: group.title,
      optionId: opt.id,
      label: opt.label,
      price,
    });
  }

  // Enforce required single-select groups if present
  for (const group of groups) {
    if (group.required) {
      const chosenCount = normalized.filter((a) => a.groupId === group.id).length;
      if (chosenCount < 1) {
        const err = new Error(`Please select an option for ${group.title}`);
        err.statusCode = 400;
        throw err;
      }
    }
  }

  return { selectedAddons: normalized, addonsTotal };
}

function calculateCartTotals(items, storeDeliveryFee = PRICING_DEFAULTS.DEFAULT_DELIVERY_FEE) {
  const subtotal = items.reduce((sum, item) => sum + Number(item.lineTotal || 0), 0);
  const packagingFee = items.length > 0 ? PRICING_DEFAULTS.PACKAGING_FEE : 0;
  const deliveryFee =
    items.length === 0
      ? 0
      : subtotal >= PRICING_DEFAULTS.FREE_DELIVERY_THRESHOLD
        ? 0
        : Number(storeDeliveryFee ?? PRICING_DEFAULTS.DEFAULT_DELIVERY_FEE);
  const tax = Number((subtotal * PRICING_DEFAULTS.TAX_RATE).toFixed(2));
  const grandTotal = Number((subtotal + packagingFee + deliveryFee + tax).toFixed(2));

  return {
    currency: PRICING_DEFAULTS.CURRENCY,
    itemCount: items.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    subtotal: Number(subtotal.toFixed(2)),
    packagingFee,
    deliveryFee,
    tax,
    grandTotal,
  };
}

module.exports = { resolveSelectedAddons, calculateCartTotals };