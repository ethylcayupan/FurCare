const mongoose = require('mongoose');

const holidaySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  type: {
    type: String,
    enum: ['regular', 'special', 'custom'],
    default: 'custom'
  },
  isRecurring: {
    type: Boolean,
    default: false
  },
  month: Number,
  day: Number,
  description: {
    type: String,
    default: 'Store is closed on this date'
  },
  reason: {
    type: String,
    default: null
  },
  autoClose: {
    type: Boolean,
    default: true
  },
  status: {
    type: String,
    enum: ['upcoming', 'active', 'past'],
    default: 'upcoming'
  }
}, {
  timestamps: true
});

holidaySchema.index({ date: 1 });
holidaySchema.index({ status: 1, date: 1 });

holidaySchema.virtual('isPast').get(function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const holidayDate = new Date(this.date);
  holidayDate.setHours(0, 0, 0, 0);
  
  return holidayDate < today;
});

holidaySchema.methods.updateStatus = function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const holidayDate = new Date(this.date);
  holidayDate.setHours(0, 0, 0, 0);
  
  if (holidayDate < today) {
    this.status = 'past';
  } else if (holidayDate.getTime() === today.getTime()) {
    this.status = 'active';
  } else {
    this.status = 'upcoming';
  }
  
  return this.save();
};

holidaySchema.statics.updateAllStatuses = async function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  await this.updateMany(
    { date: { $lt: today } },
    { status: 'past' }
  );
  
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  await this.updateMany(
    { date: { $gte: today, $lt: tomorrow } },
    { status: 'active' }
  );
  
  await this.updateMany(
    { date: { $gte: tomorrow } },
    { status: 'upcoming' }
  );
  
};

holidaySchema.pre('save', function(next) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const holidayDate = new Date(this.date);
  holidayDate.setHours(0, 0, 0, 0);
  
  if (holidayDate < today) {
    this.status = 'past';
  } else if (holidayDate.getTime() === today.getTime()) {
    this.status = 'active';
  } else {
    this.status = 'upcoming';
  }
  
  next();
});

module.exports = mongoose.model('Holiday', holidaySchema);