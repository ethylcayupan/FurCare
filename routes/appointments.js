const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Appointment = require('../models/appointment');
const Staff = require('../models/Staff');
const Service = require('../models/Service');
const Pet = require('../models/Pet');
const Slot = require('../models/Slot');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const { 
  sendBookingConfirmation,
  sendShopBookingNotification,
  sendConfirmedNotification,
  sendInProgressNotification,
  sendCompletedNotification,
  sendCancelledNotification
} = require('../services/notificationService'); 
async function syncBoardingSlotAvailability(serviceId, roomId, appointmentDate) {
  try {
    const service = await Service.findById(serviceId);
    if (!service) return;

    const room = service.addons.id(roomId);
    if (!room) return;

    const checkDate = new Date(appointmentDate);
    checkDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(checkDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const bookedCount = await Appointment.countDocuments({
      'service': serviceId,
      'selectedAddons': {
        $elemMatch: {
          addonId: roomId.toString(),
          name: room.name
        }
      },
      'appointmentDate': { $gte: checkDate, $lt: nextDay },
      'status': { $in: ['pending', 'confirmed', 'in-progress'] }
    });

    const totalSlots = room.availableSlots || 0;
    const availableSlots = Math.max(0, totalSlots - bookedCount);

    const slot = await Slot.findOne({
      date: { $gte: checkDate, $lt: nextDay },
      timeSlot: 'ALL_DAY',
      'roomInfo.roomId': roomId.toString()
    });

    if (slot) {
      slot.roomInfo.totalSlots = totalSlots;
      slot.roomInfo.bookedSlots = bookedCount;
      slot.roomInfo.availableSlots = availableSlots;
      slot.isBooked = availableSlots === 0;
      slot.isAvailable = availableSlots > 0;
      await slot.save();
    }
  } catch (error) {
  }
}

function generateTimeSlots(startTime, endTime, duration, breakStart = null, breakEnd = null) {
  const slots = [];
  const [startHour, startMin] = startTime.split(':').map(Number);
  const [endHour, endMin] = endTime.split(':').map(Number);
  
  let currentTime = startHour * 60 + startMin;
  const endTimeMinutes = endHour * 60 + endMin;
  
  let breakStartMin = null;
  let breakEndMin = null;
  
  if (breakStart && breakEnd) {
    const [bsHour, bsMin] = breakStart.split(':').map(Number);
    const [beHour, beMin] = breakEnd.split(':').map(Number);
    breakStartMin = bsHour * 60 + bsMin;
    breakEndMin = beHour * 60 + beMin;
  }
  
  while (currentTime + duration <= endTimeMinutes) {
    const slotEndTime = currentTime + duration;
    
    if (breakStartMin && breakEndMin) {
      if (currentTime < breakEndMin && slotEndTime > breakStartMin) {
        currentTime = breakEndMin;
        continue;
      }
    }
    
    const hours = Math.floor(currentTime / 60);
    const minutes = currentTime % 60;
    const timeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    
    const endHours = Math.floor(slotEndTime / 60);
    const endMinutes = slotEndTime % 60;
    const endTimeStr = `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
    
    slots.push({ startTime: timeStr, endTime: endTimeStr });
    currentTime += duration;
  }
  
  return slots;
}

function formatDisplayTime(timeStr) {
  const [hour, min] = timeStr.split(':').map(Number);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${min.toString().padStart(2, '0')} ${ampm}`;
}

async function checkRoomAvailabilityForBooking(serviceId, roomAddonId, startDate, endDate) {
  try {
    const service = await Service.findById(serviceId);
    if (!service) {
      return { available: false, reason: 'Service not found' };
    }
    
    const room = service.addons.id(roomAddonId);
    if (!room) {
      return { available: false, reason: 'Room not found' };
    }
    
    const totalSlots = room.availableSlots || 0;
    if (totalSlots === 0) {
      return { available: false, reason: 'Room has no available slots configured' };
    }
    
    const existingBookings = await Appointment.find({
      'service': serviceId,
      'status': { $in: ['pending', 'confirmed', 'in-progress'] }
    }).lean();
    
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(0, 0, 0, 0);
    
    let currentDate = new Date(start);
    
    while (currentDate <= end) {
      const checkDateStr = currentDate.toISOString().split('T')[0];
      
      const bookedCount = existingBookings.filter(booking => {
        const hasRoom = booking.selectedAddons?.some(addon => 
          addon.addonId?.toString() === roomAddonId.toString()
        );
        
        if (!hasRoom) return false;
        
        if (booking.boardingStartDate && booking.boardingEndDate) {
          const bookingStart = new Date(booking.boardingStartDate);
          bookingStart.setHours(0, 0, 0, 0);
          
          const bookingEnd = new Date(booking.boardingEndDate);
          bookingEnd.setHours(0, 0, 0, 0);
          
          return currentDate >= bookingStart && currentDate <= bookingEnd;
        }
        
        return false;
      }).length;
      
      if (bookedCount >= totalSlots) {
        return { 
          available: false, 
          reason: `Room fully booked on ${checkDateStr}`,
          date: checkDateStr,
          booked: bookedCount,
          total: totalSlots
        };
      }
      
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return { available: true };
    
  } catch (error) {
    return { 
      available: false, 
      reason: 'Error checking availability: ' + error.message 
    };
  }
}

router.get('/available-dates/:staffId', async (req, res) => {
  try {
    const { staffId } = req.params;
    
    const staff = await Staff.findById(staffId);
    if (!staff || !staff.isActive) {
      return res.status(404).json({ 
        success: false, 
        message: 'Staff not found or inactive' 
      });
    }
    
    const availableDates = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    for (let i = 0; i < 30; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(today.getDate() + i);
      
      const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const dayName = dayNames[checkDate.getDay()];
      const schedule = staff.weeklySchedule.find(s => s.day === dayName);
      
      if (schedule && schedule.isAvailable) {
        availableDates.push({
          date: checkDate.toISOString().split('T')[0],
          dayName: dayName,
          dayDisplay: checkDate.toLocaleDateString('en-US', { 
            weekday: 'long', 
            month: 'short', 
            day: 'numeric' 
          })
        });
      }
    }
    
    res.json({ success: true, data: availableDates });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/available-slots', async (req, res) => {
  try {
    const { staffId, date, serviceId } = req.query;
    
    if (!staffId || !date || !serviceId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Missing required parameters' 
      });
    }
    
    const [staff, service] = await Promise.all([
      Staff.findById(staffId),
      Service.findById(serviceId)
    ]);
    
    if (!staff || !staff.isActive) {
      return res.status(404).json({ 
        success: false, 
        message: 'Staff not found or inactive' 
      });
    }
    
    if (!service || !service.isActive) {
      return res.status(404).json({ 
        success: false, 
        message: 'Service not found or inactive' 
      });
    }
    
    const appointmentDate = new Date(date);
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = dayNames[appointmentDate.getDay()];
    const daySchedule = staff.weeklySchedule.find(s => s.day === dayName);
    
    if (!daySchedule || !daySchedule.isAvailable) {
      return res.json({ 
        success: true, 
        data: [],
        message: 'Staff not available on this day' 
      });
    }
    
    const allSlots = generateTimeSlots(
      daySchedule.startTime,
      daySchedule.endTime,
      service.duration,
      daySchedule.breakStart,
      daySchedule.breakEnd
    );
    
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    
    const existingAppointments = await Appointment.find({
      staff: staffId,
      appointmentDate: { $gte: startOfDay, $lte: endOfDay },
      status: { $in: ['pending', 'confirmed', 'in-progress'] }
    }).select('startTime endTime');
    
    if (existingAppointments.length >= staff.maxAppointmentsPerDay) {
      return res.json({ 
        success: true, 
        data: [],
        message: 'Staff fully booked for this day' 
      });
    }
    
    const availableSlots = allSlots.filter(slot => {
      const hasConflict = existingAppointments.some(apt => {
        return slot.startTime < apt.endTime && slot.endTime > apt.startTime;
      });
      return !hasConflict;
    }).map(slot => ({
      ...slot,
      displayTime: formatDisplayTime(slot.startTime)
    }));
    
    res.json({ 
      success: true, 
      data: availableSlots,
      totalAvailable: availableSlots.length,
      staffInfo: {
        name: `${staff.firstName} ${staff.lastName}`,
        maxAppointments: staff.maxAppointmentsPerDay,
        currentBookings: existingAppointments.length,
        remainingSlots: staff.maxAppointmentsPerDay - existingAppointments.length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authMiddleware, async (req, res) => {
  try {
    const {
      pet, service, staff, appointmentDate, startTime, endTime,
      slotId, selectedStyle, selectedAddons, notes, paymentMethod,
      totalPrice, notificationPreferences, termsAgreement,
      isBoarding, boardingStartDate, boardingEndDate, boardingNights,
      requiresPrePayment, paymentStatus, birthdayDiscount, customerDiscount
    } = req.body;

    const userId = req.user.id || req.user.userId;

    if (!pet || !service || !staff || !appointmentDate || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    const [serviceDoc, petDoc] = await Promise.all([
      Service.findById(service),
      Pet.findById(pet)
    ]);

    if (!serviceDoc || !petDoc) {
      return res.status(404).json({
        success: false,
        message: 'Service or Pet not found'
      });
    }

    const isBoardingService = serviceDoc.serviceName.toLowerCase().includes('boarding');
    
    const basePrice = petDoc.type === 'dog' || petDoc.type === 'Dog' 
      ? Number(serviceDoc.dogPrice) || 0
      : Number(serviceDoc.catPrice || serviceDoc.dogPrice) || 0;
    
    const subtotal = Number(totalPrice) || basePrice;
    
    const appointmentData = {
      user: userId,
      pet, service, staff,
      appointmentDate, startTime, endTime,
      slotId: slotId || null,
      selectedStyle: selectedStyle || null,
      selectedAddons: selectedAddons || [],
      notes: notes || '',
      paymentMethod: paymentMethod || 'cash',
      totalPrice: subtotal,
      subtotal: subtotal,
      status: 'pending',
      paymentStatus: paymentStatus || 'pending',
      
      notificationPreferences: {
        email: Boolean(notificationPreferences?.email === true || 
                      notificationPreferences?.email === 'true' ||
                      notificationPreferences?.email === 1 ||
                      notificationPreferences?.email === '1'),
        sms: Boolean(notificationPreferences?.sms === true || 
                    notificationPreferences?.sms === 'true' ||
                    notificationPreferences?.sms === 1 ||
                    notificationPreferences?.sms === '1')
      },
      
      termsAgreement: {
        accepted: Boolean(termsAgreement?.accepted === true || 
                         termsAgreement?.accepted === 'true' ||
                         termsAgreement?.accepted === 1 ||
                         termsAgreement?.accepted === '1'),
        acceptedAt: new Date(),
        ipAddress: req.ip || req.connection?.remoteAddress || 'Unknown',
        userAgent: req.headers['user-agent'] || 'Unknown'
      }
    };

    if (birthdayDiscount && birthdayDiscount.applied) {
      const bdPercentage = Number(birthdayDiscount.percentage) || 30;
      const bdAmount = Math.round((subtotal * bdPercentage) / 100);
      
      appointmentData.birthdayDiscount = {
        applied: true,
        percentage: bdPercentage,
        amount: bdAmount,
        petName: birthdayDiscount.petName || petDoc.name,
        message: birthdayDiscount.message || `🎉 ${petDoc.name}'s Birthday Week - ${bdPercentage}% OFF!`
      };
    } else {
      appointmentData.birthdayDiscount = {
        applied: false, percentage: 0, amount: 0, petName: '', message: ''
      };
    }

    if (customerDiscount && customerDiscount.applied) {
      const cdPercentage = Number(customerDiscount.percentage) || 0;
      const cdAmount = Math.round((subtotal * cdPercentage) / 100);
      
      appointmentData.customerDiscount = {
        applied: true,
        type: customerDiscount.type || 'none',
        percentage: cdPercentage,
        amount: cdAmount,
        message: customerDiscount.message || ''
      };
    } else {
      appointmentData.customerDiscount = {
        applied: false, type: 'none', percentage: 0, amount: 0, message: ''
      };
    }

    const totalDiscountAmount = (appointmentData.birthdayDiscount.amount || 0) + 
                                (appointmentData.customerDiscount.amount || 0);
    const finalPrice = Math.max(0, subtotal - totalDiscountAmount);
    
    appointmentData.totalDiscountAmount = totalDiscountAmount;
    appointmentData.finalPrice = finalPrice;

    if (isBoarding === true && boardingStartDate && boardingEndDate && boardingNights) {
      const roomAddon = selectedAddons?.find(a => 
        a.name.toLowerCase().includes('room') || 
        a.name.toLowerCase().includes('suite') ||
        a.name.toLowerCase().includes('deluxe') ||
        a.name.toLowerCase().includes('vip')
      );
      
      if (roomAddon) {
        const availabilityCheck = await checkRoomAvailabilityForBooking(
          service, roomAddon.addonId, boardingStartDate, boardingEndDate
        );
        
        if (!availabilityCheck.available) {
          return res.status(400).json({
            success: false,
            message: '🏠 Room Not Available',
            reason: availabilityCheck.reason,
            details: {
              date: availabilityCheck.date,
              booked: availabilityCheck.booked,
              total: availabilityCheck.total
            }
          });
        }
      }
      
      appointmentData.isBoarding = true;
      appointmentData.boardingStartDate = boardingStartDate;
      appointmentData.boardingEndDate = boardingEndDate;
      appointmentData.boardingNights = boardingNights;
      appointmentData.requiresPrePayment = requiresPrePayment === true;
    }
    
    console.log('📝 Creating appointment with data:', {
      userId: appointmentData.user,
      notifications: appointmentData.notificationPreferences,
      termsAgreed: appointmentData.termsAgreement.accepted,
      subtotal: appointmentData.subtotal,
      finalPrice: appointmentData.finalPrice
    });
    
    const newAppointment = new Appointment(appointmentData);
    await newAppointment.save();
    

    try {
      const populatedAppointment = await Appointment.findById(newAppointment._id)
        .populate('user', 'firstName lastName email phone')
        .populate('pet', 'name type breed')
        .populate('service', 'serviceName')
        .populate('staff', 'firstName lastName');
      
      console.log('📧 Populated appointment:', {
        id: populatedAppointment._id,
        userEmail: populatedAppointment.user?.email,
        emailPref: populatedAppointment.notificationPreferences?.email,
        smsPref: populatedAppointment.notificationPreferences?.sms
      });
      
      const confirmationResult = await sendBookingConfirmation(populatedAppointment);
      
      if (confirmationResult.emailSent) {
      }
      if (confirmationResult.smsSent) {
      }
      
      const shopNotification = await sendShopBookingNotification(populatedAppointment);
      
      if (shopNotification.shopEmailSent) {
      } else {
      }
      
    } catch (emailError) {
    }

    if (isBoardingService && boardingStartDate && boardingEndDate) {
      const startDate = new Date(boardingStartDate);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(boardingEndDate);
      endDate.setHours(0, 0, 0, 0);
      
      const roomAddon = selectedAddons?.find(a => 
        a.name.toLowerCase().includes('room') || 
        a.name.toLowerCase().includes('suite')
      );
      
      if (roomAddon && roomAddon.addonId) {
        let currentDate = new Date(startDate);
        
        while (currentDate < endDate) {
          const nextDay = new Date(currentDate);
          nextDay.setDate(nextDay.getDate() + 1);
          
          try {
            const slot = await Slot.findOne({
              date: { $gte: currentDate, $lt: nextDay },
              service: service,
              timeSlot: 'ALL_DAY',
              'roomInfo.roomId': roomAddon.addonId.toString()
            });
            
            if (slot && slot.roomInfo) {
              slot.roomInfo.bookedSlots = (slot.roomInfo.bookedSlots || 0) + 1;
              slot.roomInfo.availableSlots = Math.max(0, slot.roomInfo.availableSlots - 1);
              
              if (slot.roomInfo.availableSlots === 0) {
                slot.isBooked = true;
                slot.isAvailable = false;
              }
              
              await slot.save();
            }
          } catch (slotError) {
          }
          
          currentDate.setDate(currentDate.getDate() + 1);
        }
      }
    } else if (slotId) {
      try {
        const slot = await Slot.findById(slotId);
        if (slot) {
          slot.isBooked = true;
          slot.isAvailable = false;
          slot.appointmentId = newAppointment._id;
          await slot.save();
        }
      } catch (slotError) {
      }
    }

    const savedAppointment = await Appointment.findById(newAppointment._id);

    
    res.status(201).json({
      success: true,
      message: 'Appointment created successfully',
      data: savedAppointment
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating appointment',
      error: error.message
    });
  }
});

router.get('/all', authMiddleware, async (req, res) => {
  try {
    const { status, date, staffId } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    if (staffId) filter.staff = staffId;
    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      filter.appointmentDate = { $gte: startOfDay, $lte: endOfDay };
    }
    
    const appointments = await Appointment.find(filter)
      .populate('user', 'firstName lastName email phone')
      .populate('pet', 'name type breed')
      .populate('service', 'serviceName dogPrice catPrice duration hasStyles styles addons')
      .populate('staff', 'firstName lastName')
      .sort({ appointmentDate: 1, startTime: 1 });
    
    res.json({ success: true, data: appointments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/my-appointments', authMiddleware, async (req, res) => {
  try {
    const userId = req.user._id || req.user.userId;
    
    const appointments = await Appointment.find({ user: userId })
      .populate('pet', 'name type breed')
      .populate('service', 'serviceName dogPrice catPrice duration hasStyles styles addons')
      .populate('staff', 'firstName lastName')
      .sort({ appointmentDate: -1, startTime: -1 });
    
    res.json({ success: true, data: appointments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID format'
      });
    }
    
    const appointments = await Appointment.find({ user: userId })
      .populate('pet', 'name type breed age')
      .populate('service', 'serviceName dogPrice catPrice duration')
      .populate('staff', 'firstName lastName')
      .sort({ appointmentDate: -1, startTime: -1 })
      .lean();
    
    res.json({ 
      success: true, 
      data: appointments,
      count: appointments.length
    });
    
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching appointments',
      error: error.message 
    });
  }
});

router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('user', 'firstName lastName email phone')
      .populate('pet', 'name type breed age')
      .populate('service', 'serviceName dogPrice catPrice duration hasStyles styles addons')
      .populate('staff', 'firstName lastName role');
    
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }
    
    res.json({ success: true, data: appointment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;
    
    const validStatuses = ['pending', 'confirmed', 'in-progress', 'completed', 'cancelled', 'checked-in', 'checked-out'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ 
        success: false, 
        message: `Invalid status: ${status}` 
      });
    }
    
    const appointment = await Appointment.findById(id)
      .populate('service')
      .populate('user', 'firstName lastName email phone')
      .populate('pet', 'name type breed')
      .populate('staff', 'firstName lastName');
    
    if (!appointment) {
      return res.status(404).json({ 
        success: false, 
        message: 'Appointment not found' 
      });
    }
    
    const oldStatus = appointment.status;
    const isBoarding = appointment.isBoarding || appointment.service?.serviceName?.toLowerCase().includes('boarding');
    
    if (status === 'checked-out' && isBoarding) {
      appointment.status = 'completed';
      appointment.completedAt = new Date();
      
      const checkOutNote = `Checked out on ${new Date().toLocaleString()}`;
      appointment.adminNotes = adminNotes 
        ? `${checkOutNote}\n${adminNotes}` 
        : checkOutNote;
      
      
    } else {
      appointment.status = status;
      
      if (adminNotes) {
        appointment.adminNotes = adminNotes;
      }
      
      if (status === 'completed') {
        appointment.completedAt = new Date();
      }
    }
    
    await appointment.save();
    
    try {
      if (appointment.status === 'confirmed') {
        await sendConfirmedNotification(appointment);
      } else if (appointment.status === 'in-progress' || appointment.status === 'checked-in') {
        await sendInProgressNotification(appointment);
      } else if (appointment.status === 'completed' || status === 'checked-out') {
        await sendCompletedNotification(appointment);
      }
    } catch (notifError) {
    }
    
    
    res.json({ 
      success: true, 
      message: `Status updated successfully to ${appointment.status}`, 
      data: appointment 
    });
    
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Failed to update status',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});


router.patch('/:id/cancel', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, cancelledBy } = req.body;
    
    const appointment = await Appointment.findById(id)
      .populate('service')
      .populate('user', 'firstName lastName email phone')
      .populate('pet', 'name type breed')
      .populate('staff', 'firstName lastName');
    
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }
    
    const now = new Date();
    const appointmentDateTime = new Date(appointment.appointmentDate);
    const [hours, minutes] = appointment.startTime.split(':');
    appointmentDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    
    const hoursDiff = (appointmentDateTime - now) / (1000 * 60 * 60);
    
    
    if (hoursDiff < 2 && cancelledBy === 'user') {
      return res.status(400).json({
        success: false,
        message: '⚠️ Cannot cancel within 2 hours of appointment. Please contact us directly.',
        hoursDiff: hoursDiff.toFixed(2)
      });
    }
    
    const isBoardingService = appointment.isBoarding || 
                              appointment.service?.serviceName?.toLowerCase().includes('boarding');
    
    appointment.status = 'cancelled';
    appointment.cancellationReason = reason;
    appointment.cancelledBy = cancelledBy || 'user';
    appointment.cancelledAt = new Date();
    
    if (isBoardingService && appointment.boardingStartDate && appointment.boardingEndDate) {
      
      const startDate = new Date(appointment.boardingStartDate);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(appointment.boardingEndDate);
      endDate.setHours(0, 0, 0, 0);
      
      const roomAddon = appointment.selectedAddons?.find(a => 
        a.name.toLowerCase().includes('room') || 
        a.name.toLowerCase().includes('suite')
      );
      
      if (roomAddon && roomAddon.addonId) {
        
        let currentDate = new Date(startDate);
        let releasedCount = 0;
        
        while (currentDate <= endDate) {
          const nextDay = new Date(currentDate);
          nextDay.setDate(nextDay.getDate() + 1);
          
          try {
            const slot = await Slot.findOne({
              date: { $gte: currentDate, $lt: nextDay },
              service: appointment.service._id,
              timeSlot: 'ALL_DAY',
              'roomInfo.roomId': roomAddon.addonId.toString()
            });
            
            if (slot && slot.roomInfo) {
              slot.roomInfo.bookedSlots = Math.max(0, (slot.roomInfo.bookedSlots || 0) - 1);
              slot.roomInfo.availableSlots = Math.min(
                slot.roomInfo.totalSlots, 
                slot.roomInfo.availableSlots + 1
              );
              
              if (slot.roomInfo.availableSlots > 0) {
                slot.isBooked = false;
                slot.isAvailable = true;
              }
              
              await slot.save();
              releasedCount++;
            }
          } catch (slotError) {
          }
          
          currentDate.setDate(currentDate.getDate() + 1);
        }
        
      }
      
    } else if (appointment.slotId) {
      try {
        const slot = await Slot.findById(appointment.slotId);
        if (slot) {
          slot.isBooked = false;
          slot.isAvailable = true;
          slot.appointmentId = null;
          await slot.save();
        }
      } catch (slotError) {
      }
    }
    
    await appointment.save();
    
    try {
      await sendCancelledNotification(appointment, reason, cancelledBy);
    } catch (emailError) {
    }
    
    res.json({ 
      success: true, 
      message: 'Appointment cancelled successfully',
      data: appointment 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/:id/reschedule', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { newDate, newTime, boardingEndDate, boardingNights, slotId, reason, isBoarding } = req.body;
    
    const appointment = await Appointment.findById(id);
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }
    
    const userId = req.user._id || req.user.userId || req.user.id;
    if (appointment.user.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to reschedule this appointment'
      });
    }
    
    if (appointment.status === 'cancelled' || appointment.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: `Cannot reschedule ${appointment.status} appointment`
      });
    }
    
    const now = new Date();
    const appointmentDateTime = new Date(appointment.appointmentDate || appointment.boardingStartDate);
    
    if (appointment.startTime) {
      const [hours, minutes] = appointment.startTime.split(':');
      appointmentDateTime.setHours(parseInt(hours), parseInt(minutes), 0);
    }
    
    const twoHoursBefore = new Date(appointmentDateTime.getTime() - (2 * 60 * 60 * 1000));
    
    if (now >= twoHoursBefore) {
      return res.status(400).json({
        success: false,
        message: 'Cannot reschedule within 2 hours of appointment time'
      });
    }
    
    if (appointment.slotId) {
      try {
        await Slot.findByIdAndUpdate(appointment.slotId, {
          isBooked: false,
          isAvailable: true,
          $unset: { appointmentId: 1 }
        });
      } catch (error) {
      }
    }
    
    if (isBoarding) {
      if (!newDate || !boardingEndDate) {
        return res.status(400).json({
          success: false,
          message: 'Start and end dates are required for boarding'
        });
      }
      
      appointment.boardingStartDate = new Date(newDate);
      appointment.boardingEndDate = new Date(boardingEndDate);
      appointment.boardingNights = boardingNights || 1;
      appointment.appointmentDate = new Date(newDate);
      appointment.slotId = null;
      
    } else {
      if (!newDate || !newTime || !slotId) {
        return res.status(400).json({
          success: false,
          message: 'Date, time, and slot are required'
        });
      }
      
      const newSlot = await Slot.findById(slotId);
      
      if (!newSlot) {
        return res.status(404).json({
          success: false,
          message: 'Selected time slot not found'
        });
      }
      
      if (newSlot.isBooked) {
        return res.status(400).json({
          success: false,
          message: 'Selected time slot is no longer available'
        });
      }
      
      newSlot.isBooked = true;
      newSlot.isAvailable = false;
      newSlot.appointmentId = appointment._id;
      await newSlot.save();
      
      const serviceDuration = appointment.service?.duration || 60;
      const [startHour, startMin] = newTime.split(':').map(Number);
      const endHour = startHour + Math.floor(serviceDuration / 60);
      const endMin = (startMin + serviceDuration % 60) % 60;
      const endTime = `${String(endHour).padStart(2, '0')}:${String(endMin).padStart(2, '0')}`;
      
      appointment.appointmentDate = new Date(newDate);
      appointment.startTime = newTime;
      appointment.endTime = endTime;
      appointment.slotId = slotId;
    }
    
    if (!appointment.rescheduleHistory) {
      appointment.rescheduleHistory = [];
    }
    
    appointment.rescheduleHistory.push({
      previousDate: appointment.isBoarding ? appointment.boardingStartDate : appointment.appointmentDate,
      previousTime: appointment.startTime,
      newDate: new Date(newDate),
      newTime: isBoarding ? null : newTime,
      reason: reason || 'No reason provided',
      rescheduledAt: new Date(),
      rescheduledBy: userId
    });
    
    await appointment.save();
    
    await appointment.populate([
      { path: 'user', select: 'firstName lastName email' },
      { path: 'pet', select: 'name type breed' },
      { path: 'service', select: 'serviceName duration dogPrice catPrice' },
      { path: 'staff', select: 'firstName lastName' }
    ]);
    
    res.json({
      success: true,
      message: 'Appointment rescheduled successfully',
      data: appointment
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error rescheduling appointment',
      error: error.message
    });
  }
});



