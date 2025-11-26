const API_BASE_URL = 'http://localhost:3001';
const API_URL = `${API_BASE_URL}/api`;

let allSlots = [];
let currentManagement = 'grooming';
let boardingData = null;
let allServices = [];
let allStaff = [];

function getPhilippineDate() {
    const now = new Date();
    const utcTimestamp = now.getTime() + (now.getTimezoneOffset() * 60000);
    const phTimestamp = utcTimestamp + (8 * 60 * 60 * 1000);
    return new Date(phTimestamp);
}

function formatPhilippineDate(date) {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function showConfirmModal(options) {
    return new Promise((resolve) => {
        const modal = document.createElement('div');
        modal.className = 'logout-modal';
        modal.innerHTML = `
            <div class="modal-backdrop"></div>
            <div class="modal-content">
                <div class="modal-icon">
                    <i class="fas fa-${options.icon || 'question-circle'}" style="font-size: 2.5rem;"></i>
                </div>
                <h2>${options.title || 'Confirm Action'}</h2>
                <p style="white-space: pre-line;">${options.message || 'Are you sure?'}</p>
                <div class="modal-actions">
                    <button class="btn-cancel">
                        <i class="fas fa-times"></i> ${options.cancelText || 'Cancel'}
                    </button>
                    <button class="btn-confirm">
                        <i class="fas fa-check"></i> ${options.confirmText || 'Confirm'}
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        const cancelBtn = modal.querySelector('.btn-cancel');
        const confirmBtn = modal.querySelector('.btn-confirm');
        const backdrop = modal.querySelector('.modal-backdrop');
        
        const close = (result) => {
            modal.style.animation = 'modalFadeOut 0.3s ease';
            setTimeout(() => {
                modal.remove();
                resolve(result);
            }, 300);
        };
        
        cancelBtn.onclick = () => close(false);
        confirmBtn.onclick = () => close(true);
        backdrop.onclick = () => close(false);
    });
}

function showLoadingModal(message = 'Processing...') {
    const modal = document.createElement('div');
    modal.className = 'logout-modal';
    modal.id = 'loadingModal';
    modal.innerHTML = `
        <div class="modal-backdrop"></div>
        <div class="modal-content">
            <div class="loading-state">
                <div class="spinner"></div>
                <span>${message}</span>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

function hideLoadingModal() {
    const modal = document.getElementById('loadingModal');
    if (modal) modal.remove();
}

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    
    const today = getPhilippineDate();
    const weekLater = new Date(today);
    weekLater.setDate(weekLater.getDate() + 7);
    
    document.getElementById('groomingStartDate').value = formatPhilippineDate(today);
    document.getElementById('groomingEndDate').value = formatPhilippineDate(weekLater);
    document.getElementById('boardingStartDate').value = formatPhilippineDate(today);
    document.getElementById('boardingEndDate').value = formatPhilippineDate(weekLater);
    
    Promise.all([loadServicesFilter(), loadStaffFilter()])
        .then(() => loadGroomingAvailability());
});

function switchManagement(type) {
    currentManagement = type;
    document.querySelectorAll('.management-tab').forEach(tab => tab.classList.remove('active'));
    event.target.closest('.management-tab').classList.add('active');
    document.getElementById('groomingSection').classList.toggle('active', type === 'grooming');
    document.getElementById('boardingSection').classList.toggle('active', type === 'boarding');
    
    if (type === 'boarding') loadBoardingAvailability();
    else loadGroomingAvailability();
}

async function loadStaffFilter() {
    try {
        const token = localStorage.getItem('furcare_token');
        const response = await fetch(`${API_URL}/staff`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) return;
        const result = await response.json();
        allStaff = result.data || result || [];
        const activeStaff = allStaff.filter(s => s.isActive);
        const filterStaff = document.getElementById('filterStaff');
        if (filterStaff) {
            filterStaff.innerHTML = '<option value="">All Staff</option>';
            activeStaff.forEach(s => {
                filterStaff.innerHTML += `<option value="${s._id}">${s.firstName} ${s.lastName}</option>`;
            });
        }
    } catch (error) {
        showMessage('Failed to load staff', 'error');
    }
}

async function loadServicesFilter() {
    try {
        const response = await fetch(`${API_URL}/services`);
        if (!response.ok) return;
        const result = await response.json();
        allServices = result.success && result.data ? result.data : (Array.isArray(result) ? result : []);
        const activeServices = allServices.filter(s => 
            s.isActive !== false && !s.serviceName.toLowerCase().includes('boarding')
        );
        const filterService = document.getElementById('filterService');
        if (filterService) {
            filterService.innerHTML = '<option value="">All Services</option>';
            activeServices.forEach(s => {
                filterService.innerHTML += `<option value="${s._id}">${s.serviceName} (${s.duration}m)</option>`;
            });
        }
    } catch (error) {
        showMessage('Failed to load services', 'error');
    }
}

async function loadGroomingAvailability() {
    const startDate = document.getElementById('groomingStartDate').value;
    const endDate = document.getElementById('groomingEndDate').value;
    const container = document.getElementById('groomingContainer');
    
    if (!startDate || !endDate) {
        container.innerHTML = `
            <div style="text-align: center; padding: 60px; color: #6b7280;">
                <i class="fas fa-calendar-alt" style="font-size: 64px; margin-bottom: 20px; opacity: 0.3;"></i>
                <h3>Select a date range</h3>
            </div>
        `;
        return;
    }
    
    container.innerHTML = `
        <div style="text-align: center; padding: 40px;">
            <i class="fas fa-spinner fa-spin" style="font-size: 48px; color: #667eea;"></i>
            <p style="margin-top: 20px; color: #6b7280;">Loading...</p>
        </div>
    `;
    
    try {
        const token = localStorage.getItem('furcare_token');
        const params = new URLSearchParams();
        params.append('startDate', startDate);
        params.append('endDate', endDate);
        
        const serviceId = document.getElementById('filterService')?.value;
        if (serviceId && serviceId.trim() !== '') params.append('service', serviceId);
        
        const staffId = document.getElementById('filterStaff')?.value;
        if (staffId && staffId.trim() !== '') params.append('staff', staffId);
        
        const response = await fetch(`${API_URL}/slots/availability-range?${params}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!response.ok) throw new Error('Failed to load data');
        const result = await response.json();
        
        if (!result.success || !result.data) {
            throw new Error('No data received');
        }
        
        renderGroomingAvailabilityRange(result.data);
    } catch (error) {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #ef4444;">
                <i class="fas fa-exclamation-circle" style="font-size: 48px;"></i>
                <h3>Error loading slots</h3>
                <button class="refresh-boarding-btn" onclick="loadGroomingAvailability()">
                    <i class="fas fa-sync"></i> Retry
                </button>
            </div>
        `;
    }
}

async function generateAllSlots() {
    const startDate = document.getElementById('groomingStartDate').value;
    const endDate = document.getElementById('groomingEndDate').value;
    const serviceId = document.getElementById('filterService').value;
    const staffId = document.getElementById('filterStaff').value;
    
    if (!startDate || !endDate) {
        showMessage('Select a date range first', 'error');
        return;
    }
    
    if (!serviceId && !staffId) {
        const confirmed = await showConfirmModal({
            icon: 'calendar-plus',
            title: 'Generate All Slots?',
            message: `Generate slots for ALL services and staff?\n\nDate Range: ${startDate} to ${endDate}\n\nThis may take a while.`,
            confirmText: 'Generate All',
            cancelText: 'Cancel'
        });
        if (!confirmed) return;
        await generateAllServicesAllStaff(startDate, endDate);
    } else if (serviceId && !staffId) {
        const service = allServices.find(s => s._id === serviceId);
        const confirmed = await showConfirmModal({
            icon: 'calendar-plus',
            title: 'Generate Service Slots?',
            message: `Generate slots for:\n"${service?.serviceName}"\n\nAll staff members\nDate: ${startDate} to ${endDate}`,
            confirmText: 'Generate',
            cancelText: 'Cancel'
        });
        if (!confirmed) return;
        await generateForService(serviceId, startDate, endDate);
    } else {
        const confirmed = await showConfirmModal({
            icon: 'calendar-plus',
            title: 'Generate Slots?',
            message: `Generate slots for selected filters?\n\nDate: ${startDate} to ${endDate}`,
            confirmText: 'Generate',
            cancelText: 'Cancel'
        });
        if (!confirmed) return;
        await generateForService(serviceId, startDate, endDate);
    }
}

async function generateAllServicesAllStaff(startDate, endDate) {
    try {
        showLoadingModal('Generating slots for all services...');
        
        const token = localStorage.getItem('furcare_token');
        const activeServices = allServices.filter(s => 
            s.isActive !== false && !s.serviceName.toLowerCase().includes('boarding')
        );
        
        if (activeServices.length === 0) {
            hideLoadingModal();
            showMessage('No active services found', 'error');
            return;
        }
        
        let totalGenerated = 0;
        
        for (const service of activeServices) {
            try {
                const response = await fetch(`${API_URL}/slots/generate`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        serviceId: service._id,
                        startDate: startDate,
                        endDate: endDate
                    })
                });
                
                if (response.ok) {
                    const result = await response.json();
                    if (result.success) {
                        totalGenerated += result.generated || 0;
                    }
                }
            } catch (err) {
            }
            await new Promise(resolve => setTimeout(resolve, 300));
        }
        
        hideLoadingModal();
        showMessage(`Generated ${totalGenerated} slots`, 'success');
        setTimeout(() => loadGroomingAvailability(), 1000);
    } catch (error) {
        hideLoadingModal();
        showMessage('Generation failed', 'error');
    }
}

