const router = require('express').Router();
const controller = require('../controllers/products.controller');

router.get('/:productId', controller.getProductDetails);

module.exports = router;