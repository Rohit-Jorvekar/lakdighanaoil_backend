const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'app_settings' },
    adminPhone: { type: String, default: '+919876543210' },
    whatsappNumber: { type: String, default: '+919876543210' },
    supportEmail: { type: String, default: 'support@lakdighana.com' },
    supportHours: { type: String, default: 'Mon-Sat, 9 AM - 8 PM' },
    appName: { type: String, default: 'Lakdighana' },
    tagline: { type: String, default: 'Pure oils, delivered fresh' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
