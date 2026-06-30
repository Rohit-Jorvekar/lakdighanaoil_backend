const Order = require('../models/Order');
const Product = require('../models/Product');

exports.createOrder = async (req, res) => {
  try {
    const { items, deliveryAddress } = req.body;
    if (!items?.length || !deliveryAddress) {
      return res.status(400).json({ message: 'Items and delivery address required' });
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product || !product.isActive) {
        return res.status(400).json({ message: `Product not found: ${item.productId}` });
      }
      if (product.stock < item.quantity) {
        return res.status(400).json({ message: `Insufficient stock for ${product.name}` });
      }
      if (product.status === 'soldout') {
        return res.status(400).json({ message: `${product.name} is sold out` });
      }

      const lineTotal = product.price * item.quantity;
      totalAmount += lineTotal;
      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
        unit: product.unit,
      });
    }

    const order = await Order.create({
      customer: req.user._id,
      customerName: req.user.name,
      customerPhone: req.user.phone,
      deliveryAddress,
      items: orderItems,
      totalAmount,
    });

    await order.populate('items.product');
    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ customer: req.user._id })
      .populate('items.product')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('items.product');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (req.user.role !== 'admin' && order.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAllOrders = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const orders = await Order.find(filter).populate('customer', 'name email phone').sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { status, adminNote } = req.body;
    if (!['accepted', 'rejected', 'delivered', 'pending'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const prevStatus = order.status;
    order.status = status;
    if (adminNote !== undefined) order.adminNote = adminNote;

    if (status === 'accepted' && prevStatus === 'pending') {
      for (const item of order.items) {
        const product = await Product.findById(item.product);
        if (!product) continue;
        if (product.stock < item.quantity) {
          return res.status(400).json({ message: `Insufficient stock for ${product.name}` });
        }
        product.stock -= item.quantity;
        product.totalSold += item.quantity;
        if (product.stock <= 0) product.status = 'soldout';
        await product.save();
      }
      order.acceptedAt = new Date();
    }

    if (status === 'rejected') order.rejectedAt = new Date();
    if (status === 'delivered') order.deliveredAt = new Date();

    await order.save();
    await order.populate('items.product');
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getOrderStats = async (_req, res) => {
  try {
    const [pending, accepted, rejected, delivered, total] = await Promise.all([
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments({ status: 'accepted' }),
      Order.countDocuments({ status: 'rejected' }),
      Order.countDocuments({ status: 'delivered' }),
      Order.countDocuments(),
    ]);
    res.json({ pending, accepted, rejected, delivered, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
