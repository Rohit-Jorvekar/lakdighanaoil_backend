const Product = require('../models/Product');

exports.getProducts = async (req, res) => {
  try {
    const { category, status, search } = req.query;
    const filter = { isActive: true };
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (search) filter.name = { $regex: search, $options: 'i' };

    const products = await Product.find(filter).sort({ status: 1, totalSold: -1, createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product || !product.isActive) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAllProductsAdmin = async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createProduct = async (req, res) => {
  try {
    const { name, description, category, price, unit, stock, image, status } = req.body;
    if (!name || price === undefined) return res.status(400).json({ message: 'Name and price required' });

    let productStatus = status || 'available';
    const stockNum = Number(stock) || 0;
    if (stockNum <= 0) productStatus = 'soldout';

    const product = await Product.create({
      name,
      description: description || '',
      category: category || 'other',
      price: Number(price),
      unit: unit || '1 Litre',
      stock: stockNum,
      image: image || '',
      status: productStatus,
    });
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const fields = ['name', 'description', 'category', 'price', 'unit', 'stock', 'image', 'status', 'isActive'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) product[f] = req.body[f];
    });

    if (product.stock <= 0) product.status = 'soldout';
    await product.save();
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    product.isActive = false;
    await product.save();
    res.json({ message: 'Product deactivated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getCategories = async (_req, res) => {
  res.json([
    { id: 'peanut', label: 'Peanut Oil' },
    { id: 'mustard', label: 'Mustard Oil' },
    { id: 'coconut', label: 'Coconut Oil' },
    { id: 'sunflower', label: 'Sunflower Oil' },
    { id: 'sesame', label: 'Sesame Oil' },
    { id: 'other', label: 'Other Oils' },
  ]);
};
