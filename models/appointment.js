const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  
  // ============ USER & PET INFO ============
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  userInfo: {
    firstName: String,
    lastName: String,
    email: String,
    phone: String
  },
  
  pet: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pet',
    required: true
  },
  
  // ============ SERVICE & STAFF ============
  service: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service',
    required: true
  },
  
  staff: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff',
    required: true
  },
  
  // ============ APPOINTMENT TIMING ============
  appointmentDate: {
    type: Date,
    required: true
  },
  
  startTime: {
    type: String, 
    required: true,
    validate: {
      validator: function(v) {
        return /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v);
      },
      message: 'Invalid time format. Use HH:MM (e.g., 09:00)'
    }
  },
  
  endTime: {
    type: String, 
    required: true,
    validate: {
      validator: function(v) {
        return /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v);
      },
      message: 'Invalid time format. Use HH:MM (e.g., 11:00)'
    }
  },
  
  slotId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Slot',
    required: false,
    default: null
  },
  
  // ============ BOARDING SPECIFIC ============
  isBoarding: {
    type: Boolean,
    default: false
  },
  
  boardingStartDate: {
    type: Date,
    required: false
  },
  
  boardingEndDate: {
    type: Date,
    required: false
  },
  
  boardingNights: {
    type: Number,
    required: false,
    min: 1
  },
  
  // ============ SERVICE CUSTOMIZATION ============
  selectedStyle: {
    type: mongoose.Schema.Types.ObjectId,
    required: false,
    default: null
  },
  
  selectedAddons: [{
    addonId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    name: {
      type: String,
      required: true
    },
    price: {
      type: Number,
      required: true,
      default: 0
    }
  }],
  
  serviceDetails: {
    duration: { type: Number },
    basePrice: { type: Number },
    selectedStyle: {
      styleId: { type: mongoose.Schema.Types.ObjectId },
      name: { type: String },
      price: { type: Number }
    },
    selectedAddons: [{
      addonId: { type: mongoose.Schema.Types.ObjectId },
      name: { type: String },
      price: { type: Number }
    }]
  },
  
  // ============ PRICING & DISCOUNTS ============
  totalPrice: {
    type: Number,
    required: true,
    min: 0
  },
  
  // ✅ FIXED: Renamed to avoid schema conflicts
  subtotal: {
    type: Number,
    required: false,
    min: 0
  },
  
  // ✅ NEW: Birthday Discount (separate from customer discount)
  birthdayDiscount: {
    applied: {
      type: Boolean,
      default: false
    },
    percentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    amount: {
      type: Number,
      default: 0,
      min: 0
    },
    petName: {
      type: String
    },
    message: {
      type: String
    }
  },
  
  // ✅ NEW: Customer Discount (VIP/Active/New)
  customerDiscount: {
    applied: {
      type: Boolean,
      default: false
    },
    type: {
      type: String,
      enum: ['none', 'vip', 'active', 'new'],
      default: 'none'
    },
    percentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    amount: {
      type: Number,
      default: 0,
      min: 0
    },
    message: {
      type: String
    }
  },
  
  // ✅ TRACK TOTAL DISCOUNT
  totalDiscountAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  finalPrice: {
    type: Number,
    required: false,
    min: 0
  },
  
  // ============ NOTIFICATIONS ============
  // ✅ FIXED: Explicit schema definition with proper defaults
  notificationPreferences: {
    email: {
      type: Boolean,
      default: true,
      required: true
    },
    sms: {
      type: Boolean,
      default: false,
      required: true
    },
    _id: false // Don't create separate ID for this subdocument
  },
  
  // ============ TERMS & PAYMENT ============
  // ✅ FIXED: Proper schema definition
  termsAgreement: {
    accepted: {
      type: Boolean,
      required: true,
      default: false
    },
    acceptedAt: {
      type: Date,
      required: false
    },
    ipAddress: {
      type: String,
      required: false
    },
    userAgent: {
      type: String,
      required: false
    },
    _id: false // Don't create separate ID for this subdocument
  },
  
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'gcash', 'paymaya', 'palawan'],
    required: true,
    default: 'cash'
  },
  
   paymentStatus: {  // ✅ Keep this
    type: String,
    enum: ['pending', 'paid', 'refunded'],
    default: 'pending'
  },
  

status: {
  type: String,
  enum: ['pending', 'confirmed', 'in-progress', 'completed', 'cancelled', 'checked-in', 'checked-out'], // ✅ Added boarding statuses
  default: 'pending'
},
  
  requiresPrePayment: {
    type: Boolean,
    default: false
  },
  
  // ============ NOTES & STATUS ============
  notes: {
    type: String,
    maxlength: 500
  },
  
  adminNotes: {
    type: String,
    maxlength: 1000
  },
  
  
  cancellationReason: String,
  cancelledBy: String, 
  cancelledAt: Date,
  
  reminderSent: {
    type: Boolean,
    default: false
  },
  
  completedAt: Date,
  bookingTimestamp: Date,
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  strict: 'throw' // ✅ THROW ERROR on unknown fields to catch issues
});

