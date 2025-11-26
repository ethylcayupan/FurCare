const express = require('express');
const router = express.Router();
const Pet = require('../models/Pet');
const { authMiddleware } = require('../middleware/auth');

router.use((req, res, next) => {
  next();
});

router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'User ID not found in token' 
      });
    }
    
    const pets = await Pet.find({ 
      ownerId: userId
    }).sort({ createdAt: -1 });
    
    res.json({ 
      success: true, 
      pets 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching pets',
      error: error.message 
    });
  }
});

router.get('/birthdays', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'User ID not found in token' 
      });
    }
    
    const pets = await Pet.find({ 
      ownerId: userId 
    }).sort({ name: 1 });
    
    if (pets.length === 0) {
      return res.json({ 
        success: true, 
        birthdays: [],
        message: 'No pets found'
      });
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const birthdayReminders = pets.map(pet => {
      const birthDate = new Date(pet.birthday);
      
      const thisYearBirthday = new Date(
        today.getFullYear(), 
        birthDate.getMonth(), 
        birthDate.getDate()
      );
      thisYearBirthday.setHours(0, 0, 0, 0);
      
      const diffTime = thisYearBirthday - today;
      const daysUntil = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      let currentAge = today.getFullYear() - birthDate.getFullYear();
      if (today < thisYearBirthday) {
        currentAge--;
      }
      const nextAge = currentAge + 1;
      
      let category = null;
      if (daysUntil === 0) category = 'today';
      else if (daysUntil > 0 && daysUntil <= 7) category = 'this-week';
      else if (daysUntil > 7 && daysUntil <= 30) category = 'this-month';
      else if (daysUntil < 0 && daysUntil >= -30) category = 'recent';
      
      let message = '';
      if (daysUntil === 0) {
        message = `🎉 Today! Turning ${nextAge} years old`;
      } else if (daysUntil === 1) {
        message = `Tomorrow! Will be ${nextAge} years old`;
      } else if (daysUntil > 0 && daysUntil <= 30) {
        message = `In ${daysUntil} days - Will be ${nextAge} years old`;
      } else if (daysUntil === -1) {
        message = `Yesterday - Turned ${nextAge} years old`;
      } else if (daysUntil < 0 && daysUntil >= -30) {
        message = `${Math.abs(daysUntil)} days ago - Turned ${nextAge} years old`;
      }
      
      return {
        petId: pet._id,
        petName: pet.name,
        petType: pet.type,
        breed: pet.breed,
        birthday: pet.birthday,
        thisYearBirthday: thisYearBirthday,
        daysUntil: daysUntil,
        currentAge: currentAge,
        nextAge: nextAge,
        category: category,
        message: message,
        isUpcoming: daysUntil >= 0 && daysUntil <= 30,
        isRecent: daysUntil < 0 && daysUntil >= -30,
        isToday: daysUntil === 0
      };
    });
    
    const relevantBirthdays = birthdayReminders.filter(b => b.category !== null);
    
    relevantBirthdays.sort((a, b) => {
      if (a.daysUntil >= 0 && b.daysUntil >= 0) {
        return a.daysUntil - b.daysUntil; 
      }
      if (a.daysUntil < 0 && b.daysUntil < 0) {
        return b.daysUntil - a.daysUntil;
      }
      return b.daysUntil - a.daysUntil; 
    });
    
    res.json({ 
      success: true, 
      birthdays: relevantBirthdays,
      count: relevantBirthdays.length,
      hasToday: relevantBirthdays.some(b => b.isToday),
      upcomingCount: relevantBirthdays.filter(b => b.isUpcoming).length,
      recentCount: relevantBirthdays.filter(b => b.isRecent).length
    });
    
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching birthday reminders',
      error: error.message 
    });
  }
});

router.get('/owner/:ownerId', async (req, res) => {
  try {
    const { ownerId } = req.params;
    
    const pets = await Pet.find({ ownerId }).sort({ createdAt: -1 });
    
    res.json({ 
      success: true, 
      pets 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching pets',
      error: error.message 
    });
  }
});

