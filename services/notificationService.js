require('dotenv').config();

const cron = require('node-cron');
const Appointment = require('../models/appointment');
const Pet = require('../models/Pet');
const nodemailer = require('nodemailer');
const axios = require('axios');

const SHOP_NAME = process.env.SHOP_NAME || 'FurCare Pet Grooming';
const SHOP_SLOGAN = process.env.SHOP_SLOGAN || "Your Pet's Happiness is Our Priority";
const PRIMARY_COLOR = '#10b981';
const SECONDARY_COLOR = '#059669';





async function sendShopBookingNotification(appointment) {
  const { user, pet, service, appointmentDate, startTime, totalPrice, finalPrice } = appointment;
  
  const isBoarding = appointment.isBoarding || service.serviceName?.toLowerCase().includes('boarding');
  const dateFormatted = formatDate(appointmentDate);
  const timeFormatted = isBoarding ? 'Check-in' : formatTime(startTime);
  const displayPrice = finalPrice || totalPrice;
  const hasDiscount = finalPrice && finalPrice < totalPrice;
  
  let shopEmailSent = false;
  
  if (process.env.SHOP_EMAIL || process.env.EMAIL_USER) {
    const shopEmail = process.env.SHOP_EMAIL || process.env.EMAIL_USER;
    const subject = `🐾 NEW BOOKING: ${service.serviceName} - ${pet.name}`;
    
    const htmlBody = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 650px; margin: 20px auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
        
        <!-- HEADER -->
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px 30px; text-align: center;">
          <div style="font-size: 48px; margin-bottom: 10px;">🐾</div>
          <h1 style="margin: 0 0 10px 0; font-size: 28px; font-weight: 700;">NEW APPOINTMENT BOOKING</h1>
          <p style="margin: 0; font-size: 16px; opacity: 0.95;">${SHOP_NAME}</p>
          <div style="display: inline-block; background: #ef4444; color: white; padding: 8px 16px; border-radius: 20px; font-weight: 700; font-size: 13px; margin-top: 15px; animation: pulse 2s infinite;">
            ⚡ ACTION REQUIRED
          </div>
        </div>
        
        <!-- CONTENT -->
        <div style="padding: 35px 30px;">
          
          <!-- ACTION BOX -->
          <div style="background: linear-gradient(135deg, #dbeafe, #bfdbfe); padding: 20px; border-radius: 10px; margin-bottom: 25px; border-left: 4px solid #3b82f6; text-align: center;">
            <strong style="color: #1e40af; font-size: 16px; display: block; margin-bottom: 8px;">📋 New booking received!</strong>
            <p style="color: #1e3a8a; margin: 0; font-size: 14px;">Please review and confirm this appointment in your admin dashboard.</p>
          </div>
          
          <!-- BOOKING DETAILS -->
          <div style="background: #f9fafb; padding: 25px; margin: 20px 0; border-radius: 10px; border-left: 4px solid #667eea;">
            <h2 style="margin: 0 0 18px 0; color: #1f2937; font-size: 18px; font-weight: 700;">📅 Booking Details</h2>
            
            <table style="width: 100%; border-collapse: collapse;">
              <tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 10px 0; font-weight: 600; color: #6b7280;">Service:</td>
                <td style="padding: 10px 0; color: #1f2937; text-align: right;"><strong>${service.serviceName}</strong></td>
              </tr>
              <tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 10px 0; font-weight: 600; color: #6b7280;">Date:</td>
                <td style="padding: 10px 0; color: #1f2937; text-align: right;">${dateFormatted}</td>
              </tr>
              <tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 10px 0; font-weight: 600; color: #6b7280;">Time:</td>
                <td style="padding: 10px 0; color: #1f2937; text-align: right;">${timeFormatted}</td>
              </tr>
              ${isBoarding ? `
              <tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 10px 0; font-weight: 600; color: #6b7280;">Duration:</td>
                <td style="padding: 10px 0; color: #1f2937; text-align: right;"><strong>${appointment.boardingNights} Night(s)</strong></td>
              </tr>
              <tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 10px 0; font-weight: 600; color: #6b7280;">Check-out:</td>
                <td style="padding: 10px 0; color: #1f2937; text-align: right;">${new Date(appointment.boardingEndDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</td>
              </tr>
              ` : ''}
              <tr>
                <td style="padding: 10px 0; font-weight: 600; color: #6b7280;">Payment:</td>
                <td style="padding: 10px 0; color: #1f2937; text-align: right;">${appointment.paymentMethod.toUpperCase()}</td>
              </tr>
            </table>
          </div>
          
          <!-- PRICE BOX -->
          <div style="background: linear-gradient(135deg, #d1fae5, #a7f3d0); padding: 20px; border-radius: 10px; text-align: center; margin: 20px 0; border-left: 4px solid #10b981;">
            <div style="color: #065f46; font-size: 14px; font-weight: 600; margin-bottom: 8px;">💰 TOTAL AMOUNT</div>
            <div style="color: #047857; font-size: 32px; font-weight: 900;">₱${displayPrice.toLocaleString()}</div>
            ${hasDiscount ? `
              <div style="background: #fef3c7; padding: 10px; border-radius: 6px; margin-top: 10px; font-size: 13px; color: #92400e;">
                🎉 Original: ₱${totalPrice.toLocaleString()} | Discount: ₱${(totalPrice - finalPrice).toLocaleString()}
              </div>
            ` : ''}
          </div>
          
          <!-- CUSTOMER INFO -->
          <div style="background: #f9fafb; padding: 25px; margin: 20px 0; border-radius: 10px; border-left: 4px solid #667eea;">
            <h2 style="margin: 0 0 18px 0; color: #1f2937; font-size: 18px; font-weight: 700;">👤 Customer Information</h2>
            <table style="width: 100%; border-collapse: collapse;">
              <tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 10px 0; font-weight: 600; color: #6b7280;">Name:</td>
                <td style="padding: 10px 0; color: #1f2937; text-align: right;">${user.firstName} ${user.lastName}</td>
              </tr>
              <tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 10px 0; font-weight: 600; color: #6b7280;">Email:</td>
                <td style="padding: 10px 0; text-align: right;"><a href="mailto:${user.email}" style="color: #3b82f6; text-decoration: none;">${user.email}</a></td>
              </tr>
              <tr>
                <td style="padding: 10px 0; font-weight: 600; color: #6b7280;">Phone:</td>
                <td style="padding: 10px 0; text-align: right;"><a href="tel:${user.phone || 'N/A'}" style="color: #3b82f6; text-decoration: none;">${user.phone || 'Not provided'}</a></td>
              </tr>
            </table>
          </div>
          
          <!-- PET INFO -->
          <div style="background: #f9fafb; padding: 25px; margin: 20px 0; border-radius: 10px; border-left: 4px solid #667eea;">
            <h2 style="margin: 0 0 18px 0; color: #1f2937; font-size: 18px; font-weight: 700;">🐕 Pet Information</h2>
            <table style="width: 100%; border-collapse: collapse;">
              <tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 10px 0; font-weight: 600; color: #6b7280;">Pet Name:</td>
                <td style="padding: 10px 0; color: #1f2937; text-align: right;"><strong>${pet.name}</strong></td>
              </tr>
              <tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 10px 0; font-weight: 600; color: #6b7280;">Type:</td>
                <td style="padding: 10px 0; color: #1f2937; text-align: right;">${pet.type}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; font-weight: 600; color: #6b7280;">Breed:</td>
                <td style="padding: 10px 0; color: #1f2937; text-align: right;">${pet.breed}</td>
              </tr>
            </table>
          </div>
          
          ${appointment.staff && !isBoarding ? `
          <div style="background: #f9fafb; padding: 25px; margin: 20px 0; border-radius: 10px; border-left: 4px solid #667eea;">
            <h2 style="margin: 0 0 18px 0; color: #1f2937; font-size: 18px; font-weight: 700;">👨‍⚕️ Assigned Groomer</h2>
            <p style="margin: 0; color: #1f2937; font-size: 15px;">${appointment.staff.firstName} ${appointment.staff.lastName}</p>
          </div>
          ` : ''}
          
          ${appointment.notes ? `
          <div style="background: linear-gradient(135deg, #fef3c7, #fde68a); padding: 18px 20px; border-radius: 10px; margin: 20px 0; border-left: 4px solid #f59e0b;">
            <strong style="color: #92400e; display: block; margin-bottom: 8px; font-size: 15px;">📝 Special Instructions:</strong>
            <p style="color: #78350f; margin: 0; line-height: 1.6;">${appointment.notes}</p>
          </div>
          ` : ''}
          
        </div>
        
        <!-- FOOTER -->
        <div style="text-align: center; color: #6b7280; font-size: 13px; padding: 25px 30px; background: #f9fafb; border-top: 1px solid #e5e7eb;">
          <p style="margin: 5px 0;"><strong>🔔 Automated notification from ${SHOP_NAME}</strong></p>
          <p style="margin: 5px 0;">Booking ID: ${appointment._id}</p>
          <p style="margin: 5px 0;">Received: ${new Date().toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'short' })}</p>
        </div>
      </div>
    `;
    
    const result = await sendEmail(shopEmail, subject, htmlBody);
    shopEmailSent = result.success;
    
    if (shopEmailSent) {
    } else {
    }
  }
  
  return { shopEmailSent };
}


const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

function formatDate(date) {
  return new Date(date).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
}

function formatTime(timeStr) {
  const [hour, min] = timeStr.split(':').map(Number);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${min.toString().padStart(2, '0')} ${ampm}`;
}

