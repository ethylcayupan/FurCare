const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/user');
const { authMiddleware } = require('../middleware/auth');
const { OAuth2Client } = require('google-auth-library');
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

router.post('/register', async (req, res) => {
  console.log('📝 Registration request received:', {
    ...req.body,
    password: '[HIDDEN]'
  });

  const { firstName, lastName, email, phone, password, userType, agreedToTerms } = req.body;

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email already registered' 
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const finalAgreedToTerms = userType === 'admin' ? true : (agreedToTerms || false);

    const user = new User({
      firstName,
      lastName,
      email,
      phone,
      password: hashedPassword,
      userType: userType || 'user',
      agreedToTerms: finalAgreedToTerms
    });

    await user.save();

    const token = jwt.sign(
      { userId: user._id, userType: user.userType },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );


    res.status(201).json({
      success: true,
      message: 'User registered successfully!',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        userType: user.userType
      }
    });

  } catch (error) {
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      code: error.code,
      errors: error.errors
    });

    res.status(500).json({ 
      success: false, 
      message: 'Server error during registration',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    
    if (!isPasswordValid) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    const token = jwt.sign(
      { userId: user._id, userType: user.userType },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.json({ 
      success: true, 
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        userType: user.userType
      },
      message: 'Login successful'
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Server error during login' 
    });
  }
});

router.post('/verify-pin', (req, res) => {
  const { pin } = req.body;
  const adminPin = process.env.ADMIN_PIN;

  if (pin === adminPin) {
    return res.json({ success: true, message: 'Admin access granted' });
  } else {
    return res.status(401).json({ success: false, message: 'Invalid Admin PIN' });
  }
});

router.get('/customers', async (req, res) => {
  try {
    const customers = await User.find({ userType: 'user' })
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      customers: customers
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching customers' 
    });
  }
});

router.get('/customers/:id', async (req, res) => {
  try {
    const customer = await User.findById(req.params.id).select('-password');
    
    if (!customer) {
      return res.status(404).json({ 
        success: false, 
        message: 'Customer not found' 
      });
    }

    res.json({
      success: true,
      customer: customer
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching customer' 
    });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching user data',
      error: error.message
    });
  }
});

router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { firstName, lastName, email, phone } = req.body;

    if (email) {
      const existingUser = await User.findOne({ 
        email, 
        _id: { $ne: req.user.userId } 
      });
      
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Email already in use'
        });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.userId,
      {
        firstName,
        lastName,
        email,
        phone,
        updatedAt: Date.now()
      },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      success: true,
      user: updatedUser,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating profile',
      error: error.message
    });
  }
});

router.put('/change-password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
    
    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.updatedAt = Date.now();
    await user.save();

    res.json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error changing password',
      error: error.message
    });
  }
});

router.delete('/profile', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    const mongoose = require('mongoose');

    const Pet = mongoose.model('Pet');
    await Pet.deleteMany({ ownerId: userId });

    try {
      const Appointment = mongoose.model('Appointment');
      await Appointment.deleteMany({ userId: userId });
    } catch (err) {
    }

    try {
      const Gallery = mongoose.model('Gallery');
      await Gallery.deleteMany({ userId: userId });
    } catch (err) {
    }

    await User.findByIdAndDelete(userId);

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting account',
      error: error.message
    });
  }
});

router.put('/notifications', authMiddleware, async (req, res) => {
  try {
    const { email, sms, birthday, promo } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      {
        notificationPreferences: {
          email: email,
          sms: sms,
          birthday: birthday,
          promo: promo
        },
        updatedAt: Date.now()
      },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'Notification preferences updated successfully',
      user: user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating notification preferences',
      error: error.message
    });
  }
});

router.post('/google', async (req, res) => {
  const { credential, userType } = req.body;

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    
    const payload = ticket.getPayload();
    const googleId = payload.sub;
    const email = payload.email;
    const firstName = payload.given_name || 'User';
    const lastName = payload.family_name || '';
    const profilePicture = payload.picture || '';
    
    let user = await User.findOne({ 
      $or: [
        { email: email },
        { googleId: googleId }
      ]
    });
    
    if (user) {
      if (!user.googleId) {
        user.googleId = googleId;
        user.authProvider = 'google';
      }
      if (!user.profilePicture && profilePicture) {
        user.profilePicture = profilePicture;
      }
      
      await user.save();
      
    } else {
      user = new User({
        firstName,
        lastName,
        email,
        phone: '', 
        authProvider: 'google',
        googleId,
        profilePicture,
        userType: userType || 'user',
        agreedToTerms: true, 
        password: '' 
      });
      
      await user.save();
    }
    
    const token = jwt.sign(
      { userId: user._id, userType: user.userType },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    
    res.json({
      success: true,
      message: 'Google sign-in successful',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        userType: user.userType,
        profilePicture: user.profilePicture,
        authProvider: user.authProvider
      }
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Google authentication failed',
      error: error.message
    });
  }
});

router.get('/customer-discount', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    const mongoose = require('mongoose');
    let Appointment;
    try {
      Appointment = mongoose.model('Appointment');
    } catch (err) {
      return res.json({
        success: true,
        hasDiscount: false,
        discountType: 'none',
        discountPercentage: 0,
        message: 'No appointments found'
      });
    }

    const completedAppointments = await Appointment.countDocuments({
      user: userId,
      status: 'completed'
    });

    const totalAppointments = await Appointment.countDocuments({
      user: userId
    });

    let discountType = 'none';
    let discountPercentage = 0;
    let message = '';

    if (completedAppointments >= 3) {
      discountType = 'vip';
      discountPercentage = 15;
      message = `🌟 VIP Customer! You've completed ${completedAppointments} appointments. Enjoy 15% off!`;
    }
    else if (completedAppointments >= 1) {
      discountType = 'active';
      discountPercentage = 10;
      message = `💎 Active Customer! You've completed ${completedAppointments} appointment${completedAppointments > 1 ? 's' : ''}. Enjoy 10% off!`;
    }
    else if (totalAppointments === 0) {
      discountType = 'new';
      discountPercentage = 5;
      message = '🎁 Welcome! New customers get 5% off their first booking!';
    }

    return res.json({
      success: true,
      hasDiscount: discountPercentage > 0,
      discountType: discountType,
      discountPercentage: discountPercentage,
      message: message,
      completedAppointments: completedAppointments,
      totalAppointments: totalAppointments
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error checking discount eligibility',
      error: error.message
    });
  }
});

module.exports = router;