router.post('/', authMiddleware, async (req, res) => {
  try {
    const { name, type, breed, age, birthday, allergies } = req.body;
    
    const userId = req.user.id || req.user.userId;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'User ID not found' 
      });
    }
    
    if (!name || !type || !breed || !birthday) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: name, type, breed, and birthday are required'
      });
    }
    
    const pet = new Pet({
      name,
      type,
      breed,
      age: Number(age),
      birthday,
      allergies: allergies || [],
      ownerId: userId
    });

    await pet.save();
    
    res.status(201).json({ 
      success: true, 
      pet, 
      message: 'Pet added successfully' 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error creating pet',
      error: error.message 
    });
  }
});

router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { name, type, breed, age, birthday, allergies } = req.body;
    const userId = req.user.id || req.user.userId;
    
    const pet = await Pet.findById(req.params.id);
    
    if (!pet) {
      return res.status(404).json({ 
        success: false, 
        message: 'Pet not found' 
      });
    }

    if (pet.ownerId.toString() !== userId) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied' 
      });
    }

    const updatedPet = await Pet.findByIdAndUpdate(
      req.params.id,
      { 
        name, 
        type, 
        breed, 
        age: Number(age), 
        birthday, 
        allergies: allergies || [],
        updatedAt: Date.now() 
      },
      { new: true, runValidators: true }
    );

    res.json({ 
      success: true, 
      pet: updatedPet, 
      message: 'Pet updated successfully' 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error updating pet',
      error: error.message 
    });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const pet = await Pet.findById(req.params.id);
    
    if (!pet) {
      return res.status(404).json({ 
        success: false, 
        message: 'Pet not found' 
      });
    }

    if (pet.ownerId.toString() !== userId) {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied' 
      });
    }

    await Pet.findByIdAndDelete(req.params.id);

    res.json({ 
      success: true, 
      message: 'Pet deleted successfully' 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error deleting pet',
      error: error.message 
    });
  }
});




router.get('/birthday-discount/:petId', authMiddleware, async (req, res) => {
  try {
    const { petId } = req.params;
    const pet = await Pet.findById(petId);
    
    if (!pet) {
      return res.status(404).json({ 
        success: false, 
        message: 'Pet not found' 
      });
    }

    if (!pet.birthday) {
      return res.json({
        success: true,
        hasDiscount: false,
        discountPercentage: 0,
        message: 'Pet birthday not set'
      });
    }

    const now = new Date();
    const phTime = new Date(now.getTime() + (8 * 60 * 60 * 1000));
    
    const birthday = new Date(pet.birthday);
    
    const currentYear = phTime.getFullYear();
    const birthdayThisYear = new Date(currentYear, birthday.getMonth(), birthday.getDate());
    
    const diffTime = birthdayThisYear - phTime;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    console.log('🎂 Birthday Check:');
    console.log('   Pet:', pet.name);
    console.log('   Birthday:', birthday.toISOString().split('T')[0]);
    console.log('   Birthday This Year:', birthdayThisYear.toISOString().split('T')[0]);
    console.log('   Today (PH):', phTime.toISOString().split('T')[0]);
    console.log('   Days until birthday:', diffDays);
    
    if (diffDays >= -3 && diffDays <= 3) {
      const discountPercentage = 30;
      
      let message = '';
      if (diffDays === 0) {
        message = `🎉 Happy Birthday ${pet.name}! Enjoy 30% OFF today!`;
      } else if (diffDays > 0) {
        message = `🎈 ${pet.name}'s birthday is in ${diffDays} day${diffDays > 1 ? 's' : ''}! Get 30% OFF now!`;
      } else {
        message = `🎊 ${pet.name}'s birthday week! Enjoy 30% OFF!`;
      }
      
      return res.json({
        success: true,
        hasDiscount: true,
        discountPercentage: discountPercentage,
        petName: pet.name,
        birthdayMessage: message,
        daysUntilBirthday: diffDays
      });
    }

    return res.json({
      success: true,
      hasDiscount: false,
      discountPercentage: 0,
      message: `No birthday discount available for ${pet.name}`,
      daysUntilBirthday: diffDays
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error checking birthday discount',
      error: error.message
    });
  }
});

function getOrdinalSuffix(num) {
  const j = num % 10;
  const k = num % 100;
  if (j === 1 && k !== 11) return "st";
  if (j === 2 && k !== 12) return "nd";
  if (j === 3 && k !== 13) return "rd";
  return "th";
}



module.exports = router;