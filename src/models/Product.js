const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    category: {
      type: String,
      enum: ['peanut', 'mustard', 'coconut', 'sunflower', 'sesame', 'other'],
      default: 'other',
    },
    price: { type: Number, required: true, min: 0 },
    unit: { type: String, default: '1 Litre' },
    stock: { type: Number, required: true, min: 0, default: 0 },
    image: { type: String, default: '' },
    status: {
      type: String,
      enum: ['available', 'soldout', 'fast_selling'],
      default: 'available',
    },
    isActive: { type: Boolean, default: true },
    totalSold: { type: Number, default: 0 },
  },
  { timestamps: true }
);

productSchema.pre('save', function (next) {
  if (this.stock <= 0) {
    this.status = 'soldout';
  } else if (this.status === 'soldout' && this.stock > 0) {
    this.status = 'available';
  }
  next();
});

module.exports = mongoose.model('Product', productSchema);
