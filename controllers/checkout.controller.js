const { db } = require('../config/firebase');
const { calculateCartTotals } = require('../services/pricing.service');
const { placeOrderTransaction } = require('../services/stock.service');

async function previewCheckout(req, res, next) {
  try {
    const uid = req.user.uid;
    const { addressId } = req.body;

    const cartSnap = await db.collection('carts').doc(uid).collection('items').get();
    if (cartSnap.empty) {
      return res.status(400).json({ success: false, message: 'Cart is empty' });
    }

    const items = cartSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    const storeId = items[0].storeId;
    const storeSnap = storeId ? await db.collection('stores').doc(storeId).get() : null;
    const storeData = storeSnap && storeSnap.exists ? storeSnap.data() : {};

    let selectedAddress = null;
    if (addressId) {
      const userSnap = await db.collection('users').doc(uid).get();
      const addresses = (userSnap.exists && userSnap.data().addresses) || [];
      selectedAddress = addresses.find((a) => a.id === addressId) || null;
    }

    const pricing = calculateCartTotals(items, storeData.deliveryFee);

    return res.json({
      success: true,
      data: {
        store: storeId ? { id: storeId, name: storeData.name, isOpen: storeData.isOpen !== false } : null,
        address: selectedAddress,
        items,
        pricing,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function placeOrder(req, res, next) {
  try {
    const uid = req.user.uid;
    const { addressId, address: inlineAddress, paymentMethod, notes } = req.body;

    let address = inlineAddress || null;
    if (!address && addressId) {
      const userSnap = await db.collection('users').doc(uid).get();
      const addresses = (userSnap.exists && userSnap.data().addresses) || [];
      address = addresses.find((a) => a.id === addressId) || null;
    }

    if (!address) {
      return res.status(400).json({ success: false, message: 'Delivery address is required' });
    }

    const result = await placeOrderTransaction({
      uid,
      address,
      paymentMethod,
      notes,
    });

    return res.status(201).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { previewCheckout, placeOrder };