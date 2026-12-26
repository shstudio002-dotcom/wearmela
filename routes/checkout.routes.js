const router = require('express').Router();
const { z } = require('zod');
const auth = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const controller = require('../controllers/checkout.controller');

const addressSchema = z.object({
  id: z.string().optional(),
  label: z.string().min(1).max(40).default('Home'),
  line1: z.string().min(3),
  city: z.string().min(2),
  state: z.string().min(2).optional(),
  pincode: z.string().min(4).max(10),
  phone: z.string().min(7).max(20).optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
});

const previewSchema = z.object({
  addressId: z.string().optional(),
});

const placeOrderSchema = z.object({
  addressId: z.string().optional(),
  address: addressSchema.optional(),
  paymentMethod: z.enum(['cod', 'upi', 'card', 'wallet']).default('cod'),
  notes: z.string().max(300).optional(),
});

router.use(auth);
router.post('/preview', validate(previewSchema), controller.previewCheckout);
router.post('/place-order', validate(placeOrderSchema), controller.placeOrder);

module.exports = router;