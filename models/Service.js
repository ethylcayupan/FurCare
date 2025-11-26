const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  serviceName: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  dogPrice: {
    type: Number,
    required: true,
    min: 0
  },
  catPrice: {
    type: Number,
    min: 0
  },
  duration: {
    type: Number,
    required: true,
    min: 1
  },
  hasStyles: {
    type: Boolean,
    default: false
  },
  hasAddons: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  availableSlots: {
    type: Number,
    default: 0
  },
  styles: [{
    name: {
      type: String,
      required: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    petType: {
      type: String,
      enum: ['dog', 'cat'],
      required: true
    },
    description: {
      type: String
    },
    imageUrl: {
      type: String
    }
  }],
  addons: [{
    name: {
      type: String,
      required: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    description: {
      type: String
    },
    availableSlots: {
      type: Number,
      default: 0
    }
  }]
}, {
  timestamps: true
});

serviceSchema.index({ serviceName: 1 });
serviceSchema.index({ isActive: 1 });

const Service = mongoose.model('Service', serviceSchema);

module.exports = Service;