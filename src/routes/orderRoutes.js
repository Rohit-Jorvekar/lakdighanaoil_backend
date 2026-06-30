const express = require('express');
const {
  createOrder,
  getMyOrders,
  getOrder,
  getAllOrders,
  updateOrderStatus,
  getOrderStats,
} = require('../controllers/orderController');
const { auth, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.post('/', auth, createOrder);
router.get('/my', auth, getMyOrders);
router.get('/stats', auth, adminOnly, getOrderStats);
router.get('/admin/all', auth, adminOnly, getAllOrders);
router.get('/:id', auth, getOrder);
router.patch('/:id/status', auth, adminOnly, updateOrderStatus);

module.exports = router;
