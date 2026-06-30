const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

const revenueMatch = { status: { $in: ['accepted', 'delivered'] } };

function getDateRange(period, year, month, quarter) {
  const now = new Date();
  const y = year ? parseInt(year, 10) : now.getFullYear();

  if (period === 'daily') {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  if (period === 'weekly') {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  if (period === 'monthly') {
    const m = month ? parseInt(month, 10) - 1 : now.getMonth();
    const start = new Date(y, m, 1);
    const end = new Date(y, m + 1, 0, 23, 59, 59, 999);
    return { start, end };
  }

  if (period === 'quarterly') {
    const q = quarter ? parseInt(quarter, 10) : Math.floor(now.getMonth() / 3) + 1;
    const startMonth = (q - 1) * 3;
    const start = new Date(y, startMonth, 1);
    const end = new Date(y, startMonth + 3, 0, 23, 59, 59, 999);
    return { start, end };
  }

  if (period === 'yearly') {
    const start = new Date(y, 0, 1);
    const end = new Date(y, 11, 31, 23, 59, 59, 999);
    return { start, end };
  }

  return null;
}

exports.getDashboard = async (_req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [todayOrders, todayRevenue, pendingOrders, totalProducts, lowStock, topProducts] = await Promise.all([
      Order.countDocuments({ createdAt: { $gte: today, $lt: tomorrow } }),
      Order.aggregate([
        { $match: { ...revenueMatch, createdAt: { $gte: today, $lt: tomorrow } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Order.countDocuments({ status: 'pending' }),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ isActive: true, stock: { $lte: 5, $gt: 0 } }),
      Product.find({ isActive: true }).sort({ totalSold: -1 }).limit(5).select('name totalSold stock status'),
    ]);

    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthRevenue = await Order.aggregate([
      { $match: { ...revenueMatch, createdAt: { $gte: monthStart } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]);

    res.json({
      todayOrders,
      todayRevenue: todayRevenue[0]?.total || 0,
      monthRevenue: monthRevenue[0]?.total || 0,
      pendingOrders,
      totalProducts,
      lowStock,
      topProducts,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getRevenueReport = async (req, res) => {
  try {
    const { period = 'monthly', year, month, quarter, from, to } = req.query;

    let match = { ...revenueMatch };

    if (from && to) {
      match.createdAt = {
        $gte: new Date(from),
        $lte: new Date(to + 'T23:59:59.999Z'),
      };
    } else {
      const range = getDateRange(period, year, month, quarter);
      if (range) match.createdAt = { $gte: range.start, $lte: range.end };
    }

    const [summary, orders] = await Promise.all([
      Order.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$totalAmount' },
            orderCount: { $sum: 1 },
            avgOrderValue: { $avg: '$totalAmount' },
          },
        },
      ]),
      Order.find(match).select('orderNumber totalAmount status createdAt customerName').sort({ createdAt: -1 }).limit(50),
    ]);

    let chartData = [];

    if (period === 'yearly' || (from && to)) {
      chartData = await Order.aggregate([
        { $match: match },
        {
          $group: {
            _id: { month: { $month: '$createdAt' }, year: { $year: '$createdAt' } },
            revenue: { $sum: '$totalAmount' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]);
      chartData = chartData.map((d) => ({
        label: `${d._id.year}-${String(d._id.month).padStart(2, '0')}`,
        revenue: d.revenue,
        orders: d.orders,
      }));
    } else if (period === 'quarterly') {
      chartData = await Order.aggregate([
        { $match: match },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenue: { $sum: '$totalAmount' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]);
      chartData = chartData.map((d) => ({ label: d._id, revenue: d.revenue, orders: d.orders }));
    } else {
      chartData = await Order.aggregate([
        { $match: match },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenue: { $sum: '$totalAmount' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]);
      chartData = chartData.map((d) => ({ label: d._id, revenue: d.revenue, orders: d.orders }));
    }

    res.json({
      period,
      summary: summary[0] || { totalRevenue: 0, orderCount: 0, avgOrderValue: 0 },
      chartData,
      recentOrders: orders,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getProductReport = async (_req, res) => {
  try {
    const products = await Product.find({ isActive: true })
      .select('name category price stock status totalSold')
      .sort({ totalSold: -1 });

    const statusBreakdown = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const categorySales = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', totalSold: { $sum: '$totalSold' }, count: { $sum: 1 } } },
      { $sort: { totalSold: -1 } },
    ]);

    res.json({ products, statusBreakdown, categorySales });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getOrderReport = async (req, res) => {
  try {
    const { from, to } = req.query;
    const match = {};
    if (from && to) {
      match.createdAt = { $gte: new Date(from), $lte: new Date(to + 'T23:59:59.999Z') };
    }

    const statusBreakdown = await Order.aggregate([
      ...(Object.keys(match).length ? [{ $match: match }] : []),
      { $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$totalAmount' } } },
    ]);

    const totalOrders = await Order.countDocuments(match);

    res.json({ statusBreakdown, totalOrders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getCustomerReport = async (_req, res) => {
  try {
    const totalCustomers = await User.countDocuments({ role: 'customer' });
    const topCustomers = await Order.aggregate([
      { $match: revenueMatch },
      {
        $group: {
          _id: '$customer',
          name: { $first: '$customerName' },
          phone: { $first: '$customerPhone' },
          totalSpent: { $sum: '$totalAmount' },
          orderCount: { $sum: 1 },
        },
      },
      { $sort: { totalSpent: -1 } },
      { $limit: 10 },
    ]);

    res.json({ totalCustomers, topCustomers });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
