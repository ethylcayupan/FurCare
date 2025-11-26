function loadNavigationHeader(activePage) {
    const headerHTML = `
        <style>
            /* Logout Modal Styles */
            .logout-modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                z-index: 10000;
                animation: modalFadeIn 0.3s ease;
            }

            @keyframes modalFadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }

            .modal-backdrop {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                backdrop-filter: blur(5px);
            }

            .modal-content {
                position: relative;
                background: white;
                max-width: 450px;
                margin: 10% auto;
                padding: 40px;
                border-radius: 20px;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                text-align: center;
                animation: modalSlideIn 0.3s ease;
            }

            @keyframes modalSlideIn {
                from {
                    transform: translateY(-50px);
                    opacity: 0;
                }
                to {
                    transform: translateY(0);
                    opacity: 1;
                }
            }

            .modal-icon {
                width: 80px;
                height: 80px;
                margin: 0 auto 20px;
                background: linear-gradient(135deg, #667eea, #764ba2);
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
            }

            .modal-content h2 {
                color: #2d1b4e;
                margin-bottom: 10px;
                font-size: 1.8rem;
            }

            .modal-content p {
                color: #6b7280;
                margin-bottom: 30px;
                font-size: 1rem;
            }

            .modal-actions {
                display: flex;
                gap: 15px;
                justify-content: center;
            }

            .btn-cancel, .btn-confirm {
                padding: 12px 30px;
                border: none;
                border-radius: 12px;
                font-weight: 600;
                cursor: pointer;
                font-family: 'Poppins', sans-serif;
                font-size: 1rem;
                transition: all 0.3s ease;
            }

            .btn-cancel {
                background: #e5e7eb;
                color: #374151;
            }

            .btn-cancel:hover {
                background: #d1d5db;
            }

            .btn-confirm {
                background: linear-gradient(135deg, #ef4444, #dc2626);
                color: white;
            }

            .btn-confirm:hover {
                transform: translateY(-2px);
                box-shadow: 0 5px 15px rgba(239, 68, 68, 0.4);
            }

            .loading-state {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 10px;
                color: #667eea;
            }

            .spinner {
                width: 20px;
                height: 20px;
                border: 3px solid #e5e7eb;
                border-top-color: #667eea;
                border-radius: 50%;
                animation: spin 0.8s linear infinite;
            }

            @keyframes spin {
                to { transform: rotate(360deg); }
            }

            /* Logo Styles */
            .logo img, .mobile-logo img {
                width: 32px;
                height: 32px;
                vertical-align: middle;
                margin-right: 8px;
                border-radius: 50%;
                object-fit: cover;
            }

            .logo, .mobile-logo {
                display: flex;
                align-items: center;
            }

            /* Badge Styles */
            .user-badges {
                display: flex;
                flex-direction: column;
                gap: 6px;
                margin-top: 12px;
                align-items: center;
            }

            .header-badge {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                padding: 4px 10px;
                border-radius: 12px;
                font-size: 0.7rem;
                font-weight: 600;
                white-space: nowrap;
            }

            .badge-vip {
                background: linear-gradient(135deg, #fbbf24, #f59e0b);
                color: #78350f;
                box-shadow: 0 2px 8px rgba(251, 191, 36, 0.4);
                animation: shimmer 2s infinite;
            }

            @keyframes shimmer {
                0%, 100% { box-shadow: 0 2px 8px rgba(251, 191, 36, 0.4); }
                50% { box-shadow: 0 4px 12px rgba(251, 191, 36, 0.7); }
            }

            .badge-active {
                background: linear-gradient(135deg, #10b981, #059669);
                color: white;
                box-shadow: 0 2px 8px rgba(16, 185, 129, 0.4);
            }

            .badge-new {
                background: linear-gradient(135deg, #667eea, #764ba2);
                color: white;
                box-shadow: 0 2px 8px rgba(102, 126, 234, 0.4);
            }

            /* Mobile Responsive */
            @media (max-width: 768px) {
                .modal-content {
                    margin: 20% 20px;
                    padding: 30px 20px;
                }

                .header-badge {
                    font-size: 0.65rem;
                    padding: 3px 8px;
                }
            }
        </style>

        <!-- Mobile Header -->
        <div class="mobile-header">
            <div class="hamburger" id="hamburger">
                <span></span><span></span><span></span>
            </div>
            <div class="mobile-logo">
                <img src="../images/logo.png" alt="FurCare Logo" onerror="this.style.display='none'; this.nextSibling.textContent='🐾 FurCare';">
                <span>FurCare</span>
            </div>
        </div>

        <!-- Sidebar Navigation -->
        <nav class="sidebar" id="sidebar">
            <div class="logo-section">
                <a href="user_dashboard.html" class="logo">
                    <img src="../images/logo.png" alt="FurCare Logo" onerror="this.style.display='none'; this.parentElement.innerHTML+='🐾 FurCare';">
                    <span>FurCare</span>
                </a>
            </div>

            <div class="user-section">
                <div class="user-avatar" id="userAvatar">U</div>
                <div class="user-name" id="userName">User Name</div>
                <div class="user-email" id="userEmail">user@email.com</div>
                <div class="user-badges" id="userBadges"></div>
            </div>

            <div class="nav-menu">
                <a href="user_dashboard.html" class="nav-link ${activePage === 'dashboard' ? 'active' : ''}">
                    <i class="fas fa-home"></i> Dashboard
                </a>
                <a href="services.html" class="nav-link ${activePage === 'services' ? 'active' : ''}">
                    <i class="fas fa-cut"></i> Services
                </a>
                <a href="appointment.html" class="nav-link ${activePage === 'appointment' ? 'active' : ''}">
                    <i class="fas fa-calendar-plus"></i> Appoint Now
                </a>
                <a href="my_appointments.html" class="nav-link ${activePage === 'my_appointments' ? 'active' : ''}">
                    <i class="fas fa-calendar-check"></i> My Appointments
                </a>
                <a href="pets.html" class="nav-link ${activePage === 'pets' ? 'active' : ''}">
                    <i class="fas fa-paw"></i> My Pets
                </a>
                <a href="gallery.html" class="nav-link ${activePage === 'gallery' ? 'active' : ''}">
                    <i class="fas fa-images"></i> Gallery
                </a>
                <a href="profile.html" class="nav-link ${activePage === 'profile' ? 'active' : ''}">
                    <i class="fas fa-user"></i> Profile
                </a>
            </div>

            <div class="logout-section">
                <button id="logoutBtn" class="logout-btn">
                    <i class="fas fa-sign-out-alt"></i> Logout
                </button>
            </div>
        </nav>
    `;

    document.body.insertAdjacentHTML('afterbegin', headerHTML);
    
    setupMobileToggle();
    setupLogout();
    
    setTimeout(() => {
        loadUserInfo();
    }, 100);
}

