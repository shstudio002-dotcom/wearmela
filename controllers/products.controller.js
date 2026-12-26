const { db } = require('../config/firebase');

async function getProductDetails(req, res, next) {
  try {
    const { productId } = req.params;
    const snap = await db.collection('products').doc(productId).get();
    if (!snap.exists) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const product = { id: snap.id, ...snap.data() };
    let store = null;

    if (product.storeId) {
      const storeSnap = await db.collection('stores').doc(product.storeId).get();
      if (storeSnap.exists) {
        store = { id: storeSnap.id, name: storeSnap.data().name, isOpen: storeSnap.data().isOpen };
      }
    }

    return res.json({
      success: true,
      data: {
        ...product,
        addonGroups: Array.isArray(product.addonGroups) ? product.addonGroups : [],
        store,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getProductDetails };