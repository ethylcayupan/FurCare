const formatShopBookingNotification = (appointment) => {
    const { user, pet, service, staff, appointmentDate, startTime, totalPrice, paymentMethod, isBoarding, boardingNights, finalPrice } = appointment;
    
    const date = new Date(appointmentDate);
    const formattedDate = date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    
    const subject = `🐾 NEW BOOKING: ${service.serviceName} - ${pet.name}`;
    
    const displayPrice = finalPrice || totalPrice;
    const hasDiscount = finalPrice && finalPrice < totalPrice;
    
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { 
                font-family: 'Segoe UI', Arial, sans-serif; 
                line-height: 1.6; 
                color: #333;
                background-color: #f5f5f5;
                margin: 0;
                padding: 0;
            }
            .container { 
                max-width: 650px; 
                margin: 20px auto; 
                background: white;
                border-radius: 12px;
                overflow: hidden;
                box-shadow: 0 4px 20px rgba(0,0,0,0.1);
            }
            .header { 
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                color: white; 
                padding: 40px 30px; 
                text-align: center;
            }
            .header h1 {
                margin: 0 0 10px 0;
                font-size: 28px;
                font-weight: 700;
            }
            .header p {
                margin: 0;
                font-size: 16px;
                opacity: 0.95;
            }
            .urgent-badge {
                display: inline-block;
                background: #ef4444;
                color: white;
                padding: 8px 16px;
                border-radius: 20px;
                font-weight: 700;
                font-size: 13px;
                margin-top: 15px;
                animation: pulse 2s infinite;
            }
            @keyframes pulse {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.8; }
            }
            .content { 
                padding: 35px 30px;
            }
            .info-box { 
                background: #f9fafb; 
                padding: 25px; 
                margin: 20px 0; 
                border-radius: 10px; 
                border-left: 4px solid #667eea;
            }
            .info-box h2 {
                margin-top: 0;
                margin-bottom: 18px;
                color: #1f2937;
                font-size: 18px;
                font-weight: 700;
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .info-row { 
                display: flex; 
                justify-content: space-between; 
                padding: 10px 0; 
                border-bottom: 1px solid #e5e7eb;
            }
            .info-row:last-child { 
                border-bottom: none; 
            }
            .label { 
                font-weight: 600; 
                color: #6b7280;
                flex: 0 0 140px;
            }
            .value { 
                color: #1f2937; 
                font-weight: 500;
                text-align: right;
                flex: 1;
            }
            .highlight { 
                background: linear-gradient(135deg, #fef3c7, #fde68a); 
                padding: 18px 20px; 
                border-radius: 10px; 
                margin: 20px 0; 
                border-left: 4px solid #f59e0b;
            }
            .highlight strong {
                color: #92400e;
                display: block;
                margin-bottom: 8px;
                font-size: 15px;
            }
            .highlight p {
                color: #78350f;
                margin: 0;
                line-height: 1.6;
            }
            .action-box {
                background: linear-gradient(135deg, #dbeafe, #bfdbfe);
                padding: 20px;
                border-radius: 10px;
                margin: 25px 0;
                border-left: 4px solid #3b82f6;
                text-align: center;
            }
            .action-button {
                display: inline-block;
                background: #3b82f6;
                color: white;
                padding: 14px 32px;
                border-radius: 8px;
                text-decoration: none;
                font-weight: 700;
                margin-top: 12px;
                transition: background 0.3s;
            }
            .action-button:hover {
                background: #2563eb;
            }
            .price-box {
                background: linear-gradient(135deg, #d1fae5, #a7f3d0);
                padding: 20px;
                border-radius: 10px;
                text-align: center;
                margin: 20px 0;
                border-left: 4px solid #10b981;
            }
            .price-label {
                color: #065f46;
                font-size: 14px;
                font-weight: 600;
                margin-bottom: 8px;
            }
            .price-value {
                color: #047857;
                font-size: 32px;
                font-weight: 900;
            }
            .discount-info {
                background: #fef3c7;
                padding: 10px;
                border-radius: 6px;
                margin-top: 10px;
                font-size: 13px;
                color: #92400e;
            }
            .footer { 
                text-align: center; 
                color: #6b7280; 
                font-size: 13px; 
                padding: 25px 30px;
                background: #f9fafb;
                border-top: 1px solid #e5e7eb;
            }
            .footer p {
                margin: 5px 0;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🐾 NEW APPOINTMENT BOOKING</h1>
                <p>FurCare Pet Grooming System</p>
                <div class="urgent-badge">⚡ ACTION REQUIRED</div>
            </div>
            
            <div class="content">
                <div class="action-box">
                    <strong style="color: #1e40af; font-size: 16px;">📋 New booking received!</strong>
                    <p style="color: #1e3a8a; margin: 8px 0 0 0;">Please review and confirm this appointment in your admin dashboard.</p>
                    <a href="http://localhost:3000/admin/appointments" class="action-button">
                        VIEW IN DASHBOARD →
                    </a>
                </div>
                
                <div class="info-box">
                    <h2>📅 Booking Details</h2>
                    <div class="info-row">
                        <span class="label">Service:</span>
                        <span class="value"><strong>${service.serviceName}</strong></span>
                    </div>
                    <div class="info-row">
                        <span class="label">Date:</span>
                        <span class="value">${formattedDate}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">Time:</span>
                        <span class="value">${startTime || 'All Day'}</span>
                    </div>
                    ${isBoarding ? `
                    <div class="info-row">
                        <span class="label">Duration:</span>
                        <span class="value"><strong>${boardingNights} Night(s)</strong></span>
                    </div>
                    <div class="info-row">
                        <span class="label">Check-out:</span>
                        <span class="value">${new Date(appointment.boardingEndDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                    </div>
                    ` : ''}
                    <div class="info-row">
                        <span class="label">Payment Method:</span>
                        <span class="value">${paymentMethod.toUpperCase()}</span>
                    </div>
                </div>
                
                <div class="price-box">
                    <div class="price-label">💰 TOTAL AMOUNT</div>
                    <div class="price-value">₱${displayPrice.toLocaleString()}</div>
                    ${hasDiscount ? `
                        <div class="discount-info">
                            🎉 Original: ₱${totalPrice.toLocaleString()} | 
                            Discount Applied: ₱${(totalPrice - finalPrice).toLocaleString()}
                        </div>
                    ` : ''}
                </div>
                
                <div class="info-box">
                    <h2>👤 Customer Information</h2>
                    <div class="info-row">
                        <span class="label">Name:</span>
                        <span class="value">${user.firstName} ${user.lastName}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">Email:</span>
                        <span class="value"><a href="mailto:${user.email}" style="color: #3b82f6; text-decoration: none;">${user.email}</a></span>
                    </div>
                    <div class="info-row">
                        <span class="label">Phone:</span>
                        <span class="value"><a href="tel:${user.phone || 'N/A'}" style="color: #3b82f6; text-decoration: none;">${user.phone || 'Not provided'}</a></span>
                    </div>
                </div>
                
                <div class="info-box">
                    <h2>🐕 Pet Information</h2>
                    <div class="info-row">
                        <span class="label">Pet Name:</span>
                        <span class="value"><strong>${pet.name}</strong></span>
                    </div>
                    <div class="info-row">
                        <span class="label">Type:</span>
                        <span class="value">${pet.type}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">Breed:</span>
                        <span class="value">${pet.breed}</span>
                    </div>
                    ${pet.age ? `
                    <div class="info-row">
                        <span class="label">Age:</span>
                        <span class="value">${pet.age} years</span>
                    </div>
                    ` : ''}
                </div>
                
                ${staff && !isBoarding ? `
                <div class="info-box">
                    <h2>👨‍⚕️ Assigned Groomer</h2>
                    <div class="info-row">
                        <span class="label">Name:</span>
                        <span class="value">${staff.firstName} ${staff.lastName}</span>
                    </div>
                </div>
                ` : ''}
                
                ${appointment.notes ? `
                <div class="highlight">
                    <strong>📝 Special Instructions from Customer:</strong>
                    <p>${appointment.notes}</p>
                </div>
                ` : ''}
            </div>
            
            <div class="footer">
                <p><strong>🔔 This is an automated notification from FurCare Booking System</strong></p>
                <p>Booking ID: ${appointment._id || 'N/A'}</p>
                <p>Received: ${new Date().toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'short' })}</p>
            </div>
        </div>
    </body>
    </html>
    `;
    
    return { subject, html };
};

module.exports = { formatShopBookingNotification };