async function generateForService(serviceId, startDate, endDate) {
    try {
        showLoadingModal('Generating slots...');
        
        const token = localStorage.getItem('furcare_token');
        const response = await fetch(`${API_URL}/slots/generate`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ serviceId, startDate, endDate })
        });
        
        hideLoadingModal();
        
        if (!response.ok) throw new Error('Failed');
        const result = await response.json();
        
        let msg = `Generated ${result.generated} slots`;
        if (result.skippedDates && result.skippedDates.length > 0) {
            msg += `\n\nSkipped ${result.skippedDates.length} dates:`;
            result.skippedDates.forEach(d => {
                msg += `\n• ${d.date}: ${d.reason}`;
            });
            msg += `\n\nTo generate anyway, use Force Generate.`;
        }
        
        showMessage(msg, 'success');
        await loadGroomingAvailability();
    } catch (error) {
        hideLoadingModal();
        showMessage('Generation failed', 'error');
    }
}

async function forceGenerateSlots() {
    const startDate = document.getElementById('groomingStartDate').value;
    const endDate = document.getElementById('groomingEndDate').value;
    const serviceId = document.getElementById('filterService').value;
    
    if (!startDate || !endDate) {
        showMessage('Select date range first', 'error');
        return;
    }
    
    if (!serviceId) {
        showMessage('Select a service first', 'error');
        return;
    }
    
    const confirmed = await showConfirmModal({
        icon: 'exclamation-triangle',
        title: 'Force Generate Slots?',
        message: `⚠️ WARNING\n\nThis will generate slots even on holidays and closed dates.\n\nDate Range: ${startDate} to ${endDate}\n\nThis action cannot be undone.`,
        confirmText: 'Force Generate',
        cancelText: 'Cancel'
    });
    
    if (!confirmed) return;
    
    try {
        showLoadingModal('Force generating slots...');
        
        const token = localStorage.getItem('furcare_token');
        const response = await fetch(`${API_URL}/slots/generate`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                serviceId, 
                startDate, 
                endDate,
                ignoreHolidays: true
            })
        });
        
        hideLoadingModal();
        
        if (!response.ok) throw new Error('Failed');
        const result = await response.json();
        
        showMessage(`✓ Force generated ${result.generated} slots`, 'success');
        await loadGroomingAvailability();
    } catch (error) {
        hideLoadingModal();
        showMessage('Force generation failed', 'error');
    }
}

