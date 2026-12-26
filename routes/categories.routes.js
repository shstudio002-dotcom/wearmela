const router = require('express').Router();
const controller = require('../controllers/categories.controller');

router.get('/', controller.getAllCategories);
router.get('/gender/:gender', controller.getCategoriesByGender);

module.exports = router;