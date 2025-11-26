require('dotenv').config({ silent: true });
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');
const app = express();

process.removeAllListeners('warning');
process.on('warning', () => {});
const originalEmit = process.emit;
process.emit = function (name, data, ...args) {
  if (name === 'warning' || (data && data.name === 'DeprecationWarning')) {
    return false;
  }
  return originalEmit.apply(process, arguments);
};

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const boardingRoutes = require('./routes/boarding');
const paymentSettingsRoutes = require('./routes/paymentSettings');
const reportsRoutes = require('./routes/reports');

app.use('/api/auth', require('./routes/auth'));
app.use('/api/services', require('./routes/services'));
app.use('/api/staff', require('./routes/staff'));
app.use('/api/schedule', require('./routes/schedule'));
app.use('/api/appointments', require('./routes/appointments'));
app.use('/api/gallery', require('./routes/gallery'));
app.use('/api/pets', require('./routes/pets'));
app.use('/api/holidays', require('./routes/holidays'));
app.use('/api/slots', require('./routes/slots'));
app.use('/api/boarding', boardingRoutes);
app.use('/api/payment-settings', paymentSettingsRoutes); 
app.use('/api/reports', reportsRoutes);

app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const User = mongoose.model('User');
    const Service = mongoose.model('Service');
    const Staff = mongoose.model('Staff');
    const Appointment = mongoose.model('Appointment');

    const totalCustomers = await User.countDocuments({ 
      userType: { $in: ['user', 'customer'] } 
    });

    const totalAdmins = await User.countDocuments({ userType: 'admin' });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayAppointments = await Appointment.countDocuments({
      appointmentDate: { $gte: today, $lt: tomorrow }
    });

    const totalServices = await Service.countDocuments({ isActive: true });
    const totalStaff = await Staff.countDocuments({ isActive: true });

    res.json({
      success: true,
      data: {
        totalCustomers,
        totalAdmins,
        todayAppointments,
        totalServices,
        totalStaff
      }
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching dashboard stats',
      error: error.message 
    });
  }
});

app.use(express.static('public'));