async function autoFillMissingSlots() {
    const startDate = document.getElementById('groomingStartDate').value;
    const endDate = document.getElementById('groomingEndDate').value;
    
    if (!startDate || !endDate) {
        showMessage('Select date range first', 'error');
        return;
    }
    
    const confirmed = await showConfirmModal({
        icon: 'magic',
        title: 'Auto-Fill Missing Slots?',
        message: `This will analyze the date range and automatically fill any gaps in your schedule.\n\nDate Range: ${startDate} to ${endDate}\n\nThe system will identify missing slots and generate them.`,
        confirmText: 'Auto-Fill',
        cancelText: 'Cancel'
    });
    
    if (!confirmed) return;
    
    try {
        showLoadingModal('Analyzing and filling gaps...');
        
        const token = localStorage.getItem('furcare_token');
        const response = await fetch(`${API_URL}/slots/auto-fill-missing`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ startDate, endDate })
        });
        
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            hideLoadingModal();
            throw new Error('Endpoint not found. Update backend.');
        }
        
        hideLoadingModal();
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed');
        }
        
        const result = await response.json();
        
        if (result.success) {
            showMessage(`✓ Filled ${result.generated} gaps\n${result.servicesFilled} services, ${result.staffFilled} staff`, 'success');
            setTimeout(() => loadGroomingAvailability(), 1000);
        } else {
            throw new Error(result.message || 'Failed');
        }
    } catch (error) {
        hideLoadingModal();
        showMessage(error.message, 'error');
    }
}