async function sendEmail(to, subject, htmlBody) {
  if (!to) {
    return { success: false };
  }
  
  try {
    await transporter.sendMail({
      from: `"${SHOP_NAME}" <${process.env.EMAIL_USER}>`,
      replyTo: process.env.EMAIL_USER,
      to: to,
      subject: subject,
      html: htmlBody,
      headers: {
        'X-Mailer': SHOP_NAME,
      }
    });
    return { success: true };
  } catch (error) {
    return { success: false };
  }
}

async function sendSMS(to, message) {
  if (!to || !process.env.SEMAPHORE_API_KEY) {
    return { success: true, demo: true }; 
  }
  
  
  try {
    let phoneNumber = to.toString().trim().replace(/\D/g, '');
    
    if (phoneNumber.startsWith('63')) {
      phoneNumber = phoneNumber;
    } else if (phoneNumber.startsWith('0')) {
      phoneNumber = '63' + phoneNumber.substring(1);
    } else if (phoneNumber.length === 10) {
      phoneNumber = '63' + phoneNumber;
    } else {
      phoneNumber = '63' + phoneNumber;
    }
    
    
    const response = await axios.post('https://api.semaphore.co/api/v4/messages', {
      apikey: process.env.SEMAPHORE_API_KEY,
      number: phoneNumber,
      message: message,
      sendername: process.env.SENDER_NAME || 'FurCare'
    });
    
    if (response.data && response.data[0]?.message_id) {
      return { success: true, messageId: response.data[0].message_id };
    } else {
      return { success: false };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function sendBookingConfirmation(appointment) {
  const { user, pet, service, appointmentDate, startTime, notificationPreferences } = appointment;
  
  const isBoarding = appointment.isBoarding || service.serviceName?.toLowerCase().includes('boarding');
  const dateFormatted = formatDate(appointmentDate);
  const timeFormatted = isBoarding ? 'Check-in' : formatTime(startTime);
  
  let emailSent = false;
  let smsSent = false;
  
  if (notificationPreferences?.email && user.email) {
    const subject = `✅ Booking Confirmed - ${pet.name}'s Appointment - ${SHOP_NAME}`;
    const htmlBody = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 3px solid ${PRIMARY_COLOR}; border-radius: 15px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
        
        <!-- HEADER - No Logo, Just Text -->
        <div style="background: linear-gradient(135deg, ${PRIMARY_COLOR} 0%, ${SECONDARY_COLOR} 100%); padding: 40px 20px; text-align: center;">
          <div style="font-size: 48px; margin-bottom: 10px;">✅</div>
          <h1 style="color: white; margin: 0 0 8px 0; font-size: 32px; font-weight: 700; letter-spacing: -0.5px;">Booking Confirmed!</h1>
          <p style="color: rgba(255,255,255,0.95); margin: 0; font-size: 18px; font-weight: 500;">${SHOP_NAME}</p>
          <p style="color: rgba(255,255,255,0.85); margin: 5px 0 0 0; font-size: 14px;">${SHOP_SLOGAN}</p>
        </div>
        
        <!-- CONTENT -->
        <div style="padding: 35px 30px; background: linear-gradient(to bottom, #ffffff 0%, #f9fafb 100%);">
          <p style="font-size: 20px; color: #1f2937; margin: 0 0 10px 0;">Hi <strong style="color: ${PRIMARY_COLOR};">${user.firstName}</strong>,</p>
          
          <p style="font-size: 16px; color: #4b5563; line-height: 1.6; margin: 0 0 25px 0;">
            Thank you for choosing <strong>${SHOP_NAME}</strong>! Your appointment has been successfully confirmed. We can't wait to pamper <strong>${pet.name}</strong>! 🐾
          </p>
          
          <!-- APPOINTMENT CARD -->
          <div style="background: white; padding: 28px; border-radius: 12px; margin: 25px 0; border: 2px solid ${PRIMARY_COLOR}; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.15);">
            <h3 style="margin: 0 0 20px 0; color: ${PRIMARY_COLOR}; font-size: 22px; border-bottom: 2px solid #e5e7eb; padding-bottom: 12px;">📋 Appointment Details</h3>
            
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; font-size: 15px; color: #6b7280;">
                  <strong style="color: #1f2937;">🐾 Pet</strong>
                </td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; font-size: 15px; color: #1f2937; text-align: right;">
                  ${pet.name} (${pet.type})
                </td>
              </tr>
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; font-size: 15px; color: #6b7280;">
                  <strong style="color: #1f2937;">✂️ Service</strong>
                </td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; font-size: 15px; color: #1f2937; text-align: right;">
                  ${service.serviceName}
                </td>
              </tr>
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; font-size: 15px; color: #6b7280;">
                  <strong style="color: #1f2937;">📅 Date</strong>
                </td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; font-size: 15px; color: #1f2937; text-align: right;">
                  ${dateFormatted}
                </td>
              </tr>
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; font-size: 15px; color: #6b7280;">
                  <strong style="color: #1f2937;">🕐 Time</strong>
                </td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; font-size: 16px; font-weight: 600; color: ${PRIMARY_COLOR}; text-align: right;">
                  ${timeFormatted}
                </td>
              </tr>
              <tr>
                <td style="padding: 16px 0 0 0; font-size: 16px; color: #1f2937;">
                  <strong>💰 Total Price</strong>
                </td>
                <td style="padding: 16px 0 0 0; font-size: 24px; font-weight: 700; color: ${PRIMARY_COLOR}; text-align: right;">
                  ₱${appointment.totalPrice}
                </td>
              </tr>
            </table>
          </div>
          
          <!-- REMINDER BOX -->
          <div style="background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%); padding: 20px; border-radius: 10px; margin: 20px 0; border-left: 5px solid #3b82f6;">
            <p style="margin: 0; color: #1e40af; font-size: 15px; line-height: 1.5;">
              <strong>📧 Don't worry!</strong> We'll send you a reminder on the day of your appointment.
            </p>
          </div>
          
          <!-- CANCELLATION POLICY -->
          <div style="background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); padding: 18px; border-radius: 10px; margin: 20px 0; border-left: 5px solid #f59e0b;">
            <p style="margin: 0 0 8px 0; color: #92400e; font-weight: 700; font-size: 15px;">⚠️ Cancellation Policy</p>
            <p style="color: #92400e; margin: 0; font-size: 14px; line-height: 1.5;">
              You can cancel or reschedule up to <strong>2 hours before</strong> your scheduled appointment time.
            </p>
          </div>
          
          <!-- FOOTER -->
          <div style="text-align: center; margin-top: 35px; padding-top: 25px; border-top: 3px solid #e5e7eb;">
            <p style="font-size: 18px; color: #1f2937; margin: 5px 0; font-weight: 500;">See you soon! 🐾</p>
            <p style="font-size: 24px; color: ${PRIMARY_COLOR}; font-weight: 700; margin: 10px 0; letter-spacing: -0.5px;">🐾 ${SHOP_NAME}</p>
            <p style="font-size: 14px; color: #6b7280; margin: 5px 0; font-style: italic;">${SHOP_SLOGAN}</p>
          </div>
        </div>
      </div>
    `;
    
    const result = await sendEmail(user.email, subject, htmlBody);
    emailSent = result.success;
  }
  
  if (notificationPreferences?.sms && user.phone) {
    const smsMessage = `✅ ${SHOP_NAME}: Booking Confirmed!\n\nHi ${user.firstName}, ${pet.name}'s appointment is confirmed!\n\n📅 ${dateFormatted}\n🕐 ${timeFormatted}\n💰 ₱${appointment.totalPrice}\n\nSee you soon! 🐾`;
    
    const result = await sendSMS(user.phone, smsMessage);
    smsSent = result.success;
  }
  
  return { emailSent, smsSent };
}

async function sendSameDayReminder(appointment) {
  const { user, pet, service, startTime, notificationPreferences } = appointment;
  
  const isBoarding = appointment.isBoarding || service.serviceName?.toLowerCase().includes('boarding');
  const timeFormatted = isBoarding ? 'Check-in Today' : formatTime(startTime);
  
  let emailSent = false;
  let smsSent = false;
  
  if (notificationPreferences?.email && user.email) {
    const subject = `🔔 Reminder: ${pet.name}'s Appointment is TODAY! - ${SHOP_NAME}`;
    const htmlBody = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 3px solid #f59e0b; border-radius: 15px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
        
        <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 40px 20px; text-align: center;">
          <div style="font-size: 48px; margin-bottom: 10px;">🔔</div>
          <h1 style="color: white; margin: 0 0 8px 0; font-size: 32px; font-weight: 700;">Today's Appointment!</h1>
          <p style="color: rgba(255,255,255,0.95); margin: 0; font-size: 18px; font-weight: 500;">${SHOP_NAME}</p>
        </div>
        
        <div style="padding: 35px 30px; background: linear-gradient(to bottom, #ffffff 0%, #fffbeb 100%);">
          <p style="font-size: 20px; color: #1f2937; margin: 0 0 10px 0;">Hi <strong style="color: #f59e0b;">${user.firstName}</strong>,</p>
          <p style="font-size: 16px; color: #4b5563; margin: 0 0 25px 0;">
            Just a friendly reminder that <strong>${pet.name}</strong>'s appointment is <strong style="color: #f59e0b;">TODAY</strong>! 🎉
          </p>
          
          <div style="background: white; padding: 28px; border-radius: 12px; border: 2px solid #f59e0b; box-shadow: 0 4px 12px rgba(245, 158, 11, 0.15);">
            <h3 style="margin: 0 0 20px 0; color: #f59e0b; font-size: 22px;">📋 Today's Appointment</h3>
            <table style="width: 100%;">
              <tr><td style="padding: 10px 0; font-size: 15px; color: #6b7280;"><strong>🐾 Pet:</strong></td><td style="text-align: right; font-size: 15px;">${pet.name}</td></tr>
              <tr><td style="padding: 10px 0; font-size: 15px; color: #6b7280;"><strong>✂️ Service:</strong></td><td style="text-align: right; font-size: 15px;">${service.serviceName}</td></tr>
              <tr><td style="padding: 10px 0; font-size: 15px; color: #6b7280;"><strong>🕐 Time:</strong></td><td style="text-align: right; color: #f59e0b; font-size: 22px; font-weight: 700;">${timeFormatted}</td></tr>
            </table>
          </div>
          
          <div style="text-align: center; margin-top: 30px;">
            <p style="font-size: 24px; color: #f59e0b; font-weight: 700;">🐾 ${SHOP_NAME}</p>
            <p style="font-size: 14px; color: #6b7280;">${SHOP_SLOGAN}</p>
          </div>
        </div>
      </div>
    `;
    
    const result = await sendEmail(user.email, subject, htmlBody);
    emailSent = result.success;
  }
  
  if (notificationPreferences?.sms && user.phone) {
    const smsMessage = `🔔 ${SHOP_NAME}: ${pet.name}'s appointment is TODAY at ${timeFormatted}! See you soon! 🐾`;
    const result = await sendSMS(user.phone, smsMessage);
    smsSent = result.success;
  }
  
  return { emailSent, smsSent };
}

async function sendConfirmedNotification(appointment) {
  const { user, pet } = appointment;
  if (!user.email) return { success: false };
  
  const subject = `✅ Appointment Confirmed - ${pet.name} - ${SHOP_NAME}`;
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; background: #f9fafb; border-radius: 10px;">
      <h1 style="color: #10b981;">✅ Appointment Confirmed!</h1>
      <p>Hi ${user.firstName}, your appointment for ${pet.name} has been confirmed by our team!</p>
    </div>`;
  
  return await sendEmail(user.email, subject, htmlBody);
}

async function sendInProgressNotification(appointment) {
  const { user, pet } = appointment;
  if (!user.email) return { success: false };
  
  const subject = `🐾 ${pet.name}'s Service Started! - ${SHOP_NAME}`;
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; background: #f9fafb; border-radius: 10px;">
      <h1 style="color: #10b981;">🐾 Service In Progress!</h1>
      <p>Hi ${user.firstName}, ${pet.name}'s grooming has started!</p>
    </div>`;
  
  return await sendEmail(user.email, subject, htmlBody);
}

async function sendCompletedNotification(appointment) {
  const { user, pet } = appointment;
  if (!user.email) return { success: false };
  
  const subject = `✨ Service Complete - ${pet.name} - ${SHOP_NAME}`;
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; background: #f9fafb; border-radius: 10px;">
      <h1 style="color: #10b981;">✨ Service Complete!</h1>
      <p>Hi ${user.firstName}, ${pet.name} is all done and looking fabulous!</p>
    </div>`;
  
  return await sendEmail(user.email, subject, htmlBody);
}

async function sendCancelledNotification(appointment, reason, cancelledBy) {
  const { user, pet } = appointment;
  if (!user.email) return { success: false };
  
  const cancelledByText = cancelledBy === 'admin' ? `${SHOP_NAME} staff` : 'you';
  const subject = `❌ Appointment Cancelled - ${pet.name} - ${SHOP_NAME}`;
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; background: #f9fafb; border-radius: 10px;">
      <h1 style="color: #ef4444;">❌ Appointment Cancelled</h1>
      <p>Hi ${user.firstName}, your appointment for ${pet.name} has been cancelled by ${cancelledByText}.</p>
      ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
    </div>`;
  
  return await sendEmail(user.email, subject, htmlBody);
}

async function checkSameDayReminders() {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    
    const appointments = await Appointment.find({
      appointmentDate: { $gte: todayStart, $lte: todayEnd },
      status: { $in: ['pending', 'confirmed'] },
      reminderSent: { $ne: true }
    })
    .populate('user', 'firstName lastName email phone')
    .populate('pet', 'name type')
    .populate('service', 'serviceName');
    
    
    for (const appointment of appointments) {
      if (appointment.user && appointment.pet && appointment.service) {
        const result = await sendSameDayReminder(appointment);
        
        if (result.emailSent || result.smsSent) {
          appointment.reminderSent = true;
          await appointment.save();
        }
      }
    }
  } catch (error) {
  }
}

function startReminderScheduler() {
  
  cron.schedule('0 8 * * *', () => {
    checkSameDayReminders();
  });
  
}

module.exports = {
  sendBookingConfirmation,
  sendShopBookingNotification,
  sendSameDayReminder,
  sendConfirmedNotification,
  sendInProgressNotification,
  sendCompletedNotification,
  sendCancelledNotification,
  checkSameDayReminders,
  startReminderScheduler
};