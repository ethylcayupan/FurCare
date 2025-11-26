const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
  dayOfWeek: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  },
  isOpen: {
    type: Boolean,
    default: true
  },
  openTime: {
    type: String,
    required: function() { return this.isOpen; } // Only required if open
  },
  closeTime: {
    type: String,
    required: function() { return this.isOpen; }
  },
  breakStart: {
    type: String,
    default: null
  },
  breakEnd: {
    type: String,
    default: null
  },
  slotDuration: {
    type: Number,
    default: 60
  },
  maxAppointmentsPerSlot: {
    type: Number,
    default: 5
  },
  assignedStaff: [{
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff'
    },
    maxAppointments: {
      type: Number,
      default: 8
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Schedule', scheduleSchema);