// ============ INDEXES ============
appointmentSchema.index({ user: 1, appointmentDate: -1 });
appointmentSchema.index({ staff: 1, appointmentDate: 1 });
appointmentSchema.index({ service: 1, appointmentDate: 1 });
appointmentSchema.index({ status: 1, appointmentDate: 1 });
appointmentSchema.index({ slotId: 1 });
appointmentSchema.index({ boardingStartDate: 1, boardingEndDate: 1 });
appointmentSchema.index({ paymentStatus: 1 });
appointmentSchema.index({ 'birthdayDiscount.applied': 1 });
appointmentSchema.index({ 'customerDiscount.applied': 1 });

// ============ PRE-SAVE MIDDLEWARE ============
appointmentSchema.pre('save', async function() {
  this.updatedAt = Date.now();
  
  // ✅ ENSURE NOTIFICATION PREFERENCES ARE ALWAYS SET
  if (!this.notificationPreferences) {
    this.notificationPreferences = {
      email: true,
      sms: false
    };
  }

  
  // ✅ ENSURE BOOLEAN VALUES (convert string to boolean if needed)
  if (typeof this.notificationPreferences.email === 'string') {
    this.notificationPreferences.email = this.notificationPreferences.email === 'true';
  }
  if (typeof this.notificationPreferences.sms === 'string') {
    this.notificationPreferences.sms = this.notificationPreferences.sms === 'true';
  }
  
  // ✅ ENSURE TERMS AGREEMENT IS SET
  if (!this.termsAgreement) {
    this.termsAgreement = {
      accepted: false,
      acceptedAt: new Date()
    };
  }
  
  // ✅ AUTO-CALCULATE FINAL PRICE
  if (!this.subtotal) {
    this.subtotal = this.totalPrice;
  }
  
  // Calculate total discount
  let totalDiscount = 0;
  
  if (this.birthdayDiscount?.applied && this.birthdayDiscount?.amount) {
    totalDiscount += this.birthdayDiscount.amount;
  }
  
  if (this.customerDiscount?.applied && this.customerDiscount?.amount) {
    totalDiscount += this.customerDiscount.amount;
  }
  
  this.totalDiscountAmount = totalDiscount;
  
  // ✅ Calculate final price from subtotal - discounts
  if (this.subtotal) {
    this.finalPrice = this.subtotal - totalDiscount;
  } else {
    this.finalPrice = this.totalPrice - totalDiscount;
  }
  
  // Ensure finalPrice is never negative
  if (this.finalPrice < 0) {
    this.finalPrice = 0;
  }
  
  // ✅ NO next() NEEDED with async function
});

// ============ METHODS ============
appointmentSchema.methods.isCancellable = function() {
  const appointmentDateTime = new Date(this.appointmentDate);
  const [hours, minutes] = this.startTime.split(':').map(Number);
  appointmentDateTime.setHours(hours, minutes, 0, 0);
  
  const now = new Date();
  const hoursDifference = (appointmentDateTime - now) / (1000 * 60 * 60);
  
  return hoursDifference >= 2; 
};

appointmentSchema.methods.getDisplayTime = function() {
  const formatTime = (timeStr) => {
    const [hour, min] = timeStr.split(':').map(Number);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${min.toString().padStart(2, '0')} ${ampm}`;
  };
  
  if (this.startTime === '00:00' && this.endTime === '23:59') {
    return 'All Day';
  }
  
  return `${formatTime(this.startTime)} - ${formatTime(this.endTime)}`;
};

appointmentSchema.methods.isBoardingAppointment = function() {
  return this.isBoarding === true || (this.selectedAddons && this.selectedAddons.some(addon => 
    addon.name && addon.name.toLowerCase().includes('room')
  ));
};

// ✅ NEW: Method to apply birthday discount
appointmentSchema.methods.applyBirthdayDiscount = function(percentage, petName, message) {
  const discountAmount = Math.round((this.subtotal * percentage) / 100);
  
  this.birthdayDiscount = {
    applied: true,
    percentage: percentage,
    amount: discountAmount,
    petName: petName,
    message: message
  };
  
  this.finalPrice = (this.subtotal || this.totalPrice) - discountAmount;
  
  return this;
};

// ✅ NEW: Method to apply customer discount
appointmentSchema.methods.applyCustomerDiscount = function(type, percentage, message) {
  const basePrice = this.subtotal || this.totalPrice;
  const discountAmount = Math.round((basePrice * percentage) / 100);
  
  this.customerDiscount = {
    applied: true,
    type: type,
    percentage: percentage,
    amount: discountAmount,
    message: message
  };
  
  this.finalPrice = basePrice - discountAmount;
  
  return this;
};

module.exports = mongoose.models.Appointment || mongoose.model('Appointment', appointmentSchema);