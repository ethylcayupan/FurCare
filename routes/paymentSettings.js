const express = require('express');
const router = express.Router();

let paymentSettings = {
  card: {
    enabled: false,
    bankName: '',
    accountName: '',
    accountNumber: '',
    instructions: 'Transfer to the account above using your bank\'s online banking, mobile app, or over-the-counter deposit. Send proof of payment via SMS or email.',
    notes: ''
  },
  gcash: {
    enabled: false,
    accountName: '',
    mobileNumber: '',
    notes: ''
  },
  paymaya: {
    enabled: false,
    accountName: '',
    mobileNumber: '',
    notes: ''
  },
  cash: {
    enabled: true, 
    instructions: 'Payment can be made at the shop upon service completion. Please bring exact change if possible.',
    notes: ''
  }
};

router.get('/', (req, res) => {
  
  res.json({
    success: true,
    data: paymentSettings
  });
});

router.post('/', (req, res) => {
  
  try {
    const settings = req.body;
    
    const enabledCount = Object.values(settings).filter(v => v.enabled === true).length;
    
    if (enabledCount === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one payment method must be enabled'
      });
    }
    
    if (settings.card?.enabled) {
      if (!settings.card.bankName || !settings.card.accountName || !settings.card.accountNumber) {
        return res.status(400).json({
          success: false,
          message: 'Card payment requires: Bank Name, Account Name, and Account Number'
        });
      }
    }
    
    if (settings.gcash?.enabled) {
      if (!settings.gcash.accountName || !settings.gcash.mobileNumber) {
        return res.status(400).json({
          success: false,
          message: 'GCash requires: Account Name and Mobile Number'
        });
      }
      const mobileRegex = /^09\d{9}$/;
      if (!mobileRegex.test(settings.gcash.mobileNumber)) {
        return res.status(400).json({
          success: false,
          message: 'GCash mobile number must be 11 digits starting with 09'
        });
      }
    }
    
    if (settings.paymaya?.enabled) {
      if (!settings.paymaya.accountName || !settings.paymaya.mobileNumber) {
        return res.status(400).json({
          success: false,
          message: 'PayMaya requires: Account Name and Mobile Number'
        });
      }
      const mobileRegex = /^09\d{9}$/;
      if (!mobileRegex.test(settings.paymaya.mobileNumber)) {
        return res.status(400).json({
          success: false,
          message: 'PayMaya mobile number must be 11 digits starting with 09'
        });
      }
    }
    
    paymentSettings = {
      card: settings.card || paymentSettings.card,
      gcash: settings.gcash || paymentSettings.gcash,
      paymaya: settings.paymaya || paymentSettings.paymaya,
      cash: settings.cash || paymentSettings.cash
    };
    
    
    const enabledMethods = [];
    if (paymentSettings.card.enabled) enabledMethods.push('Card/Bank Transfer');
    if (paymentSettings.gcash.enabled) enabledMethods.push('GCash');
    if (paymentSettings.paymaya.enabled) enabledMethods.push('PayMaya');
    if (paymentSettings.cash.enabled) enabledMethods.push('Cash');
    
    res.json({
      success: true,
      message: `Payment settings updated! Enabled: ${enabledMethods.join(', ')}`,
      data: paymentSettings
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update payment settings: ' + error.message
    });
  }
});

module.exports = router;