const express = require('express');
const {
  getDashboard,
  getRevenueReport,
  getProductReport,
  getOrderReport,
  getCustomerReport,
} = require('../controllers/reportController');
const { auth, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.use(auth, adminOnly);
router.get('/dashboard', getDashboard);
router.get('/revenue', getRevenueReport);
router.get('/products', getProductReport);
router.get('/orders', getOrderReport);
router.get('/customers', getCustomerReport);

module.exports = router;
