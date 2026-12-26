const { admin, db } = require('../config/firebase');
const { resolveSelectedAddons, calculateCartTotals } = require('../services/pricing.service');

function cartItemsRef(uid) {
  return db.collection('carts').doc(uid).collection('items');
}

async function buildCartResponse(uid) {
  const snap = await cartItemsRef(uid).get();
  const items = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

  let deliveryFee;
  if (items.length > 0 && items[0].storeId) {
    const storeSnap = await db.collection('stores').doc(items[0].storeId).get();
    if (storeSnap.exists) deliveryFee = storeSnap.data().deliveryFee;
  }

  const pricing = calculateCartTotals(items, deliveryFee);
  return { items, pricing };
}

async function getCart(req, res, next) {
  try {
    const data = await buildCartResponse(req.user.uid);
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function addCartItem(req, res, next) {
  try {
    const uid = req.user.uid;
    const { productId, quantity, selectedAddonIds = [] } = req.body;

    const prodSnap = await db.collection('products').doc(productId).get();
    if (!prodSnap.exists) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const product = prodSnap.data();
    const { selectedAddons, addonsTotal } = resolveSelectedAddons(product, selectedAddonIds);
    const unitPriceWithAddons = Number((Number(product.basePrice || 0) + addonsTotal).toFixed(2));
    const lineTotal = Number((unitPriceWithAddons * quantity).toFixed(2));

    // Prevent mixing items from different stores in a single cart
    const existingSnap = await cartItemsRef(uid).limit(1).get();
    if (!existingSnap.empty) {
      const existingStoreId = existingSnap.docs[0].data().storeId;
      if (existingStoreId && product.storeId && existingStoreId !== product.storeId) {
        return res.status(409).json({
          success: false,
          message: 'Clear your cart or checkout before adding items from another store',
        });
      }
    }

    const addonSignature = selectedAddons.map((a) => a.optionId).sort().join('|');
    const docId = `${productId}__${addonSignature || 'base'}`;
    const itemRef = cartItemsRef(uid).doc(docId);

    await db.runTransaction(async (tx) => {
      const current = await tx.get(itemRef);
      if (current.exists) {
        const nextQty = Number(current.data().quantity || 0) + quantity;
        tx.update(itemRef, {
          quantity: nextQty,
          lineTotal: Number((unitPriceWithAddons * nextQty).toFixed(2)),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      } else {
        tx.set(itemRef, {
          productId,
          storeId: product.storeId || null,
          title: product.title,
          imageUrl: (product.images && product.images[0]) || null,
          basePrice: Number(product.basePrice || 0),
          selectedAddons,
          unitPriceWithAddons,
          quantity,
          lineTotal,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
    });

    const data = await buildCartResponse(uid);
    return res.status(201).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function updateCartItem(req, res, next) {
  try {
    const uid = req.user.uid;
    const { itemId } = req.params;
    const { quantity } = req.body;

    const itemRef = cartItemsRef(uid).doc(itemId);
    const snap = await itemRef.get();
    if (!snap.exists) {
      return res.status(404).json({ success: false, message: 'Cart item not found' });
    }

    if (quantity <= 0) {
      await itemRef.delete();
    } else {
      const unitPrice = Number(snap.data().unitPriceWithAddons || 0);
      await itemRef.update({
        quantity,
        lineTotal: Number((unitPrice * quantity).toFixed(2)),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    const data = await buildCartResponse(uid);
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function removeCartItem(req, res, next) {
  try {
    const uid = req.user.uid;
    const { itemId } = req.params;
    await cartItemsRef(uid).doc(itemId).delete();
    const data = await buildCartResponse(uid);
    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function clearCart(req, res, next) {
  try {
    const snap = await cartItemsRef(req.user.uid).get();
    const batch = db.batch();
    snap.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
    return res.json({ success: true, data: { items: [], pricing: calculateCartTotals([]) } });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getCart, addCartItem, updateCartItem, removeCartItem, clearCart };