function getCustomerBadges(visits, joinDate) {
    const now = new Date();
    const joined = new Date(joinDate);
    const daysSinceJoin = Math.floor((now - joined) / (1000 * 60 * 60 * 24));
    
    let badges = [];
    
    if (visits >= 10) {
        badges.push('<span class="header-badge badge-vip">👑 VIP</span>');
    } else if (visits >= 3) {
        badges.push('<span class="header-badge badge-active">🔥 ACTIVE</span>');
    }
    
    if (daysSinceJoin <= 30) {
        badges.push('<span class="header-badge badge-new">✨ NEW</span>');
    }
    
    return badges.join('');
}

async function loadUserBadges() {
    try {
        const API_URL = 'http://localhost:3001/api';
        const token = localStorage.getItem('furcare_token');
        
        if (!token) {
            return;
        }

        const userResponse = await fetch(`${API_URL}/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const userData = await userResponse.json();
        
        if (!userData.success || !userData.user) {
            return;
        }

        const user = userData.user;
        const userId = user._id;

        if (!userId) {
            return;
        }

        const appointmentsResponse = await fetch(`${API_URL}/appointments/user/${userId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const appointmentsData = await appointmentsResponse.json();

        const totalVisits = appointmentsData.success && appointmentsData.data 
            ? appointmentsData.data.filter(apt => apt.status === 'completed').length 
            : 0;

        const badgesHTML = getCustomerBadges(totalVisits, user.createdAt);
        const badgesContainer = document.getElementById('userBadges');
        
        if (badgesContainer) {
            badgesContainer.innerHTML = badgesHTML;
        }

    } catch (error) {
    }
}

async function loadUserInfo() {
    try {
        const API_URL = 'http://localhost:3001/api';
        const token = localStorage.getItem('furcare_token');
        
        if (!token) {
            return;
        }

        const response = await fetch(`${API_URL}/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();
        
        if (data.success && data.user) {
            const user = data.user;
            
            localStorage.setItem('furcare_user', JSON.stringify(user));
            
            const userNameEl = document.getElementById('userName');
            const userEmailEl = document.getElementById('userEmail');
            const userAvatarEl = document.getElementById('userAvatar');
            
            if (userNameEl) userNameEl.textContent = `${user.firstName} ${user.lastName}`;
            if (userEmailEl) userEmailEl.textContent = user.email;
            if (userAvatarEl) userAvatarEl.textContent = user.firstName.charAt(0).toUpperCase();
            
            await loadUserBadges();
        }
    } catch (error) {
    }
}

function setupMobileToggle() {
    const hamburger = document.getElementById('hamburger');
    const sidebar = document.getElementById('sidebar');

    if (hamburger && sidebar) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            sidebar.classList.toggle('active');
        });

        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768) {
                if (!sidebar.contains(e.target) && !hamburger.contains(e.target)) {
                    sidebar.classList.remove('active');
                    hamburger.classList.remove('active');
                }
            }
        });
    }
}

function setupLogout() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    }
}

function logout() {
    const modal = document.createElement('div');
    modal.className = 'logout-modal';
    modal.innerHTML = `
        <div class="modal-backdrop"></div>
        <div class="modal-content">
            <div class="modal-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                    <polyline points="16,17 21,12 16,7"/>
                    <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
            </div>
            <h2>Sign Out</h2>
            <p>Are you sure you want to sign out of FurCare?</p>
            <div class="modal-actions">
                <button class="btn-cancel" onclick="closeLogoutModal()">Cancel</button>
                <button class="btn-confirm" onclick="confirmLogout()">Sign Out</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    modal.querySelector('.modal-backdrop').onclick = closeLogoutModal;
}

function closeLogoutModal() {
    const modal = document.querySelector('.logout-modal');
    if (modal) {
        modal.style.animation = 'modalFadeIn 0.2s ease reverse';
        setTimeout(() => modal.remove(), 200);
    }
}

function confirmLogout() {
    const modal = document.querySelector('.logout-modal');
    const actions = modal.querySelector('.modal-actions');
    
    actions.innerHTML = `
        <div class="loading-state">
            <div class="spinner"></div>
            <span>Signing out...</span>
        </div>
    `;
    
    setTimeout(() => {
        localStorage.removeItem('furcare_token');
        localStorage.removeItem('furcare_user');
        sessionStorage.removeItem('furcare_token');
        sessionStorage.removeItem('furcare_user');
        window.location.href = '../index.html';
    }, 800);
}

function checkUserAuth() {
    const token = localStorage.getItem('furcare_token');
    const user = JSON.parse(localStorage.getItem('furcare_user') || 'null');
    
    if (!token || !user) {
        window.location.href = '../loginreg.html';
        return null;
    }

    if (user.userType !== 'user') {
        window.location.href = '../admin/admin_dashboard.html';
        return null;
    }

    return user;
}