function renderGroomingAvailabilityRange(data) {
    const container = document.getElementById('groomingContainer');
    
    if (!data || Object.keys(data).length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 60px; color: #6b7280;">
                <i class="fas fa-calendar-times" style="font-size: 64px; opacity: 0.3;"></i>
                <h3>No data</h3>
            </div>
        `;
        return;
    }
    
    const dates = Object.keys(data).sort();
    const html = dates.map(dateStr => {
        const dateData = data[dateStr];
        const dateObj = new Date(dateStr);
        const formattedDate = dateObj.toLocaleDateString('en-US', { 
            weekday: 'long', month: 'short', day: 'numeric', year: 'numeric'
        });
        
        const isClosed = dateData.isClosed || false;
        const closureReason = dateData.closureReason || 'Closed';
        const services = dateData.services || {};
        
        if (isClosed) {
            return `
                <div style="margin-bottom: 35px;">
                    <h3 style="color: white; padding: 15px 20px; background: linear-gradient(135deg, #9ca3af, #6b7280); border-radius: 12px;">
                        <i class="fas fa-calendar"></i> ${formattedDate}
                    </h3>
                    <div style="background: white; border-radius: 15px; padding: 40px; text-align: center;">
                        <i class="fas fa-ban" style="font-size: 4rem; color: #9ca3af; margin-bottom: 20px;"></i>
                        <h4 style="color: #6b7280; font-size: 1.3rem; margin: 0;">CLOSED</h4>
                        <p style="color: #9ca3af;">${closureReason}</p>
                    </div>
                </div>
            `;
        }
        
        const serviceNames = Object.keys(services);
        if (serviceNames.length === 0) {
            return `
                <div style="margin-bottom: 35px;">
                    <h3 style="color: white; padding: 15px 20px; background: linear-gradient(135deg, #667eea, #764ba2); border-radius: 12px;">
                        <i class="fas fa-calendar"></i> ${formattedDate}
                    </h3>
                    <div style="background: white; border-radius: 15px; padding: 30px; text-align: center; color: #6b7280;">
                        <i class="fas fa-info-circle" style="font-size: 3rem; opacity: 0.5;"></i>
                        <p>No slots</p>
                    </div>
                </div>
            `;
        }
        
        const servicesHtml = serviceNames.map(serviceName => {
            const serviceSlots = services[serviceName] || [];
            if (serviceSlots.length === 0) return '';
            
            const availCount = serviceSlots.filter(s => s.isAvailable && !s.isBooked).length;
            const bookedCount = serviceSlots.filter(s => s.isBooked).length;
            
            return `
                <div style="margin-bottom: 30px; background: white; border-radius: 15px; padding: 20px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 15px; padding-bottom: 10px; border-bottom: 2px solid #f3f4f6;">
                        <h4 style="color: #667eea; margin: 0;">${serviceName}</h4>
                        <div style="display: flex; gap: 15px; font-size: 13px;">
                            <span style="color: #10b981; font-weight: 600;">
                                <i class="fas fa-check-circle"></i> ${availCount}
                            </span>
                            <span style="color: #6366f1; font-weight: 600;">
                                <i class="fas fa-calendar-check"></i> ${bookedCount}
                            </span>
                        </div>
                    </div>
                    <div class="slot-grid-compact">
                        ${serviceSlots.map(s => slotCardCompact(s)).join('')}
                    </div>
                </div>
            `;
        }).join('');
        
        return `
            <div style="margin-bottom: 35px;">
                <h3 style="color: white; padding: 15px 20px; background: linear-gradient(135deg, #667eea, #764ba2); border-radius: 12px;">
                    <i class="fas fa-calendar"></i> ${formattedDate}
                </h3>
                ${servicesHtml}
            </div>
        `;
    }).join('');
    
    container.innerHTML = html;
}

function slotCardCompact(s) {
    const status = s.isBooked ? 'booked' : 'available';
    const statusText = s.isBooked ? 'Booked' : 'Available';
    let staffName = 'No Staff';
    if (s.staff) {
        staffName = `${s.staff.firstName || ''} ${s.staff.lastName || ''}`.trim() || 'Unknown';
    }

    return `
        <div class="slot-card-compact ${status}">
            <div class="slot-top">
                <div class="slot-time-compact">
                    <i class="fas fa-clock"></i> ${s.timeSlot || 'N/A'}
                </div>
                <span class="slot-badge-compact ${status}">
                    <i class="fas fa-${status === 'booked' ? 'check-circle' : 'circle'}"></i>
                    ${statusText}
                </span>
            </div>
            <div class="slot-details">
                <div class="slot-det">
                    <i class="fas fa-user-md" style="color: #667eea;"></i> 
                    <strong>Groomer:</strong> ${staffName}
                </div>
                ${s.isBooked && s.pet ? `
                    <div class="slot-det">
                        <i class="fas fa-paw" style="color: #f59e0b;"></i> 
                        <strong>Pet:</strong> ${s.pet.petName || 'Unknown'}
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}

async function refreshGroomingData() {
    const btn = document.getElementById('refreshGroomingBtn');
    if (!btn) return;
    btn.disabled = true;
    try {
        await loadGroomingAvailability();
        showMessage('Refreshed', 'success');
    } finally {
        btn.disabled = false;
    }
}

async function loadBoardingAvailability() {
    const startDate = document.getElementById('boardingStartDate').value;
    const endDate = document.getElementById('boardingEndDate').value;
    const container = document.getElementById('boardingContainer');
    
    if (!startDate || !endDate) {
        container.innerHTML = `
            <div style="text-align: center; padding: 60px; color: #6b7280;">
                <i class="fas fa-calendar-alt" style="font-size: 64px; margin-bottom: 20px; opacity: 0.3;"></i>
                <h3>Select a date range</h3>
            </div>
        `;
        return;
    }
    
    container.innerHTML = `
        <div style="text-align: center; padding: 40px;">
            <i class="fas fa-spinner fa-spin" style="font-size: 48px; color: #667eea;"></i>
            <p style="margin-top: 20px; color: #6b7280;">Loading boarding...</p>
        </div>
    `;
    
    try {
        const token = localStorage.getItem('furcare_token');
        const response = await fetch(`${API_URL}/boarding/rooms/availability-range?startDate=${startDate}&endDate=${endDate}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!response.ok) throw new Error('Failed to load boarding data');
        const result = await response.json();
        boardingData = result.data;
        renderBoardingAvailability();
    } catch (error) {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #ef4444;">
                <i class="fas fa-exclamation-circle" style="font-size: 48px;"></i>
                <h3>Error loading boarding</h3>
                <button class="refresh-boarding-btn" onclick="loadBoardingAvailability()">
                    <i class="fas fa-sync"></i> Retry
                </button>
            </div>
        `;
    }
}

function renderBoardingAvailability() {
    const container = document.getElementById('boardingContainer');
    
    if (!boardingData || Object.keys(boardingData).length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #6b7280;">
                <i class="fas fa-info-circle" style="font-size: 48px;"></i>
                <h3>No boarding data</h3>
            </div>
        `;
        return;
    }
    
    const roomIds = new Set();
    Object.values(boardingData).forEach(dateData => {
        if (dateData && dateData.rooms) {
            Object.keys(dateData.rooms).forEach(roomId => roomIds.add(roomId));
        }
    });
    
    const roomNames = {};
    const roomPrices = {};
    Object.values(boardingData).forEach(dateData => {
        if (dateData && dateData.rooms) {
            Object.entries(dateData.rooms).forEach(([roomId, roomInfo]) => {
                if (roomInfo && roomInfo.roomName && !roomNames[roomId]) {
                    roomNames[roomId] = roomInfo.roomName;
                    roomPrices[roomId] = roomInfo.roomPrice || 0;
                }
            });
        }
    });
    
    const html = Array.from(roomIds).map(roomId => {
        const roomName = roomNames[roomId] || 'Unknown Room';
        const dates = Object.keys(boardingData).sort();
        
        const dateCards = dates.map(date => {
            const dateInfo = boardingData[date];
            if (!dateInfo) return '';
            const roomData = dateInfo.rooms ? dateInfo.rooms[roomId] : null;
            if (!roomData) return '';
            
            const totalSlots = roomData.totalSlots || 0;
            const bookedSlots = roomData.bookedSlots || 0;
            const availableSlots = roomData.availableSlots || 0;
            const percent = totalSlots > 0 ? (availableSlots / totalSlots) * 100 : 0;
            
            const isClosed = dateInfo.isClosed || dateInfo.isHoliday || false;
            const closureReason = dateInfo.closureReason || null;
            
            let cardClass = 'available';
            let statusIcon = 'check-circle';
            let statusColor = '#10b981';
            
            if (isClosed) {
                cardClass = 'closed';
                statusIcon = 'ban';
                statusColor = '#6b7280';
            } else if (availableSlots === 0) {
                cardClass = 'full';
                statusIcon = 'times-circle';
                statusColor = '#ef4444';
            } else if (percent <= 33) {
                cardClass = 'limited';
                statusIcon = 'exclamation-circle';
                statusColor = '#f59e0b';
            }
            
            const dateObj = new Date(date);
            const dateStr = dateObj.toLocaleDateString('en-US', { 
                weekday: 'short', month: 'short', day: 'numeric' 
            });
            
            return `
                <div class="date-slot-card ${cardClass}">
                    <div class="date-slot-date">
                        <i class="fas fa-calendar"></i> ${dateStr}
                    </div>
                    ${isClosed ? `
                        <div style="padding: 15px; text-align: center;">
                            <i class="fas fa-ban" style="font-size: 2rem; color: #9ca3af;"></i>
                            <div style="font-size: 0.9rem; font-weight: 600; color: #6b7280;">CLOSED</div>
                            ${closureReason ? `<div style="font-size: 0.75rem; color: #9ca3af;">${closureReason}</div>` : ''}
                        </div>
                    ` : `
                        <div class="date-slot-stats">
                            <div class="date-slot-stat">
                                <span style="color: ${statusColor};">
                                    <i class="fas fa-${statusIcon}"></i> Available:
                                </span>
                                <strong>${availableSlots}</strong>
                            </div>
                            <div class="date-slot-stat">
                                <span style="color: #6366f1;">
                                    <i class="fas fa-calendar-check"></i> Booked:
                                </span>
                                <strong>${bookedSlots}</strong>
                            </div>
                            <div class="date-slot-stat">
                                <span style="color: #6b7280;">
                                    <i class="fas fa-door-open"></i> Total:
                                </span>
                                <strong>${totalSlots}</strong>
                            </div>
                        </div>
                    `}
                </div>
            `;
        }).join('');
        
        let totalAvailable = 0;
        let totalBooked = 0;
        let totalCapacity = 0;
        let closedDaysCount = 0;
        
        dates.forEach(date => {
            const dateInfo = boardingData[date];
            if (!dateInfo) return;
            const roomData = dateInfo.rooms ? dateInfo.rooms[roomId] : null;
            if (roomData) {
                if (dateInfo.isClosed || dateInfo.isHoliday) {
                    closedDaysCount++;
                } else {
                    totalAvailable += roomData.availableSlots || 0;
                    totalBooked += roomData.bookedSlots || 0;
                    totalCapacity += roomData.totalSlots || 0;
                }
            }
        });
        
        return `
            <div class="boarding-room-card">
                <div class="room-header">
                    <div class="room-title">
                        <i class="fas fa-home"></i> ${roomName}
                    </div>
                    <div style="display: flex; gap: 20px; align-items: center;">
                        <div style="text-align: center;">
                            <div style="font-size: 0.8rem; color: #6b7280;">Available</div>
                            <div style="font-size: 1.5rem; font-weight: 700; color: #10b981;">${totalAvailable}</div>
                        </div>
                        <div style="text-align: center;">
                            <div style="font-size: 0.8rem; color: #6b7280;">Booked</div>
                            <div style="font-size: 1.5rem; font-weight: 700; color: #6366f1;">${totalBooked}</div>
                        </div>
                        <div style="text-align: center;">
                            <div style="font-size: 0.8rem; color: #6b7280;">Capacity</div>
                            <div style="font-size: 1.5rem; font-weight: 700; color: #667eea;">${totalCapacity}</div>
                        </div>
                        ${closedDaysCount > 0 ? `
                            <div style="text-align: center;">
                                <div style="font-size: 0.8rem; color: #6b7280;">Closed</div>
                                <div style="font-size: 1.5rem; font-weight: 700; color: #9ca3af;">${closedDaysCount}</div>
                            </div>
                        ` : ''}
                    </div>
                </div>
                <div class="date-slots-grid">
                    ${dateCards}
                </div>
            </div>
        `;
    }).join('');
    
    container.innerHTML = html;
}

