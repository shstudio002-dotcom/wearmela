const router = require('express').Router();
const { z } = require('zod');
const auth = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const controller = require('../controllers/profile.controller');

const updateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  phone: z.string().min(7).max(20).optional(),
  defaultAddressId: z.string().nullable().optional(),
});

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
  isDefault: z.boolean().optional(),
});

router.use(auth);
router.get('/', controller.getProfile);
router.patch('/', validate(updateProfileSchema), controller.updateProfile);
router.put('/addresses', validate(addressSchema), controller.upsertAddress);

module.exports = router;