const express = require('express');
const router = express.Router();
const Service = require('../models/Service');
const Appointment = require('../models/appointment');
const Schedule = require('../models/Schedule');
const Holiday = require('../models/Holiday');

function getPhilippineDate(date = new Date()) {
  const utcTime = date.getTime() + (date.getTimezoneOffset() * 60000);
  const phTime = utcTime + (8 * 60 * 60 * 1000);
  return new Date(phTime);
}

function getPhilippineDateString(date) {
  const phDate = getPhilippineDate(date);
  const yyyy = phDate.getFullYear();
  const mm = String(phDate.getMonth() + 1).padStart(2, '0');
  const dd = String(phDate.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getDayOfWeekPH(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const phDate = new Date(year, month - 1, day);
  return phDate.getDay();
}

function getDayNameFromDate(dateStr) {
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayIndex = getDayOfWeekPH(dateStr);
  return dayNames[dayIndex];
}

router.get('/rooms/availability-range', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required'
      });
    }

    const boardingService = await Service.findOne({ 
      serviceName: { $regex: /boarding/i },
      isActive: true 
    });

    if (!boardingService) {
      return res.json({
        success: false,
        message: 'Pet Boarding service not found'
      });
    }

    const rooms = boardingService.addons.filter(addon => 
      addon.name.toLowerCase().includes('room')
    );

    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    const holidays = await Holiday.find({
      date: { $gte: start, $lte: end },
      autoClose: true
    });

    const holidayMap = new Map();
    holidays.forEach(h => {
      const dateStr = getPhilippineDateString(h.date);
      holidayMap.set(dateStr, {
        name: h.name,
        reason: h.reason || h.description,
        type: h.type
      });
    });

    const schedules = await Schedule.find({});
    const scheduleMap = {};
    schedules.forEach(s => {
      scheduleMap[s.dayOfWeek] = s;
    });

    const bookings = await Appointment.find({
      'service': boardingService._id,
      'status': { $in: ['pending', 'confirmed', 'in-progress'] }
    }).select('appointmentDate boardingStartDate boardingEndDate selectedAddons status').lean();


    const availabilityMap = {};
    const dayNamesLower = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    
    let currentDate = new Date(start);
    
    while (currentDate <= end) {
      const dateStr = getPhilippineDateString(currentDate);
      
      const dayIndex = getDayOfWeekPH(dateStr);
      const dayOfWeekLower = dayNamesLower[dayIndex];
      const dayOfWeekDisplay = getDayNameFromDate(dateStr);
      const daySchedule = scheduleMap[dayOfWeekLower];
      
      const holiday = holidayMap.get(dateStr);
      const isHoliday = !!holiday;
      const isScheduledOpen = daySchedule && daySchedule.isOpen;
      const isClosed = isHoliday || !isScheduledOpen;
      let closureReason = null;
      
      if (isHoliday) {
        closureReason = holiday.name;
      } else if (!isScheduledOpen) {
        closureReason = `Closed on ${dayOfWeekDisplay}s`;
      }
      
      availabilityMap[dateStr] = {
        date: dateStr,
        dayOfWeek: dayOfWeekLower,
        dayOfWeekDisplay: dayOfWeekDisplay,
        isClosed: isClosed,
        isHoliday: isHoliday,
        holidayName: holiday ? holiday.name : null,
        closureReason: closureReason,
        rooms: {}
      };

      rooms.forEach(room => {
        const checkDateObj = new Date(dateStr);
        checkDateObj.setHours(0, 0, 0, 0);
        
        const roomBookings = bookings.filter(b => {
          const hasRoom = b.selectedAddons?.some(addon => 
            addon.addonId?.toString() === room._id.toString()
          );
          
          if (!hasRoom) return false;
          
          if (b.boardingStartDate && b.boardingEndDate) {
            const startDate = new Date(b.boardingStartDate);
            startDate.setHours(0, 0, 0, 0);
            const endDate = new Date(b.boardingEndDate);
            endDate.setHours(0, 0, 0, 0);
            
            return checkDateObj >= startDate && checkDateObj < endDate;
          }
          
          return false;
        });

        const totalSlots = room.availableSlots || 0;
        const bookedSlots = isClosed ? 0 : roomBookings.length;
        const availableSlots = isClosed ? 0 : Math.max(0, totalSlots - bookedSlots);

        if (bookedSlots > 0) {
        }

        availabilityMap[dateStr].rooms[room._id.toString()] = {
          roomName: room.name,
          roomPrice: room.price,
          totalSlots,
          bookedSlots,
          availableSlots
        };
      });
      
      currentDate.setDate(currentDate.getDate() + 1);
    }

    res.json({
      success: true,
      data: availabilityMap
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

router.get('/rooms', async (req, res) => {
  try {
    const { date, includeInQuickView } = req.query;
    
    const boardingService = await Service.findOne({ 
      serviceName: { $regex: /boarding/i },
      isActive: true 
    });

    if (!boardingService) {
      return res.json({
        success: false,
        message: 'Pet Boarding service not found'
      });
    }

    const rooms = boardingService.addons
      .filter(addon => addon.name.toLowerCase().includes('room'))
      .map(room => ({
        _id: room._id,
        name: room.name,
        description: room.description,
        price: room.price,
        totalSlots: room.availableSlots || 0,
        configuredSlots: room.availableSlots || 0
      }));

    if (date && includeInQuickView !== 'true') {
      for (const room of rooms) {
        const availability = await getRealTimeRoomAvailability(
          boardingService._id,
          room._id,
          date
        );

        room.bookedSlots = availability.booked;
        room.availableSlots = availability.available;
        room.isClosed = availability.isClosed;
        room.closureReason = availability.reason;
      }
    } else if (includeInQuickView === 'true') {
      rooms.forEach(room => {
        delete room.totalSlots;
        delete room.configuredSlots;
        delete room.availableSlots;
        delete room.bookedSlots;
      });
    }

    res.json({
      success: true,
      data: {
        serviceId: boardingService._id,
        serviceName: boardingService.serviceName,
        basePrice: boardingService.dogPrice,
        rooms
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching room availability',
      error: error.message
    });
  }
});

router.get('/rooms/:roomId/check-availability', async (req, res) => {
  try {
    const { roomId } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Date is required'
      });
    }

    const boardingService = await Service.findOne({ 
      serviceName: { $regex: /boarding/i },
      isActive: true 
    });

    if (!boardingService) {
      return res.status(404).json({
        success: false,
        message: 'Pet Boarding service not found'
      });
    }

    const room = boardingService.addons.id(roomId);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    const availability = await getRealTimeRoomAvailability(
      boardingService._id,
      roomId,
      date
    );

    res.json({
      success: true,
      available: availability.available > 0 && !availability.isClosed,
      data: {
        roomId: room._id,
        roomName: room.name,
        date: date,
        totalSlots: availability.total,
        bookedSlots: availability.booked,
        availableSlots: availability.available,
        isClosed: availability.isClosed,
        closureReason: availability.reason
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error checking availability',
      error: error.message
    });
  }
});

async function getRealTimeRoomAvailability(serviceId, roomId, dateStr) {
  try {
    const service = await Service.findById(serviceId);
    if (!service) return { total: 0, booked: 0, available: 0, isClosed: true };

    const room = service.addons.id(roomId);
    if (!room) return { total: 0, booked: 0, available: 0, isClosed: true };

    const [year, month, day] = dateStr.split('-').map(Number);
    const checkDate = new Date(year, month - 1, day, 0, 0, 0, 0);

    const nextDay = new Date(checkDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const holiday = await Holiday.findOne({
      date: { $gte: checkDate, $lt: nextDay },
      autoClose: true
    });

    if (holiday) {
      return {
        total: room.availableSlots || 0,
        booked: 0,
        available: 0,
        isClosed: true,
        reason: holiday.name
      };
    }

    const dayNamesLower = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayIndex = getDayOfWeekPH(dateStr);
    const dayOfWeekLower = dayNamesLower[dayIndex];
    const dayOfWeekDisplay = getDayNameFromDate(dateStr);
    
    const schedule = await Schedule.findOne({ dayOfWeek: dayOfWeekLower });
    
    if (!schedule || !schedule.isOpen) {
      return {
        total: room.availableSlots || 0,
        booked: 0,
        available: 0,
        isClosed: true,
        reason: `Closed on ${dayOfWeekDisplay}s`
      };
    }

    const appointments = await Appointment.find({
      'service': serviceId,
      'status': { $in: ['pending', 'confirmed', 'in-progress'] }
    }).lean();

    const bookedCount = appointments.filter(apt => {
      const hasRoom = apt.selectedAddons?.some(addon => 
        addon.addonId?.toString() === roomId.toString()
      );
      
      if (!hasRoom) return false;
      
      if (apt.boardingStartDate && apt.boardingEndDate) {
        const bookingStart = new Date(apt.boardingStartDate);
        bookingStart.setHours(0, 0, 0, 0);
        
        const bookingEnd = new Date(apt.boardingEndDate);
        bookingEnd.setHours(0, 0, 0, 0);
        
        return checkDate >= bookingStart && checkDate < bookingEnd;
      }
      
      return false;
    }).length;

    console.log(`📊 Room "${room.name}" on ${dateStr}:`, {
      total: room.availableSlots,
      booked: bookedCount,
      available: Math.max(0, (room.availableSlots || 0) - bookedCount),
      appointmentsChecked: appointments.length
    });

    const totalSlots = room.availableSlots || 0;
    const availableSlots = Math.max(0, totalSlots - bookedCount);

    return {
      total: totalSlots,
      booked: bookedCount,
      available: availableSlots,
      isClosed: false
    };
  } catch (error) {
    return { total: 0, booked: 0, available: 0, isClosed: true };
  }
}

module.exports = router;