app.use('/admin', express.static(path.join(__dirname, 'admin')));
app.use('/user', express.static(path.join(__dirname, 'user')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

async function autoGenerateSlots(daysAhead = 30) {
  try {
    const Slot = require('./models/Slot');
    const Service = require('./models/Service');
    const Staff = require('./models/Staff');
    const Holiday = require('./models/Holiday');
    
    const services = await Service.find({ isActive: true });
    const staffMembers = await Staff.find({ isActive: true });
    
    if (services.length === 0 || staffMembers.length === 0) {
      return { generated: 0, skipped: 0 };
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endDate = new Date(today);
    endDate.setDate(today.getDate() + daysAhead);
    
    const holidays = await Holiday.find({
      date: { $gte: today, $lte: endDate },
      isActive: true
    });
    const holidayDates = new Set(
      holidays.map(h => h.date.toISOString().split('T')[0])
    );
    
    let generated = 0;
    let skipped = 0;
    
    const getDayName = (date) => date.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const formatTime = (h, m) => `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
    const timeToMin = (t) => {
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m;
    };
    const addMinutes = (timeStr, min) => {
      const [h, m] = timeStr.split(':').map(Number);
      const total = h * 60 + m + min;
      return formatTime(Math.floor(total / 60), total % 60);
    };
    
    for (const service of services) {
      for (const staff of staffMembers) {
        if (!staff.weeklySchedule || staff.weeklySchedule.length === 0) {
          staff.weeklySchedule = [
            { day: 'monday', isAvailable: true, startTime: '09:00', endTime: '17:00', breakStart: '12:00', breakEnd: '13:00' },
            { day: 'tuesday', isAvailable: true, startTime: '09:00', endTime: '17:00', breakStart: '12:00', breakEnd: '13:00' },
            { day: 'wednesday', isAvailable: true, startTime: '09:00', endTime: '17:00', breakStart: '12:00', breakEnd: '13:00' },
            { day: 'thursday', isAvailable: true, startTime: '09:00', endTime: '17:00', breakStart: '12:00', breakEnd: '13:00' },
            { day: 'friday', isAvailable: true, startTime: '09:00', endTime: '17:00', breakStart: '12:00', breakEnd: '13:00' },
            { day: 'saturday', isAvailable: false, startTime: '09:00', endTime: '17:00' },
            { day: 'sunday', isAvailable: false, startTime: '09:00', endTime: '17:00' }
          ];
          await staff.save();
        }
        
        const availableDays = staff.weeklySchedule.filter(s => s.isAvailable);
        if (availableDays.length === 0) {
          staff.weeklySchedule.forEach(schedule => {
            if (['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].includes(schedule.day)) {
              schedule.isAvailable = true;
              if (!schedule.startTime) schedule.startTime = '09:00';
              if (!schedule.endTime) schedule.endTime = '17:00';
            }
          });
          await staff.save();
        }
        
        for (let currentDate = new Date(today); currentDate <= endDate; currentDate.setDate(currentDate.getDate() + 1)) {
          const checkDate = new Date(currentDate);
          const dateStr = checkDate.toISOString().split('T')[0];
          const dayName = getDayName(checkDate);
          
          if (holidayDates.has(dateStr)) {
            continue;
          }
          
          const daySchedule = staff.weeklySchedule.find(s => s.day === dayName);
          
          if (!daySchedule || !daySchedule.isAvailable) {
            continue;
          }
          
          if (!daySchedule.startTime || !daySchedule.endTime) {
            daySchedule.startTime = '09:00';
            daySchedule.endTime = '17:00';
            await staff.save();
          }
          
          let currentSlotTime = daySchedule.startTime;
          
          while (timeToMin(currentSlotTime) < timeToMin(daySchedule.endTime)) {
            const slotEndTime = addMinutes(currentSlotTime, service.duration);
            
            if (timeToMin(slotEndTime) > timeToMin(daySchedule.endTime)) {
              break;
            }
            
            if (daySchedule.breakStart && daySchedule.breakEnd) {
              const slotStart = timeToMin(currentSlotTime);
              const slotEnd = timeToMin(slotEndTime);
              const breakStart = timeToMin(daySchedule.breakStart);
              const breakEnd = timeToMin(daySchedule.breakEnd);
              
              if ((slotStart >= breakStart && slotStart < breakEnd) ||
                  (slotEnd > breakStart && slotEnd <= breakEnd) ||
                  (slotStart <= breakStart && slotEnd >= breakEnd)) {
                currentSlotTime = slotEndTime;
                continue;
              }
            }
            
            const timeSlot = `${currentSlotTime}-${slotEndTime}`;
            
            const existingSlot = await Slot.findOne({
              date: checkDate,
              timeSlot,
              staff: staff._id,
              service: service._id
            });
            
            if (!existingSlot) {
              await new Slot({
                date: checkDate,
                timeSlot,
                staff: staff._id,
                service: service._id,
                isAvailable: true,
                isBooked: false
              }).save();
              generated++;
            } else {
              skipped++;
            }
            
            currentSlotTime = slotEndTime;
          }
        }
      }
    }
    
    return { generated, skipped };
    
  } catch (error) {
    return { generated: 0, skipped: 0, error: error.message };
  }
}

mongoose.set('strictQuery', false);

mongoose.connect(process.env.MONGODB_URI, {
  serverSelectionTimeoutMS: 10000,
  socketTimeoutMS: 45000
})
.then(async () => {
  console.log('✅ Connected to MongoDB');
  
  const Holiday = require('./models/Holiday');
  await Holiday.updateAllStatuses();
  
  const Slot = require('./models/Slot');
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  
  const existingSlotsCount = await Slot.countDocuments({
    date: { $gte: tomorrow }
  });
  
  if (existingSlotsCount < 20) {
    await autoGenerateSlots(30);
  }
})
.catch(err => {
});

cron.schedule('0 0 * * *', async () => {
  try {
    const Holiday = require('./models/Holiday');
    await Holiday.updateAllStatuses();
  } catch (error) {
  }
});

cron.schedule('0 2 * * *', async () => {
  try {
    await autoGenerateSlots(30);
  } catch (error) {
  }
});

const DEFAULT_PORT = process.env.PORT || 3001;

function startServer(port) {
  const portNumber = Number(port);
  
  const server = app.listen(portNumber, () => {
    console.log(`🚀 Server running on http://localhost:${portNumber}`);
  }).on('error', err => {
    if (err.code === 'EADDRINUSE') {
      const nextPort = portNumber + 1;
      startServer(nextPort);
    } else {
      console.error('❌ Server error:', err);
    }
  });
}

startServer(DEFAULT_PORT);