const mongoose = require('mongoose');

const gallerySchema = new mongoose.Schema({
  petName: {
    type: String,
    required: true,
    trim: true
  },
  petType: {
    type: String,
    enum: ['dog', 'cat'],
    required: true
  },
  breed: {
    type: String,
    trim: true
  },
  
  serviceName: {
    type: String,
    required: true
  },
  style: {
    type: String 
  },
  
  beforeImage: {
    type: String,
    required: true
  },
  afterImage: {
    type: String,
    required: true
  },
  
  description: {
    type: String,
    default: ''
  },
  
  isPublic: {
    type: Boolean,
    default: true
  },
  
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

module.exports = mongoose.models.Gallery || mongoose.model('Gallery', gallerySchema);