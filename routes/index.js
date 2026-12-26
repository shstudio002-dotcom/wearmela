const router = require('express').Router();

router.use('/categories', require('./categories.routes'));
router.use('/stores', require('./stores.routes'));
router.use('/products', require('./products.routes'));
router.use('/cart', require('./cart.routes'));
router.use('/checkout', require('./checkout.routes'));
router.use('/orders', require('./orders.routes'));
router.use('/profile', require('./profile.routes'));

module.exports = router;