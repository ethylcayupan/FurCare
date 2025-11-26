const express = require('express');
const router = express.Router();
const Holiday = require('../models/Holiday');
const { updateSlotAvailability } = require('./slots');

router.get('/', async (req, res) => {
  try {
    const holidays = await Holiday.find().sort({ date: 1 });
    res.json({ success: true, data: holidays });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/upcoming', async (req, res) => {
  try {
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const ninetyDaysLater = new Date(today);
    ninetyDaysLater.setDate(ninetyDaysLater.getDate() + 90);
    
    const holidays = await Holiday.find({
      date: { $gte: today, $lte: ninetyDaysLater }
    }).sort({ date: 1 });
    
    
    res.json({ success: true, data: holidays });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/check/:date', async (req, res) => {
  try {
    const checkDate = new Date(req.params.date);
    checkDate.setHours(0, 0, 0, 0);
    
    const nextDay = new Date(checkDate);
    nextDay.setDate(nextDay.getDate() + 1);
    
    const holiday = await Holiday.findOne({
      date: { $gte: checkDate, $lt: nextDay },
      autoClose: true
    });
    
    res.json({ 
      success: true, 
      isHoliday: !!holiday,
      holiday: holiday || null
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/initialize', async (req, res) => {
  try {
    
    const currentYear = new Date().getFullYear();
    
    const existingCount = await Holiday.countDocuments({
      date: {
        $gte: new Date(`${currentYear}-01-01`),
        $lt: new Date(`${currentYear + 1}-01-01`)
      }
    });
    
    if (existingCount > 0) {
      
      const startDate = `${currentYear}-01-01`;
      const endDate = `${currentYear}-12-31`;
      
      try {
        const result = await updateSlotAvailability({ startDate, endDate });
      } catch (error) {
      }
      
      const schedules = await Holiday.find().sort({ date: 1 });
      return res.json({ 
        success: true, 
        message: `Holidays for ${currentYear} already initialized`,
        data: schedules
      });
    }
    
    const regularHolidays = [
      { name: "New Year's Day", month: 1, day: 1, description: "Celebrates the start of the new year" },
      { name: "Araw ng Kagitingan", month: 4, day: 9, description: "Day of Valor" },
      { name: "Labor Day", month: 5, day: 1, description: "International Workers' Day" },
      { name: "Independence Day", month: 6, day: 12, description: "Philippine independence from Spain" },
      { name: "Bonifacio Day", month: 11, day: 30, description: "Celebrates Andres Bonifacio" },
      { name: "Christmas Day", month: 12, day: 25, description: "Celebrates the birth of Jesus Christ" },
      { name: "Rizal Day", month: 12, day: 30, description: "Honors Dr. José Rizal" }
    ];
    
    const specialHolidays = [
      { name: "Ninoy Aquino Day", month: 8, day: 21, description: "Commemorates Benigno Aquino Jr." },
      { name: "All Saints' Day", month: 11, day: 1, description: "Christian holiday honoring all saints" },
      { name: "All Souls' Day", month: 11, day: 2, description: "Day of prayer for departed souls" },
      { name: "Feast of the Immaculate Conception", month: 12, day: 8, description: "Catholic celebration" },
      { name: "New Year's Eve", month: 12, day: 31, description: "Last day of the year" }
    ];
    
    const holidaysToInsert = [];
    
    regularHolidays.forEach(h => {
      holidaysToInsert.push({
        name: h.name,
        date: new Date(currentYear, h.month - 1, h.day),
        type: 'regular',
        isRecurring: true,
        month: h.month,
        day: h.day,
        description: h.description,
        autoClose: true
      });
    });
    
    specialHolidays.forEach(h => {
      holidaysToInsert.push({
        name: h.name,
        date: new Date(currentYear, h.month - 1, h.day),
        type: 'special',
        isRecurring: true,
        month: h.month,
        day: h.day,
        description: h.description,
        autoClose: true
      });
    });
    
    await Holiday.insertMany(holidaysToInsert);
    
    const startDate = `${currentYear}-01-01`;
    const endDate = `${currentYear}-12-31`;
    
    try {
      const result = await updateSlotAvailability({ startDate, endDate });
    } catch (error) {
    }
    
    const holidays = await Holiday.find().sort({ date: 1 });
    res.json({ 
      success: true, 
      message: `${holidaysToInsert.length} holidays initialized for ${currentYear}`,
      data: holidays,
      slotsUpdated: true
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});



router.post('/custom', async (req, res) => {
  try {
    const { name, date, description, reason } = req.body;
    
    
    if (!name || !date || !reason) {
      return res.status(400).json({ 
        success: false, 
        message: 'Name, date, and reason are required' 
      });
    }
    
    const existingDate = new Date(date);
    existingDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(existingDate);
    nextDay.setDate(nextDay.getDate() + 1);
    
    const existing = await Holiday.findOne({
      date: { $gte: existingDate, $lt: nextDay }
    });
    
    if (existing) {
      return res.status(400).json({ 
        success: false, 
        message: `Already closed on this date: ${existing.name}` 
      });
    }
    
    const holiday = new Holiday({
      name: name,
      date: new Date(date),
      type: 'custom',
      isRecurring: false,
      description: description || `Store closed for: ${name}`,
      reason: reason,
      autoClose: true
    });
    
    await holiday.save();
    
    const dateStr = existingDate.toISOString().split('T')[0];
    
    try {
      const result = await updateSlotAvailability({ 
        startDate: dateStr, 
        endDate: dateStr 
      });
    } catch (error) {
    }
    
    res.json({ 
      success: true, 
      message: 'Custom closure added successfully',
      data: holiday,
      slotsHidden: true
    });
    
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});



router.delete('/:id', async (req, res) => {
  try {
    const holiday = await Holiday.findById(req.params.id);
    
    if (!holiday) {
      return res.status(404).json({ 
        success: false, 
        message: 'Holiday not found' 
      });
    }
    
    const holidayDate = new Date(holiday.date);
    holidayDate.setHours(0, 0, 0, 0);
    const dateStr = holidayDate.toISOString().split('T')[0];
    
    await Holiday.findByIdAndDelete(req.params.id);
    
    
    try {
      const result = await updateSlotAvailability({ 
        startDate: dateStr, 
        endDate: dateStr 
      });
    } catch (error) {
    }
    
    res.json({ 
      success: true, 
      message: 'Holiday deleted successfully',
      slotsRestored: true
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});



router.put('/:id', async (req, res) => {
  try {
    const holiday = await Holiday.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!holiday) {
      return res.status(404).json({ 
        success: false, 
        message: 'Holiday not found' 
      });
    }
    
    
    res.json({ 
      success: true, 
      message: 'Holiday updated successfully',
      data: holiday 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;