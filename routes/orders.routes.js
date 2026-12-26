const router = require('express').Router();
const auth = require('../middleware/authMiddleware');
const controller = require('../controllers/orders.controller');

router.use(auth);
router.get('/', controller.listOrders);
router.get('/:orderId', controller.getOrderDetails);
router.post('/:orderId/cancel', controller.cancelOrder);

module.exports = router;