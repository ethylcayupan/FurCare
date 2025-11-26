const express = require('express');
const router2 = express.Router();
const Service = require('../models/Service');
const mongoose = require('mongoose');


router2.get('/', async (req, res) => {
  try {
    const services = await Service.find()
      .select('-styles.imageUrl') 
      .lean();  
    
    res.json({ success: true, data: services });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router2.get('/:id', async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }
    
    res.json({ success: true, data: service });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router2.post('/', async (req, res) => {
  try {
    const service = new Service(req.body);
    await service.save();
    res.status(201).json({ success: true, data: service });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router2.put('/:id', async (req, res) => {
  try {
    const service = await Service.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }
    
    res.json({ success: true, data: service });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router2.delete('/:id', async (req, res) => {
  try {
    const service = await Service.findByIdAndDelete(req.params.id);
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }
    res.json({ success: true, message: 'Service deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


router2.post('/:id/styles', async (req, res) => {
  try {
    const { name, price, petType, description, imageUrl } = req.body;

    if (!name || price === undefined || !petType) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    const newStyle = {
      _id: new mongoose.Types.ObjectId(),
      name: name.trim(),
      price: parseFloat(price),
      petType,
      description: description?.trim() || '',
      imageUrl: imageUrl || ''
    };

    const service = await Service.findByIdAndUpdate(
      req.params.id,
      { $push: { styles: newStyle } },
      { new: true, runValidators: true }
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    res.status(201).json({ success: true, data: service });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router2.put('/:serviceId/styles/:styleId', async (req, res) => {
  try {
    const { name, price, petType, description, imageUrl } = req.body;

    const service = await Service.findById(req.params.serviceId);
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }

    const styleIndex = service.styles.findIndex(s => s._id.toString() === req.params.styleId);
    if (styleIndex === -1) {
      return res.status(404).json({ success: false, message: 'Style not found' });
    }

    service.styles[styleIndex] = {
      _id: service.styles[styleIndex]._id,
      name: name.trim(),
      price: parseFloat(price),
      petType,
      description: description?.trim() || '',
      imageUrl: imageUrl || service.styles[styleIndex].imageUrl || ''
    };

    await service.save();

    res.json({ 
      success: true, 
      message: 'Style updated successfully',
      data: service 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router2.delete('/:id/styles/:styleId', async (req, res) => {
  try {
    const service = await Service.findByIdAndUpdate(
      req.params.id,
      { $pull: { styles: { _id: req.params.styleId } } },
      { new: true }
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    res.json({ success: true, data: service });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


router2.post('/:id/addons', async (req, res) => {
  try {
    const { name, price, description, availableSlots } = req.body;

    if (!name || price === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    const newAddon = {
      _id: new mongoose.Types.ObjectId(),
      name: name.trim(),
      price: parseFloat(price),
      description: description?.trim() || '',
      availableSlots: availableSlots !== undefined ? parseInt(availableSlots) : 0
    };

    const service = await Service.findByIdAndUpdate(
      req.params.id,
      { $push: { addons: newAddon } },
      { new: true, runValidators: true }
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    res.status(201).json({ success: true, data: service });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router2.put('/:serviceId/addons/:addonId', async (req, res) => {
  try {
    const { name, price, description, availableSlots } = req.body;

    const service = await Service.findById(req.params.serviceId);
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }

    const addonIndex = service.addons.findIndex(a => a._id.toString() === req.params.addonId);
    if (addonIndex === -1) {
      return res.status(404).json({ success: false, message: 'Add-on not found' });
    }

    service.addons[addonIndex] = {
      _id: service.addons[addonIndex]._id,
      name: name.trim(),
      price: parseFloat(price),
      description: description?.trim() || '',
      availableSlots: availableSlots !== undefined ? parseInt(availableSlots) : service.addons[addonIndex].availableSlots || 0
    };

    await service.save();

    res.json({ 
      success: true, 
      message: 'Add-on updated successfully',
      data: service 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router2.delete('/:id/addons/:addonId', async (req, res) => {
  try {
    const service = await Service.findByIdAndUpdate(
      req.params.id,
      { $pull: { addons: { _id: req.params.addonId } } },
      { new: true }
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    res.json({ success: true, data: service });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});




module.exports = router2;