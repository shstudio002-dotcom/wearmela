const router = require('express').Router();
const controller = require('../controllers/stores.controller');

router.get('/nearby', controller.getNearbyStores);
router.get('/:storeId', controller.getStoreDetails);

module.exports = router;