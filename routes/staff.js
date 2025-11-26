const express = require('express');
const router = express.Router();
const Staff = require('../models/Staff');

router.get('/', async (req, res) => {
  try {
    const { activeOnly } = req.query;
    const filter = activeOnly === 'true' ? { isActive: true } : {};
    
    const staff = await Staff.find(filter).sort({ firstName: 1 });
    res.json({ success: true, data: staff });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.id);
    if (!staff) {
      return res.status(404).json({ 
        success: false, 
        message: 'Groomer not found' 
      });
    }
    res.json({ success: true, data: staff });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const staffData = {
      ...req.body,
      role: 'groomer'
    };
    
    const staff = new Staff(staffData);
    await staff.save();
    
    res.status(201).json({ 
      success: true, 
      data: staff,
      message: 'Groomer created successfully'
    });
  } catch (error) {
    
    if (error.code === 11000) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email already exists' 
      });
    }
    
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const updateData = {
      ...req.body,
      role: 'groomer'
    };
    
    const staff = await Staff.findByIdAndUpdate(
      req.params.id, 
      updateData, 
      { new: true, runValidators: true }
    );
    
    if (!staff) {
      return res.status(404).json({ 
        success: false, 
        message: 'Groomer not found' 
      });
    }
    
    res.json({ 
      success: true, 
      data: staff,
      message: 'Groomer updated successfully'
    });
  } catch (error) {
    
    if (error.code === 11000) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email already exists' 
      });
    }
    
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { permanent } = req.query;
    
    if (permanent === 'true') {
      await Staff.findByIdAndDelete(req.params.id);
      res.json({ 
        success: true, 
        message: 'Groomer permanently deleted' 
      });
    } else {
      const staff = await Staff.findByIdAndUpdate(
        req.params.id,
        { isActive: false },
        { new: true }
      );
      
      if (!staff) {
        return res.status(404).json({ 
          success: false, 
          message: 'Groomer not found' 
        });
      }
      
      res.json({ 
        success: true, 
        message: 'Groomer deactivated successfully',
        data: staff
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/:id/reactivate', async (req, res) => {
  try {
    const staff = await Staff.findByIdAndUpdate(
      req.params.id,
      { isActive: true },
      { new: true }
    );
    
    if (!staff) {
      return res.status(404).json({ 
        success: false, 
        message: 'Groomer not found' 
      });
    }
    
    res.json({ 
      success: true, 
      message: 'Groomer reactivated successfully',
      data: staff
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/role/groomers', async (req, res) => {
  try {
    const groomers = await Staff.find({ 
      isActive: true 
    })
    .select('firstName lastName experience profileImage')
    .sort({ firstName: 1 });
    
    res.json({ success: true, data: groomers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;