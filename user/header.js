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
                display: flex;
                align-items: center;
                justify-content: center;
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
                width: 90%;
                margin: auto;
                padding: 40px;
                border-radius: 20px;
                box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                text-align: center;
                animation: modalSlideIn 0.3s ease;
                z-index: 10001;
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
                flex-wrap: wrap;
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

            /* Mobile Header */
            .mobile-header {
                display: none;
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                height: 60px;
                background: linear-gradient(135deg, #667eea, #764ba2);
                box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
                z-index: 999;
                align-items: center;
                justify-content: space-between;
                padding: 0 20px;
            }

            .hamburger {
                width: 30px;
                height: 24px;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                cursor: pointer;
                z-index: 1001;
            }

            .hamburger span {
                width: 100%;
                height: 3px;
                background: white;
                border-radius: 3px;
                transition: all 0.3s ease;
            }

            .hamburger.active span:nth-child(1) {
                transform: rotate(45deg) translate(8px, 8px);
            }

            .hamburger.active span:nth-child(2) {
                opacity: 0;
            }

            .hamburger.active span:nth-child(3) {
                transform: rotate(-45deg) translate(7px, -7px);
            }

            .mobile-logo {
                display: flex;
                align-items: center;
                color: white;
                font-size: 1.2rem;
                font-weight: 700;
            }

            .mobile-logo img {
                width: 32px;
                height: 32px;
                margin-right: 8px;
                border-radius: 50%;
            }

            /* Sidebar Navigation */
            .sidebar {
                position: fixed;
                left: 0;
                top: 0;
                width: 280px;
                height: 100vh;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                box-shadow: 2px 0 10px rgba(0, 0, 0, 0.1);
                z-index: 1000;
                display: flex;
                flex-direction: column;
                transition: transform 0.3s ease;
                overflow-y: auto;
            }

            .logo-section {
                padding: 30px 25px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.2);
            }

            .logo {
                display: flex;
                align-items: center;
                color: white;
                text-decoration: none;
                font-size: 1.5rem;
                font-weight: 800;
            }

            .logo img {
                width: 40px;
                height: 40px;
                margin-right: 12px;
                border-radius: 50%;
                object-fit: cover;
            }

            .user-section {
                padding: 25px;
                text-align: center;
                border-bottom: 1px solid rgba(255, 255, 255, 0.2);
            }

            .user-avatar {
                width: 80px;
                height: 80px;
                border-radius: 50%;
                background: rgba(255, 255, 255, 0.2);
                display: flex;
                align-items: center;
                justify-content: center;
                margin: 0 auto 15px;
                font-size: 2rem;
                font-weight: 700;
                color: white;
                border: 3px solid rgba(255, 255, 255, 0.3);
            }

            .user-name {
                color: white;
                font-weight: 700;
                font-size: 1.1rem;
                margin-bottom: 5px;
            }

            .user-email {
                color: rgba(255, 255, 255, 0.8);
                font-size: 0.85rem;
                word-break: break-all;
            }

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

            .nav-menu {
                flex: 1;
                padding: 20px 15px;
                overflow-y: auto;
            }

            .nav-link {
                display: flex;
                align-items: center;
                padding: 12px 15px;
                color: rgba(255, 255, 255, 0.9);
                text-decoration: none;
                border-radius: 10px;
                margin-bottom: 8px;
                transition: all 0.3s ease;
                font-weight: 500;
            }

            .nav-link i {
                width: 25px;
                margin-right: 12px;
                font-size: 1.1rem;
            }

            .nav-link:hover {
                background: rgba(255, 255, 255, 0.15);
                transform: translateX(5px);
            }

            .nav-link.active {
                background: rgba(255, 255, 255, 0.25);
                font-weight: 600;
                box-shadow: 0 4px 10px rgba(0, 0, 0, 0.1);
            }

            .logout-section {
                padding: 20px 25px;
                border-top: 1px solid rgba(255, 255, 255, 0.2);
            }

            .logout-btn {
                width: 100%;
                padding: 12px;
                background: rgba(239, 68, 68, 0.8);
                color: white;
                border: none;
                border-radius: 10px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.3s ease;
                font-family: 'Poppins', sans-serif;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
            }

            .logout-btn:hover {
                background: rgba(239, 68, 68, 1);
                transform: translateY(-2px);
                box-shadow: 0 5px 15px rgba(239, 68, 68, 0.3);
            }

            /* Tablet Styles */
            @media (max-width: 1024px) {
                .sidebar {
                    width: 260px;
                }

                .logo-section {
                    padding: 25px 20px;
                }

                .user-section {
                    padding: 20px;
                }

                .user-avatar {
                    width: 70px;
                    height: 70px;
                    font-size: 1.8rem;
                }
            }

            /* Mobile Styles */
            @media (max-width: 768px) {
                .mobile-header {
                    display: flex;
                }

                .sidebar {
                    transform: translateX(-100%);
                    box-shadow: 2px 0 20px rgba(0, 0, 0, 0.3);
                }

                .sidebar.active {
                    transform: translateX(0);
                }

                .logo-section {
                    padding: 20px;
                }

                .logo {
                    font-size: 1.3rem;
                }

                .logo img {
                    width: 35px;
                    height: 35px;
                }

                .user-section {
                    padding: 20px 15px;
                }

                .user-avatar {
                    width: 60px;
                    height: 60px;
                    font-size: 1.5rem;
                }

                .user-name {
                    font-size: 1rem;
                }

                .user-email {
                    font-size: 0.8rem;
                }

                .header-badge {
                    font-size: 0.65rem;
                    padding: 3px 8px;
                }

                .nav-menu {
                    padding: 15px 10px;
                }

                .nav-link {
                    padding: 10px 12px;
                    font-size: 0.95rem;
                }

                .nav-link i {
                    width: 22px;
                    font-size: 1rem;
                }

                .logout-section {
                    padding: 15px 20px;
                }

                .logout-btn {
                    padding: 10px;
                    font-size: 0.95rem;
                }

                .modal-content {
                    margin: 15% 15px;
                    padding: 30px 20px;
                    max-width: calc(100% - 30px);
                }

                .modal-content h2 {
                    font-size: 1.5rem;
                }

                .modal-actions {
                    flex-direction: column;
                    width: 100%;
                }

                .btn-cancel, .btn-confirm {
                    width: 100%;
                }
            }

            /* Extra Small Mobile */
            @media (max-width: 480px) {
                .mobile-header {
                    height: 55px;
                    padding: 0 15px;
                }

                .mobile-logo {
                    font-size: 1.1rem;
                }

                .mobile-logo img {
                    width: 28px;
                    height: 28px;
                }

                .hamburger {
                    width: 28px;
                    height: 22px;
                }

                .sidebar {
                    width: 260px;
                }

                .logo-section {
                    padding: 18px 15px;
                }

                .logo {
                    font-size: 1.2rem;
                }

                .logo img {
                    width: 32px;
                    height: 32px;
                    margin-right: 10px;
                }

                .user-section {
                    padding: 18px 12px;
                }

                .user-avatar {
                    width: 55px;
                    height: 55px;
                    font-size: 1.3rem;
                }

                .user-name {
                    font-size: 0.95rem;
                }

                .user-email {
                    font-size: 0.75rem;
                }

                .header-badge {
                    font-size: 0.6rem;
                    padding: 2px 7px;
                }

                .nav-menu {
                    padding: 12px 8px;
                }

                .nav-link {
                    padding: 9px 10px;
                    font-size: 0.9rem;
                }

                .nav-link i {
                    width: 20px;
                    font-size: 0.95rem;
                    margin-right: 10px;
                }

                .logout-section {
                    padding: 12px 15px;
                }

                .logout-btn {
                    padding: 9px;
                    font-size: 0.9rem;
                }

                .modal-icon {
                    width: 60px;
                    height: 60px;
                }

                .modal-content h2 {
                    font-size: 1.3rem;
                }

                .modal-content p {
                    font-size: 0.9rem;
                }

                .btn-cancel, .btn-confirm {
                    padding: 10px 20px;
                    font-size: 0.9rem;
                }
            }

            /* Landscape Mobile */
            @media (max-width: 768px) and (orientation: landscape) {
                .mobile-header {
                    height: 50px;
                }

                .sidebar {
                    width: 240px;
                }

                .user-section {
                    padding: 15px 12px;
                }

                .user-avatar {
                    width: 50px;
                    height: 50px;
                    font-size: 1.2rem;
                }

                .nav-menu {
                    padding: 10px 8px;
                }

                .nav-link {
                    padding: 8px 10px;
                    font-size: 0.85rem;
                    margin-bottom: 5px;
                }
            }

            /* Scrollbar for sidebar */
            .sidebar::-webkit-scrollbar {
                width: 6px;
            }

            .sidebar::-webkit-scrollbar-track {
                background: rgba(255, 255, 255, 0.1);
            }

            .sidebar::-webkit-scrollbar-thumb {
                background: rgba(255, 255, 255, 0.3);
                border-radius: 3px;
            }

            .sidebar::-webkit-scrollbar-thumb:hover {
                background: rgba(255, 255, 255, 0.5);
            }

            .nav-menu::-webkit-scrollbar {
                width: 5px;
            }

            .nav-menu::-webkit-scrollbar-track {
                background: rgba(255, 255, 255, 0.05);
            }

            .nav-menu::-webkit-scrollbar-thumb {
                background: rgba(255, 255, 255, 0.2);
                border-radius: 3px;
            }
        </style>

        <!-- Mobile Header -->
        <div class="mobile-header">
            <div class="hamburger" id="hamburger">
                <span></span><span></span><span></span>
            </div>
            <div class="mobile-logo">
                <img src="../images/logo.png" alt="FurCare Logo" onerror="this.style.display='none';">
                <span>FurCare</span>
            </div>
        </div>

        <!-- Sidebar Navigation -->
        <nav class="sidebar" id="sidebar">
            <div class="logo-section">
                <a href="user_dashboard.html" class="logo">
                    <img src="../images/logo.png" alt="FurCare Logo" onerror="this.style.display='none';">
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
        console.error('Error loading badges:', error);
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
        console.error('Error loading user info:', error);
    }
}

