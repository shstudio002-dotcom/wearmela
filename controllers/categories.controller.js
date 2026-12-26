const { db } = require('../config/firebase');
const { GENDERS } = require('../utils/constants');

async function getAllCategories(req, res, next) {
  try {
    const snap = await db.collection('categories').orderBy('sortOrder', 'asc').get();
    const categories = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return res.json({ success: true, data: categories });
  } catch (err) {
    return next(err);
  }
}

async function getCategoriesByGender(req, res, next) {
  try {
    const gender = String(req.params.gender || '').toLowerCase();
    if (!GENDERS.includes(gender)) {
      return res.status(400).json({
        success: false,
        message: `Invalid gender. Expected one of: ${GENDERS.join(', ')}`,
      });
    }

    const snap = await db
      .collection('categories')
      .where('genders', 'array-contains', gender)
      .get();

    const categories = snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));

    return res.json({ success: true, gender, data: categories });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getAllCategories, getCategoriesByGender };