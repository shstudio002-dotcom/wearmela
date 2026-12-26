const { db } = require('../config/firebase');
const { PRICING_DEFAULTS } = require('../utils/constants');
const { haversineKm, getBoundingBox, extractStoreCoords } = require('../services/geo.service');

async function getNearbyStores(req, res, next) {
  try {
    const lat = req.query.lat !== undefined ? Number(req.query.lat) : null;
    const lng = req.query.lng !== undefined ? Number(req.query.lng) : null;
    const city = req.query.city ? String(req.query.city).trim().toLowerCase() : null;
    const radiusKm = Math.min(
      Math.max(Number(req.query.radiusKm) || PRICING_DEFAULTS.DEFAULT_RADIUS_KM, 1),
      PRICING_DEFAULTS.MAX_RADIUS_KM
    );

    let query = db.collection('stores');
    if (city) {
      query = query.where('cityLower', '==', city);
    }

    const snap = await query.get();
    let stores = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    if (lat !== null && lng !== null && !Number.isNaN(lat) && !Number.isNaN(lng)) {
      const box = getBoundingBox(lat, lng, radiusKm);
      stores = stores
        .map((store) => {
          const coords = extractStoreCoords(store);
          if (!coords) return null;
          if (
            coords.lat < box.minLat ||
            coords.lat > box.maxLat ||
            coords.lng < box.minLng ||
            coords.lng > box.maxLng
          ) {
            return null;
          }
          const distanceKm = Number(haversineKm(lat, lng, coords.lat, coords.lng).toFixed(2));
          if (distanceKm > radiusKm) return null;
          return { ...store, distanceKm };
        })
        .filter(Boolean)
        .sort((a, b) => a.distanceKm - b.distanceKm);
    }

    return res.json({ success: true, count: stores.length, data: stores });
  } catch (err) {
    return next(err);
  }
}

async function getStoreDetails(req, res, next) {
  try {
    const { storeId } = req.params;
    const storeSnap = await db.collection('stores').doc(storeId).get();
    if (!storeSnap.exists) {
      return res.status(404).json({ success: false, message: 'Store not found' });
    }

    const productsSnap = await db
      .collection('products')
      .where('storeId', '==', storeId)
      .get();

    const products = productsSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    return res.json({
      success: true,
      data: {
        store: { id: storeSnap.id, ...storeSnap.data() },
        products,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getNearbyStores, getStoreDetails };