function setupMobileToggle() {
    const hamburger = document.getElementById('hamburger');
    const sidebar = document.getElementById('sidebar');

    if (hamburger && sidebar) {
        hamburger.addEventListener('click', (e) => {
            e.stopPropagation();
            hamburger.classList.toggle('active');
            sidebar.classList.toggle('active');
        });

        // Close sidebar when clicking outside
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768) {
                if (!sidebar.contains(e.target) && !hamburger.contains(e.target) && sidebar.classList.contains('active')) {
                    sidebar.classList.remove('active');
                    hamburger.classList.remove('active');
                }
            }
        });

        // Close sidebar when clicking on a nav link (mobile only)
        const navLinks = sidebar.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                if (window.innerWidth <= 768) {
                    sidebar.classList.remove('active');
                    hamburger.classList.remove('active');
                }
            });
        });

        // Handle window resize
        window.addEventListener('resize', () => {
            if (window.innerWidth > 768) {
                sidebar.classList.remove('active');
                hamburger.classList.remove('active');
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
    
    // Close on backdrop click
    const backdrop = modal.querySelector('.modal-backdrop');
    if (backdrop) {
        backdrop.onclick = closeLogoutModal;
    }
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
    if (!modal) return;
    
    const actions = modal.querySelector('.modal-actions');
    if (actions) {
        actions.innerHTML = `
            <div class="loading-state">
                <div class="spinner"></div>
                <span>Signing out...</span>
            </div>
        `;
    }
    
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