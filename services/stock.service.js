const { admin, db } = require('../config/firebase');
const { ORDER_STATUSES } = require('../utils/constants');
const { calculateCartTotals } = require('./pricing.service');

async function placeOrderTransaction({ uid, address, paymentMethod, notes }) {
  const cartRef = db.collection('carts').doc(uid).collection('items');
  const orderRef = db.collection('orders').doc();

  return db.runTransaction(async (tx) => {
    const cartSnap = await tx.get(cartRef);
    if (cartSnap.empty) {
      const err = new Error('Cart is empty');
      err.statusCode = 400;
      throw err;
    }

    const cartItems = cartSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    const storeIds = [...new Set(cartItems.map((i) => i.storeId).filter(Boolean))];
    if (storeIds.length !== 1) {
      const err = new Error('Cart must contain items from a single store to checkout');
      err.statusCode = 400;
      throw err;
    }

    const storeId = storeIds[0];
    const storeRef = db.collection('stores').doc(storeId);
    const storeSnap = await tx.get(storeRef);
    if (!storeSnap.exists) {
      const err = new Error('Store not found');
      err.statusCode = 404;
      throw err;
    }

    const storeData = storeSnap.data();
    if (storeData.isOpen === false) {
      const err = new Error('Store is currently closed');
      err.statusCode = 409;
      throw err;
    }

    const productRefs = cartItems.map((item) => db.collection('products').doc(item.productId));
    const productSnaps = await Promise.all(productRefs.map((ref) => tx.get(ref)));

    const orderItems = [];
    for (let i = 0; i < cartItems.length; i++) {
      const cartItem = cartItems[i];
      const prodSnap = productSnaps[i];
      if (!prodSnap.exists) {
        const err = new Error(`Product no longer available: ${cartItem.title || cartItem.productId}`);
        err.statusCode = 409;
        throw err;
      }

      const prod = prodSnap.data();
      const currentStock = Number(prod.stock ?? 0);
      const qty = Number(cartItem.quantity || 1);

      if (prod.trackStock !== false && currentStock < qty) {
        const err = new Error(`Insufficient stock for ${prod.title}`);
        err.statusCode = 409;
        throw err;
      }

      if (prod.trackStock !== false) {
        tx.update(prodSnap.ref, {
          stock: admin.firestore.FieldValue.increment(-qty),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }

      const unitPrice = Number(cartItem.unitPriceWithAddons ?? prod.basePrice ?? 0);
      const lineTotal = Number((unitPrice * qty).toFixed(2));

      orderItems.push({
        productId: prodSnap.id,
        title: prod.title,
        imageUrl: (prod.images && prod.images[0]) || cartItem.imageUrl || null,
        quantity: qty,
        basePrice: Number(prod.basePrice || 0),
        selectedAddons: cartItem.selectedAddons || [],
        unitPriceWithAddons: unitPrice,
        lineTotal,
      });
    }

    const pricing = calculateCartTotals(orderItems, storeData.deliveryFee);

    const orderDoc = {
      orderId: orderRef.id,
      userId: uid,
      storeId,
      storeName: storeData.name,
      items: orderItems,
      pricingSnapshot: pricing,
      addressSnapshot: address,
      paymentMethod,
      paymentStatus: paymentMethod === 'cod' ? 'pending' : 'initiated',
      status: ORDER_STATUSES.PENDING,
      notes: notes || '',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    tx.set(orderRef, orderDoc);

    // Clear cart inside the same transaction
    for (const docSnap of cartSnap.docs) {
      tx.delete(docSnap.ref);
    }

    return { orderId: orderRef.id, storeName: storeData.name, items: orderItems, pricingSnapshot: pricing, status: ORDER_STATUSES.PENDING };
  });
}

module.exports = { placeOrderTransaction };