async function refreshBoardingData() {
    const btn = document.getElementById('refreshBoardingBtn');
    if (!btn) return;
    btn.disabled = true;
    try {
        await loadBoardingAvailability();
        showMessage('Refreshed', 'success');
    } finally {
        btn.disabled = false;
    }
}

async function diagnoseDates() {
    const datesToCheck = ["2024-12-24", "2024-12-29"];
    
    try {
        showLoadingModal('Running diagnostics...');
        
        const token = localStorage.getItem('furcare_token');
        const response = await fetch(`${API_URL}/slots/diagnose-dates`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ dates: datesToCheck })
        });
        
        hideLoadingModal();
        
        if (!response.ok) throw new Error('Diagnostic failed');
        const result = await response.json();
        
        
        let message = '📋 Date Diagnosis:\n\n';
        for (const [date, info] of Object.entries(result.diagnosis)) {
            message += `${date} (${info.dayOfWeek}):\n`;
            if (info.holiday.exists) {
                message += `  ❌ HOLIDAY: ${info.holiday.name}\n`;
                message += `     autoClose: ${info.holiday.autoClose}\n`;
            }
            if (!info.schedule.exists) {
                message += `  ❌ NO SCHEDULE for ${info.dayOfWeek}\n`;
            } else if (!info.schedule.isOpen) {
                message += `  ❌ CLOSED in schedule\n`;
            } else {
                message += `  ✅ Schedule OPEN (${info.schedule.openTime}-${info.schedule.closeTime})\n`;
            }
            message += `  Existing slots: ${info.existingSlots}\n`;
            message += `  Can generate: ${info.canGenerate ? 'YES' : 'NO'}\n`;
            if (info.blockReason) {
                message += `  Block reason: ${info.blockReason}\n`;
            }
            message += '\n';
        }
        
        alert(message);
        
    } catch (error) {
        hideLoadingModal();
        alert('Diagnostic error: ' + error.message);
    }
}

