const express = require('express');
const router = express.Router();
const multer = require('multer');
const Gallery = require('../models/Gallery');

const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

function fileToBase64(file) {
  return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
}

router.get('/', async (req, res) => {
  try {
    
    const galleryItems = await Gallery.find()
      .sort({ createdAt: -1 })
      .lean();
    
    
    res.json({
      success: true,
      data: galleryItems
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching gallery items',
      error: error.message
    });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const item = await Gallery.findById(req.params.id);
    
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Gallery item not found'
      });
    }
    
    res.json({
      success: true,
      data: item
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

router.post('/upload', upload.fields([
  { name: 'beforeImage', maxCount: 1 },
  { name: 'afterImage', maxCount: 1 }
]), async (req, res) => {
  try {
    
    if (!req.body.petName || !req.body.petType || !req.body.serviceName) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: petName, petType, serviceName'
      });
    }
    
    if (!req.files || !req.files.beforeImage || !req.files.afterImage) {
      return res.status(400).json({
        success: false,
        message: 'Both before and after images are required'
      });
    }
    
    const beforeImage = fileToBase64(req.files.beforeImage[0]);
    const afterImage = fileToBase64(req.files.afterImage[0]);
    
    const galleryItem = new Gallery({
      petName: req.body.petName.trim(),
      petType: req.body.petType,
      breed: req.body.breed?.trim() || '',
      serviceName: req.body.serviceName,
      style: req.body.style?.trim() || '',
      description: req.body.description?.trim() || '',
      beforeImage,
      afterImage,
      isPublic: req.body.isPublic !== 'false', 
      uploadedBy: req.body.uploadedBy || null
    });
    
    await galleryItem.save();
    
    
    res.status(201).json({
      success: true,
      message: 'Gallery item uploaded successfully',
      data: galleryItem
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error uploading gallery item',
      error: error.message
    });
  }
});

router.put('/:id', upload.fields([
  { name: 'beforeImage', maxCount: 1 },
  { name: 'afterImage', maxCount: 1 }
]), async (req, res) => {
  try {
    
    const item = await Gallery.findById(req.params.id);
    
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Gallery item not found'
      });
    }
    
    if (req.body.petName) item.petName = req.body.petName.trim();
    if (req.body.petType) item.petType = req.body.petType;
    if (req.body.breed !== undefined) item.breed = req.body.breed.trim();
    if (req.body.serviceName) item.serviceName = req.body.serviceName;
    if (req.body.style !== undefined) item.style = req.body.style.trim();
    if (req.body.description !== undefined) item.description = req.body.description.trim();
    if (req.body.isPublic !== undefined) item.isPublic = req.body.isPublic !== 'false';
    
    if (req.files?.beforeImage) {
      item.beforeImage = fileToBase64(req.files.beforeImage[0]);
    }
    if (req.files?.afterImage) {
      item.afterImage = fileToBase64(req.files.afterImage[0]);
    }
    
    await item.save();
    
    
    res.json({
      success: true,
      message: 'Gallery item updated successfully',
      data: item
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating gallery item',
      error: error.message
    });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    
    const item = await Gallery.findByIdAndDelete(req.params.id);
    
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Gallery item not found'
      });
    }
    
    
    res.json({
      success: true,
      message: 'Gallery item deleted successfully'
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

router.get('/public/items', async (req, res) => {
  try {
    const items = await Gallery.find({ isPublic: true })
      .sort({ createdAt: -1 })
      .select('-uploadedBy')
      .lean();
    
    res.json({
      success: true,
      data: items
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;