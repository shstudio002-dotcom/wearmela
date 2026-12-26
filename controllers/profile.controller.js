const crypto = require('crypto');
const { admin, db } = require('../config/firebase');

async function getProfile(req, res, next) {
  try {
    const uid = req.user.uid;
    const userRef = db.collection('users').doc(uid);
    const snap = await userRef.get();

    if (!snap.exists) {
      const initial = {
        uid,
        name: req.user.name || '',
        email: req.user.email || '',
        phone: req.user.phone || '',
        addresses: [],
        defaultAddressId: null,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      };
      await userRef.set(initial);
      return res.json({ success: true, data: initial });
    }

    return res.json({ success: true, data: { id: snap.id, ...snap.data() } });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const uid = req.user.uid;
    const userRef = db.collection('users').doc(uid);
    const payload = {
      ...req.body,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    await userRef.set(payload, { merge: true });
    const snap = await userRef.get();
    return res.json({ success: true, data: { id: snap.id, ...snap.data() } });
  } catch (err) {
    return next(err);
  }
}

async function upsertAddress(req, res, next) {
  try {
    const uid = req.user.uid;
    const userRef = db.collection('users').doc(uid);
    const snap = await userRef.get();
    const existing = (snap.exists && snap.data().addresses) || [];

    const incoming = req.body;
    const addressId = incoming.id || `addr_${crypto.randomBytes(4).toString('hex')}`;
    const record = { ...incoming, id: addressId };

    const idx = existing.findIndex((a) => a.id === addressId);
    const nextAddresses =
      idx >= 0 ? existing.map((a, i) => (i === idx ? record : a)) : [...existing, record];

    const updates = {
      addresses: nextAddresses,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    if (incoming.isDefault || !snap.exists || !snap.data().defaultAddressId) {
      updates.defaultAddressId = addressId;
    }

    await userRef.set(updates, { merge: true });
    return res.json({ success: true, data: { addresses: nextAddresses, defaultAddressId: updates.defaultAddressId || snap.data()?.defaultAddressId || null } });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getProfile, updateProfile, upsertAddress };