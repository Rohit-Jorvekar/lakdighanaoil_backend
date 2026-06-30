const Settings = require('../models/Settings');

exports.getSettings = async (_req, res) => {
  try {
    let settings = await Settings.findOne({ key: 'app_settings' });
    if (!settings) {
      settings = await Settings.create({});
    }
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    let settings = await Settings.findOne({ key: 'app_settings' });
    if (!settings) settings = await Settings.create({});

    const fields = ['adminPhone', 'whatsappNumber', 'supportEmail', 'supportHours', 'appName', 'tagline'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) settings[f] = req.body[f];
    });

    await settings.save();
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
