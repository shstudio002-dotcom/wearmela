const router = require('express').Router();
const { z } = require('zod');
const auth = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const controller = require('../controllers/cart.controller');

const addItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(50),
  selectedAddonIds: z.array(z.string().min(1)).optional().default([]),
});

const updateItemSchema = z.object({
  quantity: z.number().int().min(0).max(50),
});

router.use(auth);
router.get('/', controller.getCart);
router.post('/items', validate(addItemSchema), controller.addCartItem);
router.patch('/items/:itemId', validate(updateItemSchema), controller.updateCartItem);
router.delete('/items/:itemId', controller.removeCartItem);
router.delete('/', controller.clearCart);

module.exports = router;