async function diagnoseRange() {
    const startDate = document.getElementById('groomingStartDate').value;
    const endDate = document.getElementById('groomingEndDate').value;
    
    if (!startDate || !endDate) {
        alert('Select a date range first');
        return;
    }
    
    try {
        showLoadingModal('Analyzing date range...');
        
        const token = localStorage.getItem('furcare_token');
        const response = await fetch(`${API_URL}/slots/diagnose-range`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ startDate, endDate })
        });
        
        hideLoadingModal();
        
        if (!response.ok) throw new Error('Diagnostic failed');
        const result = await response.json();
        
        
        let message = `📊 Date Range Analysis (${startDate} to ${endDate})\n\n`;
        message += `Total dates: ${result.summary.totalDates}\n`;
        message += `✅ Will generate: ${result.summary.willGenerate}\n`;
        message += `❌ Will skip: ${result.summary.willSkip}\n\n`;
        
        if (result.skippedDates.length > 0) {
            message += '🚫 SKIPPED DATES:\n\n';
            result.skippedDates.forEach(d => {
                message += `${d.date} (${d.dayOfWeek}):\n`;
                message += `  Reason: ${d.skipReason}\n`;
                if (d.hasHoliday) {
                    message += `  Holiday: ${d.holidayName} (autoClose: ${d.holidayAutoClose})\n`;
                }
                message += '\n';
            });
        } else {
            message += '✅ No dates will be skipped!';
        }
        
        alert(message);
        showMessage('Analysis complete - check console for details', 'success');
        
    } catch (error) {
        hideLoadingModal();
        showMessage('Diagnostic error: ' + error.message, 'error');
    }
}