router.patch('/:id/mark-paid', authMiddleware, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    const paidAmount = appointment.finalPrice || appointment.totalPrice;

    const updatedAppointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          paymentStatus: 'paid',
          totalPrice: paidAmount,
          requiresPrePayment: false,
          updatedAt: new Date()
        }
      },
      { 
        new: true,
        runValidators: false
      }
    ).populate('user pet service staff');

    if (!updatedAppointment) {
      return res.status(404).json({
        success: false,
        message: 'Failed to update appointment'
      });
    }

    console.log('✅ Payment marked as paid:', {
      appointmentId: updatedAppointment._id,
      finalPrice: updatedAppointment.finalPrice,
      paymentStatus: updatedAppointment.paymentStatus
    });

    res.json({
      success: true,
      message: 'Payment confirmed successfully',
      data: updatedAppointment
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to mark appointment as paid'
    });
  }
});



async function checkRoomAvailabilityForBooking(serviceId, roomAddonId, startDate, endDate) {
  try {
    const Service = require('../models/Service');
    const Appointment = require('../models/appointment');
    
    const service = await Service.findById(serviceId);
    if (!service) {
      return { available: false, reason: 'Service not found' };
    }
    
    const room = service.addons.id(roomAddonId);
    if (!room) {
      return { available: false, reason: 'Room not found' };
    }
    
    const totalSlots = room.availableSlots || 0;
    if (totalSlots === 0) {
      return { available: false, reason: 'Room has no available slots configured' };
    }
    
    const existingBookings = await Appointment.find({
      'service': serviceId,
      'status': { $in: ['pending', 'confirmed', 'in-progress'] }
    }).lean();
    
    
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(0, 0, 0, 0);
    
    let currentDate = new Date(start);
    
    while (currentDate <= end) {
      const checkDateStr = currentDate.toISOString().split('T')[0];
      
      const bookedCount = existingBookings.filter(booking => {
        const hasRoom = booking.selectedAddons?.some(addon => 
          addon.addonId?.toString() === roomAddonId.toString()
        );
        
        if (!hasRoom) return false;
        
        if (booking.boardingStartDate && booking.boardingEndDate) {
          const bookingStart = new Date(booking.boardingStartDate);
          bookingStart.setHours(0, 0, 0, 0);
          
          const bookingEnd = new Date(booking.boardingEndDate);
          bookingEnd.setHours(0, 0, 0, 0);
          
          return currentDate >= bookingStart && currentDate <= bookingEnd;
        }
        
        return false;
      }).length;
      
      
      if (bookedCount >= totalSlots) {
        return { 
          available: false, 
          reason: `Room fully booked on ${checkDateStr}`,
          date: checkDateStr,
          booked: bookedCount,
          total: totalSlots
        };
      }
      
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return { available: true };
    
  } catch (error) {
    return { 
      available: false, 
      reason: 'Error checking availability: ' + error.message 
    };
  }
}


router.get('/user/:userId', async (req, res) => {  try {
    const { userId } = req.params;
    
    
    const appointments = await Appointment.find({ user: userId })
      .populate('pet', 'name type breed')
      .populate('service', 'serviceName dogPrice catPrice duration hasStyles styles addons')
      .populate('staff', 'firstName lastName')
      .sort({ appointmentDate: -1, startTime: -1 });
    
    
    res.json({ 
      success: true, 
      data: appointments  
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});
router.get('/user/:userId', authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    
    
    const appointments = await Appointment.find({ user: userId })
      .populate('pet', 'name type breed')
      .populate('service', 'serviceName dogPrice catPrice duration hasStyles styles addons')
      .populate('staff', 'firstName lastName')
      .sort({ appointmentDate: -1, startTime: -1 });
    
    
    res.json({ 
      success: true, 
      data: appointments
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});









module.exports = router;