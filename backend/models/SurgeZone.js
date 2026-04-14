const mongoose = require('mongoose');

const surgeZoneSchema = new mongoose.Schema({
  name: { type: String, required: true },
  multiplier: { type: Number, required: true, default: 1.0 },
  geometry: {
    type: { type: String, enum: ['Polygon'], required: true, default: 'Polygon' },
    coordinates: { type: [[[Number]]], required: true },
  },
  active: { type: Boolean, default: true },
}, { timestamps: true });

surgeZoneSchema.index({ geometry: '2dsphere' });

module.exports = mongoose.model('SurgeZone', surgeZoneSchema);