function checkAuth() {
    const token = localStorage.getItem('furcare_token');
    if (!token) {
        window.location.href = '../loginreg.html';
        return;
    }
    const user = JSON.parse(localStorage.getItem('furcare_user') || '{}');
    if (user.userType !== 'admin') {
        window.location.href = '../index.html';
    }
}

function showMessage(msg, type = 'success') {
    const div = document.createElement('div');
    div.style.cssText = `position:fixed;top:20px;right:20px;z-index:9999;padding:15px 25px;border-radius:12px;color:white;font-weight:600;box-shadow:0 10px 30px rgba(0,0,0,0.2);transform:translateX(400px);transition:all 0.3s ease;display:flex;align-items:center;gap:10px;white-space:pre-line;`;
    
    div.style.background = type === 'success' ? 'linear-gradient(135deg,#10b981,#059669)' : 
                          type === 'error' ? 'linear-gradient(135deg,#ef4444,#dc2626)' : 
                          'linear-gradient(135deg,#3b82f6,#2563eb)';
    
    const icon = type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle';
    div.innerHTML = `<i class="fas fa-${icon}"></i> ${msg}`;
    document.body.appendChild(div);
    
    setTimeout(() => div.style.transform = 'translateX(0)', 10);
    setTimeout(() => {
        div.style.transform = 'translateX(400px)';
        setTimeout(() => div.remove(), 300);
    }, 3000);
}


