const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema({
    date: {
        type: Date,
        required: true,
        index: true
    },
    timeSlot: {
        type: String,
        required: true,
    },
    staff: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Staff',
        required: true,
        index: true
    },
    service: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Service',
        required: true,
        index: true
    },
    isAvailable: {
        type: Boolean,
        default: true,
        index: true
    },
    isBooked: {
        type: Boolean,
        default: false,
        index: true
    },
    
    appointmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Appointment',
        default: null,
        index: true 
    },
    
    maxCapacity: {
        type: Number,
        default: 1,
        min: 1
    },
    currentBookings: {
        type: Number,
        default: 0,
        min: 0
    },
    
    roomInfo: {
        roomId: String,
        roomName: String,
        roomPrice: Number,
        availableSlots: Number,
        totalSlots: { type: Number, default: 0 },
        bookedSlots: { type: Number, default: 0 }
    },
    
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Indexes
slotSchema.index({ date: 1, staff: 1, timeSlot: 1 });
slotSchema.index({ date: 1, service: 1, isAvailable: 1 });
slotSchema.index({ date: 1, isAvailable: 1, isBooked: 1 });
slotSchema.index({ 'roomInfo.roomId': 1, date: 1 });
slotSchema.index({ appointmentId: 1 }); 

slotSchema.index(
  { date: 1, timeSlot: 1, service: 1, staff: 1 }, 
  { unique: true }
);

// Instance Methods
slotSchema.methods.canBeBooked = function() {
    return this.isAvailable && !this.isBooked && this.currentBookings < this.maxCapacity;
};

slotSchema.methods.markAsBooked = function(appointmentId) {
    this.isBooked = true;
    this.isAvailable = false;
    this.appointmentId = appointmentId;
    this.currentBookings += 1;
    return this.save();
};

slotSchema.methods.releaseSlot = function() {
    this.isBooked = false;
    this.isAvailable = true;
    this.appointmentId = null;
    this.currentBookings = Math.max(0, this.currentBookings - 1);
    return this.save();
};

// Static Methods
slotSchema.statics.findAvailableSlots = function(date, serviceId, staffId = null) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    
    const query = {
        date: { $gte: startOfDay, $lte: endOfDay },
        service: serviceId,
        isAvailable: true,
        isBooked: false
    };
    
    if (staffId) {
        query.staff = staffId;
    }
    
    return this.find(query)
        .populate('staff', 'firstName lastName')
        .populate('service', 'serviceName duration dogPrice catPrice')
        .sort({ timeSlot: 1 });
};

slotSchema.statics.findByAppointment = function(appointmentId) {
    return this.findOne({ appointmentId });
};

slotSchema.statics.isTimeSlotAvailable = async function(date, timeSlot, staffId, serviceId) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    
    const slot = await this.findOne({
        date: { $gte: startOfDay, $lte: endOfDay },
        timeSlot,
        staff: staffId,
        service: serviceId,
        isBooked: false,
        isAvailable: true
    });
    
    return !!slot; 
};

// ✅ FIXED: Changed SlotSchema to slotSchema (lowercase) and removed next()
slotSchema.pre('save', async function() {
    this.updatedAt = new Date();
    
    if (this.isBooked) {
        this.isAvailable = false;
    }
    
    if (this.currentBookings > this.maxCapacity) {
        this.currentBookings = this.maxCapacity;
    }
    
    // For boarding slots with room info
    if (this.roomInfo && this.roomInfo.totalSlots > 0) {
        const bookedSlots = this.roomInfo.bookedSlots || 0;
        const totalSlots = this.roomInfo.totalSlots || 0;
        
        // Calculate available slots
        this.roomInfo.availableSlots = Math.max(0, totalSlots - bookedSlots);
        
        // Mark as booked if no slots available
        if (this.roomInfo.availableSlots === 0) {
            this.isBooked = true;
            this.isAvailable = false;
        } else {
            this.isBooked = false;
            this.isAvailable = true;
        }
    }
    
    // ✅ NO next() - async functions don't need it!
});

// Virtual Properties
slotSchema.virtual('isPast').get(function() {
    const slotDateTime = new Date(this.date);
    
    if (this.timeSlot === 'ALL_DAY') {
        slotDateTime.setHours(23, 59, 59, 999);
    } else {
        const [hours, minutes] = this.timeSlot.split('-')[0].split(':').map(Number);
        slotDateTime.setHours(hours, minutes, 0, 0);
    }
    
    return slotDateTime < new Date();
});

slotSchema.virtual('remainingCapacity').get(function() {
    return Math.max(0, this.maxCapacity - this.currentBookings);
});

slotSchema.virtual('isFullyBooked').get(function() {
    return this.currentBookings >= this.maxCapacity;
});

slotSchema.set('toJSON', { virtuals: true });
slotSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Slot', slotSchema);