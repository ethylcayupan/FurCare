const express = require('express');
const router = express.Router();
const Slot = require('../models/Slot');
const Service = require('../models/Service');
const Staff = require('../models/Staff');
const Schedule = require('../models/Schedule');
const Holiday = require('../models/Holiday');
const Appointment = require('../models/appointment');

function getPhilippineDate(date = new Date()) {
  const utcTime = date.getTime() + (date.getTimezoneOffset() * 60000);
  const phTime = utcTime + (8 * 60 * 60 * 1000);
  return new Date(phTime);
}

function getPhilippineDateString(date) {
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  if (typeof date === 'string') date = new Date(date);
  const utcTime = date.getTime() + (date.getTimezoneOffset() * 60000);
  const phTime = utcTime + (8 * 60 * 60 * 1000);
  const phDate = new Date(phTime);
  const yyyy = phDate.getFullYear();
  const mm = String(phDate.getMonth() + 1).padStart(2, '0');
  const dd = String(phDate.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getDayOfWeekPH(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return utcDate.getUTCDay();
}

const timeToMin = (time) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

const formatTime = (h, m) => `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;

const addMinutes = (timeStr, minutes) => {
  const totalMin = timeToMin(timeStr) + minutes;
  return formatTime(Math.floor(totalMin / 60), totalMin % 60);
};

function normalizeDayName(dayName) {
  return dayName.toLowerCase().trim();
}

async function isDateClosed(dateStr) {
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const checkDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
    const nextDay = new Date(Date.UTC(year, month - 1, day + 1, 0, 0, 0, 0));
    
    const holiday = await Holiday.findOne({
      date: { $gte: checkDate, $lt: nextDay },
      autoClose: true
    });
    
    if (holiday) {
      return { isClosed: true, reason: holiday.name, type: 'holiday' };
    }
    
    const dayNamesLower = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayIndex = getDayOfWeekPH(dateStr);
    const dayOfWeekLower = dayNamesLower[dayIndex];
    
    const schedule = await Schedule.findOne({ 
      dayOfWeek: { $regex: new RegExp(`^${dayOfWeekLower}$`, 'i') }
    });
    
    if (!schedule || !schedule.isOpen) {
      return { isClosed: true, reason: 'Closed', type: 'schedule' };
    }
    
    return { isClosed: false, reason: null, type: null };
  } catch (error) {
    return { isClosed: false, reason: null, type: null };
  }
}

router.get('/availability-range', async (req, res) => {
  try {
    const { startDate, endDate, service, staff } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required'
      });
    }

    let start, end;
    
    try {
      start = new Date(startDate + 'T00:00:00Z');
      end = new Date(endDate + 'T23:59:59Z');
      
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new Error('Invalid date format');
      }
    } catch (dateErr) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Use YYYY-MM-DD'
      });
    }


    const holidays = await Holiday.find({
      date: { $gte: start, $lte: end },
      autoClose: true
    }).lean();

    const holidayMap = new Map();
    holidays.forEach(h => {
      const dateStr = getPhilippineDateString(h.date);
      holidayMap.set(dateStr, { name: h.name, reason: h.reason || h.description, type: h.type });
    });

    const schedules = await Schedule.find({}).lean();
    const scheduleMap = {};
    schedules.forEach(s => {
      scheduleMap[normalizeDayName(s.dayOfWeek)] = s;
    });

    const dayNamesLower = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

    const slotQuery = { date: { $gte: start, $lte: end } };
    if (service && service !== '') slotQuery.service = service;
    if (staff && staff !== '') slotQuery.staff = staff;
    slotQuery.$or = [
      { timeSlot: { $ne: 'ALL_DAY' } },
      { roomInfo: { $exists: false } },
      { roomInfo: null }
    ];

    const slots = await Slot.find(slotQuery)
      .populate('service', 'serviceName duration dogPrice catPrice')
      .populate('staff', 'firstName lastName role isActive')
      .lean();

    const validSlots = slots.filter(slot => slot.staff && slot.staff._id);

    const slotIds = validSlots.map(s => s._id.toString());
    const activeAppointments = await Appointment.find({
      slotId: { $in: slotIds },
      status: { $in: ['pending', 'confirmed', 'in-progress'] }
    }).select('slotId').lean();

    const bookedSlotIds = new Set(
      activeAppointments.map(apt => apt.slotId?.toString()).filter(id => id)
    );

    const availabilityMap = {};
    let currentDate = new Date(start);
    
    while (currentDate <= end) {
      const dateStr = getPhilippineDateString(currentDate);
      
      try {
        const dayIndex = getDayOfWeekPH(dateStr);
        const dayOfWeekLower = dayNamesLower[dayIndex];
        const daySchedule = scheduleMap[normalizeDayName(dayOfWeekLower)];
        
        const holiday = holidayMap.get(dateStr);
        const isHoliday = !!holiday;
        const isScheduledOpen = daySchedule && daySchedule.isOpen;
        const isClosed = isHoliday || !isScheduledOpen;
        
        let closureReason = null;
        if (isHoliday) closureReason = holiday.name;
        else if (!isScheduledOpen) closureReason = 'Closed';
        
        availabilityMap[dateStr] = {
          date: dateStr,
          dayOfWeek: dayOfWeekLower,
          isClosed: isClosed,
          isHoliday: isHoliday,
          holidayName: holiday ? holiday.name : null,
          closureReason: closureReason,
          services: {}
        };

        if (!isClosed) {
          const dateSlots = validSlots.filter(s => {
            const slotDateStr = getPhilippineDateString(s.date);
            return slotDateStr === dateStr;
          });

          dateSlots.forEach(slot => {
            const slotIdStr = slot._id.toString();
            const serviceName = slot.service?.serviceName || 'Unknown Service';
            
            slot.isBooked = bookedSlotIds.has(slotIdStr);
            slot.isAvailable = !slot.isBooked;
            
            if (!availabilityMap[dateStr].services[serviceName]) {
              availabilityMap[dateStr].services[serviceName] = [];
            }
            
            availabilityMap[dateStr].services[serviceName].push(slot);
          });
        }
      } catch (dateError) {
      }
      
      currentDate.setDate(currentDate.getDate() + 1);
    }

    res.json({ success: true, data: availabilityMap });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching availability',
      error: error.message
    });
  }
});

router.post('/generate', async (req, res) => {
  try {
    const { serviceId, startDate, endDate } = req.body;
    
    if (!serviceId || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Service ID, start date, and end date are required'
      });
    }
    
    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }
    
    const allStaff = await Staff.find({ isActive: true });
    if (allStaff.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No active staff found'
      });
    }
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    let generatedCount = 0;
    
    const schedules = await Schedule.find({});
    const scheduleMap = {};
    schedules.forEach(s => {
      scheduleMap[normalizeDayName(s.dayOfWeek)] = s;
    });
    
    const dayNamesLower = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    
    for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
      const phDateStr = getPhilippineDateString(new Date(date));
      const dayIndex = getDayOfWeekPH(phDateStr);
      const dayOfWeekLower = dayNamesLower[dayIndex];
      const daySchedule = scheduleMap[normalizeDayName(dayOfWeekLower)];
      
      const openTime = daySchedule?.openTime || '09:00';
      const closeTime = daySchedule?.closeTime || '18:00';
      const breakStart = daySchedule?.breakStart;
      const breakEnd = daySchedule?.breakEnd;
      
      const openMin = timeToMin(openTime);
      const closeMin = timeToMin(closeTime);
      const duration = service.duration;
      
      for (const staff of allStaff) {
        const slotsToCreate = [];
        let currentMin = openMin;
        
        while (currentMin + duration <= closeMin) {
          const startTime = formatTime(Math.floor(currentMin / 60), currentMin % 60);
          const endTime = addMinutes(startTime, duration);
          const timeSlot = `${startTime}-${endTime}`;
          
          if (breakStart && breakEnd) {
            const breakStartMin = timeToMin(breakStart);
            const breakEndMin = timeToMin(breakEnd);
            
            const overlapsBreak = (currentMin >= breakStartMin && currentMin < breakEndMin) ||
                                 (currentMin + duration > breakStartMin && currentMin + duration <= breakEndMin) ||
                                 (currentMin <= breakStartMin && currentMin + duration >= breakEndMin);
            
            if (overlapsBreak) {
              currentMin += duration;
              continue;
            }
          }
          
          slotsToCreate.push({
            date: new Date(date),
            timeSlot,
            service: serviceId,
            staff: staff._id,
            isAvailable: true,
            isBooked: false
          });
          
          currentMin += duration;
        }
        
        if (slotsToCreate.length > 0) {
          try {
            const existingSlots = await Slot.find({
              date: new Date(date),
              service: serviceId,
              staff: staff._id,
              timeSlot: { $in: slotsToCreate.map(s => s.timeSlot) }
            }).lean();
            
            const existingTimeSlots = new Set(existingSlots.map(s => s.timeSlot));
            const newSlots = slotsToCreate.filter(s => !existingTimeSlots.has(s.timeSlot));
            
            if (newSlots.length > 0) {
              await Slot.insertMany(newSlots, { ordered: false });
              generatedCount += newSlots.length;
            }
          } catch (error) {
            if (error.code !== 11000) {
            }
          }
        }
      }
    }
    
    res.json({
      success: true,
      message: `Generated ${generatedCount} slots`,
      generated: generatedCount
    });
    
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

router.post('/auto-fill-missing', async (req, res) => {
  try {
    const { startDate, endDate } = req.body;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required'
      });
    }
    
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    
    const [allServices, allStaff] = await Promise.all([
      Service.find({ isActive: { $ne: false } }),
      Staff.find({ isActive: true })
    ]);
    
    const groomingServices = allServices.filter(s => 
      !s.serviceName.toLowerCase().includes('boarding')
    );
    
    if (groomingServices.length === 0) {
      return res.status(400).json({ success: false, message: 'No active grooming services' });
    }
    
    if (allStaff.length === 0) {
      return res.status(400).json({ success: false, message: 'No active staff' });
    }
    
    const existingSlots = await Slot.find({
      date: { $gte: start, $lte: end },
      $or: [
        { timeSlot: { $ne: 'ALL_DAY' } },
        { roomInfo: { $exists: false } },
        { roomInfo: null }
      ]
    }).lean();
    
    const existingMap = new Set();
    existingSlots.forEach(slot => {
      const dateStr = new Date(slot.date).toISOString().split('T')[0];
      const key = `${slot.service}_${slot.staff}_${dateStr}_${slot.timeSlot}`;
      existingMap.add(key);
    });
    
    const schedules = await Schedule.find({});
    const scheduleMap = {};
    schedules.forEach(s => {
      scheduleMap[normalizeDayName(s.dayOfWeek)] = s;
    });
    
    const dayNamesLower = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    
    let generatedCount = 0;
    
    for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
      const dateStr = date.toISOString().split('T')[0];
      const phDateStr = getPhilippineDateString(new Date(date));
      const dayIndex = getDayOfWeekPH(phDateStr);
      const dayOfWeekLower = dayNamesLower[dayIndex];
      const daySchedule = scheduleMap[normalizeDayName(dayOfWeekLower)];
      
      const openTime = daySchedule?.openTime || '09:00';
      const closeTime = daySchedule?.closeTime || '18:00';
      const breakStart = daySchedule?.breakStart;
      const breakEnd = daySchedule?.breakEnd;
      
      for (const service of groomingServices) {
        const openMin = timeToMin(openTime);
        const closeMin = timeToMin(closeTime);
        const duration = service.duration;
        
        const timeSlots = [];
        let currentMin = openMin;
        
        while (currentMin + duration <= closeMin) {
          const startTime = formatTime(Math.floor(currentMin / 60), currentMin % 60);
          const endTime = addMinutes(startTime, duration);
          const timeSlot = `${startTime}-${endTime}`;
          
          if (breakStart && breakEnd) {
            const breakStartMin = timeToMin(breakStart);
            const breakEndMin = timeToMin(breakEnd);
            
            const overlapsBreak = (currentMin >= breakStartMin && currentMin < breakEndMin) ||
                                 (currentMin + duration > breakStartMin && currentMin + duration <= breakEndMin) ||
                                 (currentMin <= breakStartMin && currentMin + duration >= breakEndMin);
            
            if (overlapsBreak) {
              currentMin += duration;
              continue;
            }
          }
          
          timeSlots.push(timeSlot);
          currentMin += duration;
        }
        
        for (const staff of allStaff) {
          const slotsToCreate = [];
          
          for (const timeSlot of timeSlots) {
            const key = `${service._id}_${staff._id}_${dateStr}_${timeSlot}`;
            
            if (!existingMap.has(key)) {
              slotsToCreate.push({
                date: new Date(date),
                timeSlot,
                service: service._id,
                staff: staff._id,
                isAvailable: true,
                isBooked: false
              });
            }
          }
          
          if (slotsToCreate.length > 0) {
            try {
              await Slot.insertMany(slotsToCreate, { ordered: false });
              generatedCount += slotsToCreate.length;
            } catch (error) {
              if (error.code !== 11000) {
              }
            }
          }
        }
      }
    }
    
    res.json({
      success: true,
      message: `Auto-filled ${generatedCount} missing slots`,
      generated: generatedCount
    });
    
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message
    });
  }
});

router.get('/', async (req, res) => {
  try {
    const { startDate, endDate, service, staff } = req.query;
    const filter = {};
    
    if (startDate && endDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.date = { $gte: start, $lte: end };
    }
    
    if (service) filter.service = service;
    if (staff) filter.staff = staff;
    
    const slots = await Slot.find(filter)
      .populate('service')
      .populate('staff')
      .sort({ date: 1, timeSlot: 1 })
      .limit(5000)
      .lean();
    
    res.json(slots);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const slot = await Slot.findById(req.params.id);
    if (!slot) return res.status(404).json({ success: false, message: 'Slot not found' });
    if (slot.isBooked) return res.status(400).json({ success: false, message: 'Cannot delete booked slot' });
    await Slot.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Slot deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/bulk-delete', async (req, res) => {
  try {
    const { slotIds } = req.body;
    if (!slotIds || !Array.isArray(slotIds)) {
      return res.status(400).json({ success: false, message: 'Invalid slot IDs' });
    }
    const result = await Slot.deleteMany({ _id: { $in: slotIds }, isBooked: false });
    res.json({ success: true, message: `Deleted ${result.deletedCount} slots`, deletedCount: result.deletedCount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});







function timeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}


router.get('/available', async (req, res) => {
  try {
    const { date, serviceId, staffId } = req.query;
    
    if (!date || !serviceId) {
      return res.status(400).json({
        success: false,
        message: 'Date and service ID are required'
      });
    }

    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    const closureInfo = await isDateClosed(date);
    if (closureInfo.isClosed) {
      return res.json({
        success: true,
        slots: [],
        message: `Shop is closed: ${closureInfo.reason}`,
        reason: closureInfo.type === 'holiday' ? 'Holiday' : 'Not operating on this day'
      });
    }

    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(checkDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const query = {
      date: { $gte: checkDate, $lt: nextDay },
      service: serviceId,
      $or: [
        { timeSlot: { $ne: 'ALL_DAY' } },
        { roomInfo: { $exists: false } },
        { roomInfo: null }
      ]
    };

    if (staffId) {
      query.staff = staffId;
    }

    const slots = await Slot.find(query)
      .populate('service', 'serviceName duration')
      .populate('staff', 'firstName lastName isActive')
      .lean();

    const validSlots = slots.filter(slot => 
      slot.staff && slot.staff.isActive
    );

    if (validSlots.length === 0) {
      return res.json({
        success: true,
        slots: [],
        message: 'No slots available for this date and service'
      });
    }

    const activeAppointments = await Appointment.find({
      appointmentDate: { $gte: checkDate, $lt: nextDay },
      status: { $in: ['pending', 'confirmed', 'in-progress'] }
    }).populate('service', 'serviceName').select('slotId staff startTime endTime service').lean();

    
    activeAppointments.forEach(apt => {
    });

    const bookedTimesByStaff = {};
    activeAppointments.forEach(apt => {
      const visitorStaffId = apt.staff?.toString();
      if (visitorStaffId && apt.startTime && apt.endTime) {
        if (!bookedTimesByStaff[visitorStaffId]) {
          bookedTimesByStaff[visitorStaffId] = [];
        }
        bookedTimesByStaff[visitorStaffId].push({
          startMin: timeToMinutes(apt.startTime),
          endMin: timeToMinutes(apt.endTime),
          startTime: apt.startTime,
          endTime: apt.endTime,
          serviceName: apt.service?.serviceName || 'Unknown'
        });
      }
    });

    Object.entries(bookedTimesByStaff).forEach(([visitorStaffId, times]) => {
      times.forEach(t => {
      });
    });

    const enrichedSlots = validSlots.map(slot => {
      const slotIdStr = slot._id.toString();
      const staffIdStr = slot.staff._id.toString();
      const [slotStart, slotEnd] = slot.timeSlot.split('-');
      const slotStartMin = timeToMinutes(slotStart);
      const slotEndMin = timeToMinutes(slotEnd);
      
      let isBooked = false;
      let bookedReason = null;
      
      if (bookedTimesByStaff[staffIdStr]) {
        const overlappingBooking = bookedTimesByStaff[staffIdStr].find(booked => {
          const hasOverlap = (
            (slotStartMin >= booked.startMin && slotStartMin < booked.endMin) ||  
            (slotEndMin > booked.startMin && slotEndMin <= booked.endMin) ||      
            (slotStartMin <= booked.startMin && slotEndMin >= booked.endMin)
          );
          return hasOverlap;
        });
        
        if (overlappingBooking) {
          isBooked = true;
          bookedReason = `${overlappingBooking.serviceName} at ${overlappingBooking.startTime}-${overlappingBooking.endTime}`;
        }
      }
      
      if (isBooked) {
      } else {
      }
      
      return {
        ...slot,
        _id: slot._id,
        isBooked: isBooked,
        isAvailable: !isBooked,
        shouldHide: false,
        blockedBy: bookedReason 
      };
    });

    const bookedCount = enrichedSlots.filter(s => s.isBooked).length;
    const availableCount = enrichedSlots.filter(s => !s.isBooked).length;


    res.json({
      success: true,
      slots: enrichedSlots,
      totalSlots: enrichedSlots.length,
      availableSlots: availableCount,
      bookedSlots: bookedCount
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching available slots',
      error: error.message
    });
  }
});



router.get('/debug/check-slots', async (req, res) => {
  try {
    const { serviceId, date } = req.query;
    
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(checkDate);
    nextDay.setDate(nextDay.getDate() + 1);
    
    const allSlots = await Slot.find({
      date: { $gte: checkDate, $lt: nextDay }
    })
    .populate('service', 'serviceName')
    .populate('staff', 'firstName lastName isActive')
    .lean();
    
    const serviceSlots = serviceId 
      ? allSlots.filter(s => s.service && s.service._id.toString() === serviceId)
      : allSlots;
    
    const slotIds = serviceSlots.map(s => s._id.toString());
    const appointments = await Appointment.find({
      slotId: { $in: slotIds },
      status: { $in: ['pending', 'confirmed', 'in-progress'] }
    }).select('slotId status').lean();
    
    const bookedSlotIds = new Set(appointments.map(a => a.slotId?.toString()));
    
    const byStaff = {};
    serviceSlots.forEach(slot => {
      if (!slot.staff) return;
      
      const staffId = slot.staff._id.toString();
      const staffName = `${slot.staff.firstName} ${slot.staff.lastName}`;
      
      if (!byStaff[staffId]) {
        byStaff[staffId] = {
          name: staffName,
          isActive: slot.staff.isActive,
          total: 0,
          booked: 0,
          available: 0,
          slots: []
        };
      }
      
      const isBooked = bookedSlotIds.has(slot._id.toString());
      byStaff[staffId].total++;
      if (isBooked) byStaff[staffId].booked++;
      else byStaff[staffId].available++;
      
      byStaff[staffId].slots.push({
        timeSlot: slot.timeSlot,
        isBooked,
        isAvailable: !isBooked
      });
    });
    
    res.json({
      success: true,
      date: date,
      totalSlots: serviceSlots.length,
      totalBooked: appointments.length,
      staffBreakdown: byStaff,
      services: [...new Set(serviceSlots.map(s => s.service?.serviceName).filter(Boolean))]
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

router.patch('/:slotId/book', async (req, res) => {
  try {
    const { slotId } = req.params;
    const { appointmentId } = req.body;
    
    const slot = await Slot.findById(slotId);
    if (!slot) {
      return res.status(404).json({
        success: false,
        message: 'Slot not found'
      });
    }
    
    if (slot.isBooked) {
      return res.status(400).json({
        success: false,
        message: 'Slot is already booked'
      });
    }
    
    slot.isBooked = true;
    slot.isAvailable = false;
    slot.appointmentId = appointmentId;
    await slot.save();
    
    res.json({
      success: true,
      message: 'Slot marked as booked',
      data: slot
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;