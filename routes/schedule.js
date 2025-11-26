const express = require('express');
const router = express.Router();
const Schedule = require('../models/Schedule');
const { updateSlotAvailability } = require('./slots');
const authenticateToken = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    const schedules = await Schedule.find().sort({ dayOfWeek: 1 });
    res.json({ success: true, data: schedules });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/initialize', async (req, res) => {
  try {
    
    const count = await Schedule.countDocuments();
    if (count > 0) {
      const schedules = await Schedule.find().sort({ dayOfWeek: 1 });
      return res.json({ 
        success: true, 
        message: 'Schedule already initialized',
        data: schedules 
      });
    }
    
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const defaultSchedules = days.map(day => ({
      dayOfWeek: day,
      isOpen: day !== 'sunday',
      openTime: '09:00',
      closeTime: '18:00',
      breakStart: '12:00',
      breakEnd: '13:00',
      slotDuration: 60,
      maxAppointmentsPerSlot: 5,
      assignedStaff: []
    }));
    
    await Schedule.insertMany(defaultSchedules);
    
    const schedules = await Schedule.find().sort({ dayOfWeek: 1 });
    
    res.json({ 
      success: true, 
      message: 'Schedule initialized successfully',
      data: schedules 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/initialize', async (req, res) => {
  try {
    const count = await Schedule.countDocuments();
    if (count > 0) {
      const schedules = await Schedule.find().sort({ dayOfWeek: 1 });
      return res.json({ 
        success: true, 
        message: 'Schedule already initialized',
        data: schedules 
      });
    }
    
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const defaultSchedules = days.map(day => ({
      dayOfWeek: day,
      isOpen: day !== 'sunday',
      openTime: '09:00',
      closeTime: '18:00',
      breakStart: '12:00',
      breakEnd: '13:00',
      slotDuration: 60,
      maxAppointmentsPerSlot: 5,
      assignedStaff: []
    }));
    
    await Schedule.insertMany(defaultSchedules);
    const schedules = await Schedule.find().sort({ dayOfWeek: 1 });
    
    res.json({ 
      success: true, 
      message: 'Schedule initialized successfully',
      data: schedules 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/normalize-days', async (req, res) => {
  try {
    const schedules = await Schedule.find({});
    let updatedCount = 0;
    
    for (const schedule of schedules) {
      const originalDay = schedule.dayOfWeek;
      const normalizedDay = originalDay.toLowerCase();
      
      if (originalDay !== normalizedDay) {
        schedule.dayOfWeek = normalizedDay;
        await schedule.save();
        updatedCount++;
      }
    }
    
    const allSchedules = await Schedule.find({}).sort({ dayOfWeek: 1 });
    
    res.json({
      success: true,
      message: `Normalized ${updatedCount} schedules`,
      updatedCount,
      schedules: allSchedules.map(s => ({
        day: s.dayOfWeek,
        isOpen: s.isOpen,
        hours: `${s.openTime} - ${s.closeTime}`
      }))
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/reinitialize', async (req, res) => {
  try {
    await Schedule.deleteMany({});
    
    const days = [
      { dayOfWeek: 'monday', isOpen: true },
      { dayOfWeek: 'tuesday', isOpen: true },
      { dayOfWeek: 'wednesday', isOpen: true },
      { dayOfWeek: 'thursday', isOpen: true },
      { dayOfWeek: 'friday', isOpen: true },
      { dayOfWeek: 'saturday', isOpen: true },
      { dayOfWeek: 'sunday', isOpen: false }
    ];
    
    const schedules = days.map(day => ({
      ...day,
      openTime: '09:00',
      closeTime: '18:00',
      breakStart: '12:00',
      breakEnd: '13:00',
      slotDuration: 60,
      maxAppointmentsPerSlot: 5,
      assignedStaff: []
    }));
    
    await Schedule.insertMany(schedules);
    const result = await Schedule.find({}).sort({ dayOfWeek: 1 });
    
    res.json({
      success: true,
      message: 'All schedules reinitialized',
      schedules: result.map(s => ({
        day: s.dayOfWeek,
        isOpen: s.isOpen,
        hours: `${s.openTime} - ${s.closeTime}`
      }))
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});




router.post('/fix-weekend', async (req, res) => {
  try {
    
    const satResult = await Schedule.findOneAndUpdate(
      { dayOfWeek: { $regex: /^saturday$/i } },
      { 
        $set: { 
          dayOfWeek: 'saturday', 
          isOpen: true,
          openTime: '09:00',
          closeTime: '18:00'
        }
      },
      { upsert: true, new: true }
    );
    
    const sunResult = await Schedule.findOneAndUpdate(
      { dayOfWeek: { $regex: /^sunday$/i } },
      { 
        $set: { 
          dayOfWeek: 'sunday', 
          isOpen: true,  
          openTime: '09:00',
          closeTime: '18:00'
        }
      },
      { upsert: true, new: true }
    );
    
    
    const allSchedules = await Schedule.find({});
    
    res.json({
      success: true,
      message: 'Weekend schedule fixed!',
      saturday: satResult,
      sunday: sunResult,
      allSchedules: allSchedules.map(s => ({
        day: s.dayOfWeek,
        isOpen: s.isOpen,
        hours: `${s.openTime} - ${s.closeTime}`
      }))
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/reinitialize', async (req, res) => {
  try {
    
    await Schedule.deleteMany({});
    
    const days = [
      { dayOfWeek: 'monday', isOpen: true },
      { dayOfWeek: 'tuesday', isOpen: true },
      { dayOfWeek: 'wednesday', isOpen: true },
      { dayOfWeek: 'thursday', isOpen: true },
      { dayOfWeek: 'friday', isOpen: true },
      { dayOfWeek: 'saturday', isOpen: true }, 
      { dayOfWeek: 'sunday', isOpen: false }    
    ];
    
    const schedules = days.map(day => ({
      ...day,
      openTime: '09:00',
      closeTime: '18:00',
      breakStart: '12:00',
      breakEnd: '13:00',
      slotDuration: 60,
      maxAppointmentsPerSlot: 5,
      assignedStaff: []
    }));
    
    await Schedule.insertMany(schedules);
    
    const result = await Schedule.find({}).sort({ dayOfWeek: 1 });
    
    
    res.json({
      success: true,
      message: 'All schedules reinitialized',
      schedules: result.map(s => ({
        day: s.dayOfWeek,
        isOpen: s.isOpen,
        hours: `${s.openTime} - ${s.closeTime}`
      }))
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});



router.post('/initialize', async (req, res) => {
  try {
    const count = await Schedule.countDocuments();
    if (count > 0) {
      const schedules = await Schedule.find().sort({ dayOfWeek: 1 });
      return res.json({ 
        success: true, 
        message: 'Schedule already initialized',
        data: schedules 
      });
    }
    
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const defaultSchedules = days.map(day => ({
      dayOfWeek: day,
      isOpen: day !== 'sunday',
      openTime: '09:00',
      closeTime: '18:00',
      breakStart: '12:00',
      breakEnd: '13:00',
      slotDuration: 60,
      maxAppointmentsPerSlot: 5,
      assignedStaff: []
    }));
    
    await Schedule.insertMany(defaultSchedules);
    const schedules = await Schedule.find().sort({ dayOfWeek: 1 });
    
    res.json({ 
      success: true, 
      message: 'Schedule initialized successfully',
      data: schedules 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:dayOfWeek', async (req, res) => {
  try {
    const { dayOfWeek } = req.params;
    const updateData = req.body;
    
    
    const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    if (!validDays.includes(dayOfWeek.toLowerCase())) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid day of week' 
      });
    }
    
    let schedule = await Schedule.findOne({ 
      dayOfWeek: { $regex: new RegExp(`^${dayOfWeek}$`, 'i') }
    });
    
    const wasOpen = schedule ? schedule.isOpen : true;
    
    if (!schedule) {
      const isOpen = updateData.isOpen !== undefined ? updateData.isOpen : true;
      
      schedule = new Schedule({
        dayOfWeek: dayOfWeek.toLowerCase(),
        isOpen: isOpen,
        openTime: updateData.openTime || '09:00',
        closeTime: updateData.closeTime || '18:00',
        breakStart: updateData.breakStart || null,
        breakEnd: updateData.breakEnd || null,
        slotDuration: updateData.slotDuration || 60,
        maxAppointmentsPerSlot: updateData.maxAppointmentsPerSlot || 5,
        assignedStaff: []
      });
    } else {
      if (updateData.isOpen !== undefined) schedule.isOpen = updateData.isOpen;
      
      if (updateData.openTime !== undefined) schedule.openTime = updateData.openTime;
      if (updateData.closeTime !== undefined) schedule.closeTime = updateData.closeTime;
      if (updateData.breakStart !== undefined) schedule.breakStart = updateData.breakStart;
      if (updateData.breakEnd !== undefined) schedule.breakEnd = updateData.breakEnd;
      if (updateData.slotDuration !== undefined) schedule.slotDuration = updateData.slotDuration;
      if (updateData.maxAppointmentsPerSlot !== undefined) schedule.maxAppointmentsPerSlot = updateData.maxAppointmentsPerSlot;
      
      if (!schedule.openTime) schedule.openTime = '09:00';
      if (!schedule.closeTime) schedule.closeTime = '18:00';
    }

    await schedule.save();
    
    const isNowOpen = schedule.isOpen;
    
    if (wasOpen !== isNowOpen) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const dates = [];
      for (let i = 0; i < 90; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() + i);
        
        const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        if (dayNames[checkDate.getDay()].toLowerCase() === dayOfWeek.toLowerCase()) {
          dates.push(checkDate);
        }
      }
      
      if (dates.length > 0) {
        const startDate = dates[0].toISOString().split('T')[0];
        const endDate = dates[dates.length - 1].toISOString().split('T')[0];
        
        try {
          await updateSlotAvailability({ startDate, endDate });
        } catch (slotError) {
        }
      }
    }
    
    res.json({ 
      success: true, 
      message: 'Schedule updated successfully',
      data: schedule,
      slotsUpdated: wasOpen !== isNowOpen
    });
    
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message,
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

module.exports = router;