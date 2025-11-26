const mongoose = require('mongoose');

const boardingRoomSchema = new mongoose.Schema({
  serviceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service',
    required: true
  },
  addonId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  roomType: String, 
  roomNumber: {
    type: String,
    required: true,
    unique: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  bookings: [{
    appointmentId: mongoose.Schema.Types.ObjectId,
    checkIn: Date,
    checkOut: Date,
    petName: String,
    ownerName: String,
    status: {
      type: String,
      enum: ['reserved', 'checked-in', 'checked-out', 'cancelled'],
      default: 'reserved'
    }
  }]
}, { timestamps: true });

module.exports = mongoose.model('BoardingRoom', boardingRoomSchema);