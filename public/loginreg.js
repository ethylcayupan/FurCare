const API_URL = 'http://localhost:3001/api'; 
const GOOGLE_CLIENT_ID = '162521740112-mc73cjmmngvvi61hethav89ci9casi9f.apps.googleusercontent.com';

let sessionData = { token: null, user: null };
let currentForm = 'login';
let isMobile = window.innerWidth <= 768;
let isAdminMode = false;

const captchaStates = {
  login: { verified: false, target: '', selectedImages: [] },
  register: { verified: false, target: '', selectedImages: [] }
};

const animalTypes = ['dogs', 'cats', 'birds', 'rabbits', 'fish'];
captchaStates.login.target = animalTypes[Math.floor(Math.random() * animalTypes.length)];
captchaStates.register.target = animalTypes[Math.floor(Math.random() * animalTypes.length)];

const animalImages = {
  dogs: [
    { src: 'images/animals/dog1.jpg', alt: 'Golden Retriever' },
    { src: 'images/animals/dog2.jpg', alt: 'Shih Tzu' },
    { src: 'images/animals/dog3.jpg', alt: 'Bulldog' },
    { src: 'images/animals/dog4.jpg', alt: 'Poodle' },
    { src: 'images/animals/dog5.jpg', alt: 'German Shepherd' },
    { src: 'images/animals/dog6.jpg', alt: 'Beagle' },
    { src: 'images/animals/dog7.jpg', alt: 'Chihuahua' },
    { src: 'images/animals/dog8.jpg', alt: 'Siberian Husky' },
    { src: 'images/animals/dog9.jpg', alt: 'Labrador Retriever' },
    { src: 'images/animals/dog10.jpg', alt: 'Rottweiler' },
    { src: 'images/animals/dog11.jpg', alt: 'Yorkshire Terrier' },
    { src: 'images/animals/dog12.png', alt: 'Dachshund' },
    { src: 'images/animals/dog13.jpg', alt: 'Boxer' },
    { src: 'images/animals/dog14.jpg', alt: 'Border Collie' },
    { src: 'images/animals/dog15.jpg', alt: 'Australian Shepherd' },
    { src: 'images/animals/dog16.jpg', alt: 'French Bulldog' },
    { src: 'images/animals/dog17.jpg', alt: 'Cocker Spaniel' },
    { src: 'images/animals/dog18.jpg', alt: 'Pomeranian' },
    { src: 'images/animals/dog19.jpg', alt: 'Great Dane' },
    { src: 'images/animals/dog20.jpg', alt: 'Pit Bull' }
  ],
  cats: [
    { src: 'images/animals/cat1.jpg', alt: 'Persian Cat' },
    { src: 'images/animals/cat2.jpg', alt: 'Siamese Cat' },
    { src: 'images/animals/cat3.jpg', alt: 'Maine Coon' },
    { src: 'images/animals/cat4.jpg', alt: 'British Shorthair' },
    { src: 'images/animals/cat5.jpg', alt: 'Ragdoll Cat' },
    { src: 'images/animals/cat6.jpg', alt: 'Tabby Cat' },
    { src: 'images/animals/cat7.jpg', alt: 'Black Cat' },
    { src: 'images/animals/cat8.jpg', alt: 'Orange Cat' },
    { src: 'images/animals/cat9.jpg', alt: 'Russian Blue' },
    { src: 'images/animals/cat10.jpg', alt: 'Bengal Cat' },
    { src: 'images/animals/cat11.jpg', alt: 'Scottish Fold' },
    { src: 'images/animals/cat12.jpg', alt: 'Abyssinian' },
    { src: 'images/animals/cat13.jpg', alt: 'Sphynx Cat' },
    { src: 'images/animals/cat14.jpg', alt: 'Norwegian Forest Cat' },
    { src: 'images/animals/cat15.jpg', alt: 'Birman Cat' },
    { src: 'images/animals/cat16.jpg', alt: 'Turkish Angora' },
    { src: 'images/animals/cat17.jpg', alt: 'American Shorthair' },
    { src: 'images/animals/cat18.jpg', alt: 'Calico Cat' },
    { src: 'images/animals/cat19.jpg', alt: 'Munchkin Cat' },
    { src: 'images/animals/cat20.jpg', alt: 'Himalayan Cat' }
  ],
  birds: [
    { src: 'images/animals/bird1.jpg', alt: 'Parrot' },
    { src: 'images/animals/bird2.jpg', alt: 'Canary' },
    { src: 'images/animals/bird3.jpg', alt: 'Cockatiel' },
    { src: 'images/animals/bird4.jpg', alt: 'Budgie' },
    { src: 'images/animals/bird5.jpg', alt: 'Lovebird' },
    { src: 'images/animals/bird6.jpg', alt: 'Finch' },
    { src: 'images/animals/bird7.jpg', alt: 'Macaw' },
    { src: 'images/animals/bird8.jpg', alt: 'Cockatoo' },
    { src: 'images/animals/bird9.jpg', alt: 'Conure' },
    { src: 'images/animals/bird10.jpg', alt: 'African Grey' },
    { src: 'images/animals/bird11.jpg', alt: 'Owl' },
    { src: 'images/animals/bird12.jpg', alt: 'Eagle' },
    { src: 'images/animals/bird13.jpg', alt: 'Robin' },
    { src: 'images/animals/bird14.jpg', alt: 'Cardinal' },
    { src: 'images/animals/bird15.jpg', alt: 'Blue Jay' }
  ],
  rabbits: [
    { src: 'images/animals/rabbit1.jpg', alt: 'Holland Lop' },
    { src: 'images/animals/rabbit2.jpg', alt: 'Netherland Dwarf' },
    { src: 'images/animals/rabbit3.jpg', alt: 'Angora Rabbit' },
    { src: 'images/animals/rabbit4.jpg', alt: 'Mini Rex' },
    { src: 'images/animals/rabbit5.jpg', alt: 'Lionhead Rabbit' },
    { src: 'images/animals/rabbit6.jpg', alt: 'Flemish Giant' },
    { src: 'images/animals/rabbit7.jpg', alt: 'Mini Lop' },
    { src: 'images/animals/rabbit8.jpg', alt: 'English Lop' },
    { src: 'images/animals/rabbit9.jpg', alt: 'Dutch Rabbit' },
    { src: 'images/animals/rabbit10.jpg', alt: 'Himalayan Rabbit' },
    { src: 'images/animals/rabbit11.jpg', alt: 'Polish Rabbit' },
    { src: 'images/animals/rabbit12.jpg', alt: 'Jersey Wooly' }
  ],
  fish: [
    { src: 'images/animals/fish1.jpg', alt: 'Goldfish' },
    { src: 'images/animals/fish2.jpg', alt: 'Fancy Goldfish' },
    { src: 'images/animals/fish3.jpg', alt: 'Betta Fish' },
    { src: 'images/animals/fish4.jpg', alt: 'Crown Tail Betta' },
    { src: 'images/animals/fish5.jpg', alt: 'Angelfish' },
    { src: 'images/animals/fish6.jpg', alt: 'Guppy' },
    { src: 'images/animals/fish7.jpg', alt: 'Molly Fish' },
    { src: 'images/animals/fish8.jpg', alt: 'Neon Tetra' },
    { src: 'images/animals/fish9.jpg', alt: 'Discus Fish' },
    { src: 'images/animals/fish10.jpg', alt: 'Clownfish' }
  ]
};

document.addEventListener('DOMContentLoaded', () => {
  initializeGoogleSignIn();
  
  const urlParams = new URLSearchParams(window.location.search);
  const formType = urlParams.get('form');
  
  if (formType === 'register') switchToRegister();
  else if (formType === 'login') switchToLogin();
  
  const slidingPanel = document.getElementById('slidingPanel');
  if (slidingPanel) slidingPanel.style.pointerEvents = 'none';
  
  const panelContent = document.getElementById('panelContent');
  if (panelContent) panelContent.style.pointerEvents = 'auto';
  
  const panelBtn = document.querySelector('.panel-switch-btn');
  if (panelBtn) {
    panelBtn.style.pointerEvents = 'auto';
    panelBtn.style.cursor = 'pointer';
  }
  
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key === 'A') {
      e.preventDefault();
      showPincodeModal();
    }
  });
  
  const adminIndicator = document.getElementById('adminIndicator');
  if (adminIndicator) {
    adminIndicator.style.cursor = 'pointer';
    adminIndicator.addEventListener('click', showPincodeModal);
  }
  
  const adminAccess = document.querySelector('.admin-access');
  if (adminAccess) {
    adminAccess.style.position = 'fixed';
    adminAccess.style.top = '20px';
    adminAccess.style.right = '20px';
    adminAccess.style.width = '40px';
    adminAccess.style.height = '40px';
    adminAccess.style.background = 'rgba(157, 89, 212, 0.1)';
    adminAccess.style.border = '2px solid rgba(157, 89, 212, 0.3)';
    adminAccess.style.borderRadius = '50%';
    adminAccess.style.cursor = 'pointer';
    adminAccess.style.zIndex = '9999';
    adminAccess.style.display = 'flex';
    adminAccess.style.alignItems = 'center';
    adminAccess.style.justifyContent = 'center';
    adminAccess.innerHTML = '🔐';
    adminAccess.style.fontSize = '20px';
    adminAccess.style.transition = 'all 0.3s ease';
    
    adminAccess.addEventListener('click', showPincodeModal);
    adminAccess.addEventListener('mouseenter', () => {
      adminAccess.style.background = 'rgba(157, 89, 212, 0.2)';
      adminAccess.style.transform = 'scale(1.1)';
    });
    adminAccess.addEventListener('mouseleave', () => {
      adminAccess.style.background = 'rgba(157, 89, 212, 0.1)';
      adminAccess.style.transform = 'scale(1)';
    });
  }
  
  const pincodeInput = document.getElementById('pincodeInput');
  if (pincodeInput) {
    pincodeInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') verifyPincode();
    });
    pincodeInput.addEventListener('input', (e) => {
      e.target.value = e.target.value.replace(/\D/g, '');
    });
  }
  
  const phoneInput = document.getElementById('phone');
  if (phoneInput) {
    phoneInput.addEventListener('input', function(e) {
      let value = e.target.value.replace(/\D/g, '');
      if (!value.startsWith('09')) {
        if (value.startsWith('9')) value = '0' + value;
        else if (value.length > 0) value = '09' + value.replace(/^0+/, '');
      }
      if (value.length > 11) value = value.substring(0, 11);
      e.target.value = value;
    });
  }
  
  setTimeout(() => document.getElementById('loginEmail')?.focus(), 500);
});

function initializeGoogleSignIn() {
  const googleLoginBtn = document.getElementById('googleLoginBtn');
  const googleRegisterBtn = document.getElementById('googleRegisterBtn');
  
  if (googleLoginBtn) {
    googleLoginBtn.style.display = 'flex';
    googleLoginBtn.style.opacity = '1';
    googleLoginBtn.style.visibility = 'visible';
  }
  if (googleRegisterBtn) {
    googleRegisterBtn.style.display = 'flex';
    googleRegisterBtn.style.opacity = '1';
    googleRegisterBtn.style.visibility = 'visible';
  }
  
  if (typeof google !== 'undefined') {
    google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: handleGoogleSignIn,
      auto_select: false
    });
    
    if (googleLoginBtn) {
      googleLoginBtn.style.cursor = 'pointer';
      googleLoginBtn.style.pointerEvents = 'auto';
      googleLoginBtn.disabled = false;
      googleLoginBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        google.accounts.id.prompt();
      });
    }
    
    if (googleRegisterBtn) {
      googleRegisterBtn.style.cursor = 'pointer';
      googleRegisterBtn.style.pointerEvents = 'auto';
      googleRegisterBtn.disabled = false;
      googleRegisterBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        google.accounts.id.prompt();
      });
    }
    
  } else {
    setTimeout(initializeGoogleSignIn, 1000);
  }
}

async function handleGoogleSignIn(response) {
  console.log('🔵 Google Sign-In triggered!')
  const loginBtn = document.getElementById('loginBtn');
  const registerBtn = document.getElementById('registerBtn');
  const googleLoginBtn = document.getElementById('googleLoginBtn');
  const googleRegisterBtn = document.getElementById('googleRegisterBtn');
  
  try {
    if (loginBtn) loginBtn.disabled = true;
    if (registerBtn) registerBtn.disabled = true;
    if (googleLoginBtn) {
      googleLoginBtn.disabled = true;
      googleLoginBtn.innerHTML = '<span>Signing in with Google...</span>';
    }
    if (googleRegisterBtn) {
      googleRegisterBtn.disabled = true;
      googleRegisterBtn.innerHTML = '<span>Signing up with Google...</span>';
    }
    
    const res = await fetch(`${API_URL}/auth/google`, {
        method: 'POST',  
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            credential: response.credential,
            userType: isAdminMode ? 'admin' : 'user'
        })
    });
    
    const data = await res.json();
    
    if (data.success) {
      sessionData.token = data.token;
      sessionData.user = data.user;
      
      localStorage.setItem('furcare_token', data.token);
      localStorage.setItem('furcare_user', JSON.stringify(data.user));
      
      showStyledNotification('✅ Successfully signed in with Google!', 'success');
      
      setTimeout(() => {
        if (data.user.userType === 'admin') {
          window.location.href = 'admin/admin_dashboard.html';
        } else {
          window.location.href = 'user/user_dashboard.html';
        }
      }, 1000);
      
    } else {
      showStyledNotification(data.message || '❌ Google sign-in failed', 'error');
      resetGoogleButtons();
    }
    
  } catch (error) {
    showStyledNotification('⚠️ Network error during Google sign-in', 'error');
    resetGoogleButtons();
  }
}

function resetGoogleButtons() {
  const loginBtn = document.getElementById('loginBtn');
  const registerBtn = document.getElementById('registerBtn');
  const googleLoginBtn = document.getElementById('googleLoginBtn');
  const googleRegisterBtn = document.getElementById('googleRegisterBtn');
  
  if (loginBtn) loginBtn.disabled = false;
  if (registerBtn) registerBtn.disabled = false;
  
  const googleSvg = `
    <svg width="18" height="18" viewBox="0 0 18 18">
      <path fill="#4285F4" d="M16.51 8H8.98v3h4.3c-.18 1-.74 1.48-1.6 2.04v2.01h2.6a7.8 7.8 0 0 0 2.38-5.88c0-.57-.05-.66-.15-1.18z"/>
      <path fill="#34A853" d="M8.98 17c2.16 0 3.97-.72 5.3-1.94l-2.6-2a4.8 4.8 0 0 1-7.18-2.54H1.83v2.07A8 8 0 0 0 8.98 17z"/>
      <path fill="#FBBC05" d="M4.5 10.52a4.8 4.8 0 0 1 0-3.04V5.41H1.83a8 8 0 0 0 0 7.18l2.67-2.07z"/>
      <path fill="#EA4335" d="M8.98 4.18c1.17 0 2.23.4 3.06 1.2l2.3-2.3A8 8 0 0 0 1.83 5.4L4.5 7.49a4.77 4.77 0 0 1 4.48-3.3z"/>
    </svg>
  `;
  
  if (googleLoginBtn) {
    googleLoginBtn.disabled = false;
    googleLoginBtn.innerHTML = `${googleSvg}<span>Continue with Google</span>`;
  }
  if (googleRegisterBtn) {
    googleRegisterBtn.disabled = false;
    googleRegisterBtn.innerHTML = `${googleSvg}<span>Sign up with Google</span>`;
  }
}

function showPincodeModal() {
  const modal = document.getElementById('pincodeModal');
  const input = document.getElementById('pincodeInput');
  if (modal) modal.style.display = 'flex';
  if (input) {
    input.value = '';
    setTimeout(() => input.focus(), 150);
  }
}

function hidePincodeModal() {
  const modal = document.getElementById('pincodeModal');
  if (modal) modal.style.display = 'none';
}

async function verifyPincode() {
  const input = document.getElementById('pincodeInput');
  const pin = input ? input.value : '';
  
  if (pin.length !== 4) {
    alert('Please enter a 4-digit PIN');
    return;
  }
  
  try {
    const response = await fetch(`${API_URL}/auth/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin })
    });
    
    const data = await response.json();
    
    if (data.success) {
      isAdminMode = true;
      
      const adminIndicator = document.getElementById('adminIndicator');
      if (adminIndicator) {
        adminIndicator.style.display = 'block';
        adminIndicator.classList.add('active');
      }
      
      const termsSection = document.querySelector('.terms-agreement-section');
      if (termsSection) termsSection.style.display = 'none';
      
      updateAdminMode();
      hidePincodeModal();
      
      setTimeout(() => {
        showStyledNotification('Admin Mode Activated!<br>You can now register or login as admin.', 'success');
      }, 300);
      
    } else {
      alert(data.message || 'Invalid PIN code');
      if (input) input.value = '';
    }
    
  } catch (error) {
    alert('Network error. Please try again.');
  }
}

function updateAdminMode() {
  const userTypeInput = document.getElementById('userType');
  if (userTypeInput) userTypeInput.value = 'admin';
  
  const termsSection = document.querySelector('.terms-agreement-section');
  const termsCheckbox = document.getElementById('termsCheckbox');
  
  if (termsSection) termsSection.style.display = 'none';
  if (termsCheckbox) {
    termsCheckbox.removeAttribute('required');
    termsCheckbox.checked = true; 
  }
  
  const loginTitle = document.getElementById('loginTitle');
  const registerTitle = document.getElementById('registerTitle');
  
  if (currentForm === 'login' && loginTitle) loginTitle.textContent = 'Admin Login';
  if (currentForm === 'register' && registerTitle) registerTitle.textContent = 'Admin Registration';
}

function showStyledNotification(message, type = 'success') {
  const existing = document.querySelector('.styled-notification');
  if (existing) existing.remove();
  
  const notification = document.createElement('div');
  notification.className = `styled-notification ${type}`;
  notification.innerHTML = `
    <div class="notification-content">
      <div class="notification-icon">
        ${type === 'success' ? '✓' : type === 'error' ? '✕' : type === 'warning' ? '⚠' : 'ℹ'}
      </div>
      <div class="notification-message">${message}</div>
    </div>
  `;
  
  document.body.appendChild(notification);
  setTimeout(() => notification.classList.add('show'), 10);
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => notification.remove(), 300);
  }, 4000);
}

function switchToRegister() {
  if (currentForm === 'register') return;
  currentForm = 'register';
  resetCaptcha('register');
  
  const loginSection = document.querySelector('.login');
  const registerSection = document.querySelector('.register');
  const authContainer = document.getElementById('authContainer');
  const slidingPanel = document.getElementById('slidingPanel');
  
  if (loginSection) loginSection.classList.remove('active');
  if (registerSection) registerSection.classList.add('active');
  if (authContainer) authContainer.classList.add('right-panel-active');
  if (slidingPanel) slidingPanel.style.transform = 'translateX(-100%)';
  
  const panelContent = slidingPanel?.querySelector('.panel-content');
  if (panelContent) {
    const h2 = panelContent.querySelector('h2');
    const p = panelContent.querySelector('p');
    const btn = panelContent.querySelector('.panel-switch-btn');
    
    if (h2) h2.textContent = 'Welcome Back!';
    if (p) p.textContent = 'To keep connected with us please login with your personal info';
    if (btn) {
      btn.textContent = 'Sign In';
      btn.onclick = switchToLogin;
    }
  }
  
  const termsSection = document.querySelector('.terms-agreement-section');
  if (termsSection) termsSection.style.display = isAdminMode ? 'none' : 'block';
  
  const registerTitle = document.getElementById('registerTitle');
  if (registerTitle) registerTitle.textContent = isAdminMode ? 'Admin Registration' : 'Join FurCare!';
  
  if (isAdminMode) updateAdminMode();
  setTimeout(() => document.getElementById('firstName')?.focus(), 300);
}

function switchToLogin() {
  if (currentForm === 'login') return;
  currentForm = 'login';
  resetCaptcha('login');
  
  const registerSection = document.querySelector('.register');
  const loginSection = document.querySelector('.login');
  const authContainer = document.getElementById('authContainer');
  const slidingPanel = document.getElementById('slidingPanel');
  
  if (registerSection) registerSection.classList.remove('active');
  if (loginSection) loginSection.classList.add('active');
  if (authContainer) authContainer.classList.remove('right-panel-active');
  if (slidingPanel) slidingPanel.style.transform = 'translateX(0)';
  
  const panelContent = slidingPanel?.querySelector('.panel-content');
  if (panelContent) {
    const h2 = panelContent.querySelector('h2');
    const p = panelContent.querySelector('p');
    const btn = panelContent.querySelector('.panel-switch-btn');
    
    if (h2) h2.textContent = 'Hello, Friend!';
    if (p) p.textContent = 'Enter your personal details and start your journey with your pets';
    if (btn) {
      btn.textContent = 'Sign Up';
      btn.onclick = switchToRegister;
    }
  }
  
  const loginTitle = document.getElementById('loginTitle');
  if (loginTitle) loginTitle.textContent = isAdminMode ? 'Admin Login' : 'Welcome Back!';
  
  if (isAdminMode) updateAdminMode();
  setTimeout(() => document.getElementById('loginEmail')?.focus(), 300);
}

const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!captchaStates.login.verified) {
      showError('loginError', '⚠️ Please complete the captcha verification first!');
      const captchaContainer = document.getElementById('loginCaptcha');
      if (captchaContainer) {
        captchaContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
        captchaContainer.style.animation = 'shake 0.5s';
        setTimeout(() => captchaContainer.style.animation = '', 500);
      }
      return;
    }
    
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    if (!email || !password) {
      showError('loginError', 'Email and password are required');
      return;
    }
    
    const loginBtn = document.getElementById('loginBtn');
    const loginBtnText = document.getElementById('loginBtnText');
    const originalText = loginBtnText.textContent;
    
    loginBtn.disabled = true;
    loginBtnText.textContent = 'Logging in...';
    
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      const data = await response.json();
      
      if (data.success) {
        sessionData.token = data.token;
        sessionData.user = data.user;
        
        localStorage.setItem('furcare_token', data.token);
        localStorage.setItem('furcare_user', JSON.stringify(data.user));
        
        showSuccess('loginSuccess', data.message || 'Login successful!');
        
        setTimeout(() => {
          if (data.user.userType === 'admin') {
            window.location.href = 'admin/admin_dashboard.html';
          } else {
            window.location.href = 'user/user_dashboard.html';
          }
        }, 1000);
        
      } else {
        showError('loginError', data.message || 'Login failed. Please try again.');
        loginBtn.disabled = false;
        loginBtnText.textContent = originalText;
        resetCaptcha('login');
      }
      
    } catch (error) {
      let errorMessage = error.message || 'Network error. Please check your connection.';
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        errorMessage = '⚠️ Cannot connect to server. Please make sure the server is running.';
      }
      showError('loginError', errorMessage);
      loginBtn.disabled = false;
      loginBtnText.textContent = originalText;
      resetCaptcha('login');
    }
  });
}

const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!captchaStates.register.verified) {
      showError('registerError', '⚠️ Please complete the captcha verification first!');
      const captchaContainer = document.getElementById('registerCaptcha');
      if (captchaContainer) {
        captchaContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
        captchaContainer.style.animation = 'shake 0.5s';
        setTimeout(() => captchaContainer.style.animation = '', 500);
      }
      return;
    }
    
    const firstName = document.getElementById('firstName').value.trim();
    const lastName = document.getElementById('lastName').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const userType = isAdminMode ? 'admin' : 'user';
    
    let agreedToTerms = true;
    if (!isAdminMode) {
      const termsCheckbox = document.getElementById('termsCheckbox');
      if (termsCheckbox) {
        agreedToTerms = termsCheckbox.checked;
        if (!agreedToTerms) {
          showError('registerError', 'You must agree to the Terms and Conditions');
          termsCheckbox.focus();
          return;
        }
      }
    }
    
    if (!firstName || !lastName || !email || !phone || !password) {
      showError('registerError', 'All fields are required');
      return;
    }
    
    if (password !== confirmPassword) {
      showError('registerError', 'Passwords do not match');
      document.getElementById('confirmPassword')?.focus();
      return;
    }
    
    if (password.length < 6) {
      showError('registerError', 'Password must be at least 6 characters long');
      document.getElementById('registerPassword')?.focus();
      return;
    }
    
    const phoneRegex = /^09[0-9]{9}$/;
    if (!phoneRegex.test(phone)) {
      showError('registerError', 'Invalid phone number. Format: 09XX XXX XXXX');
      document.getElementById('phone')?.focus();
      return;
    }
    
    const registerBtn = document.getElementById('registerBtn');
    const registerBtnText = document.getElementById('registerBtnText');
    const originalText = registerBtnText.textContent;
    
    registerBtn.disabled = true;
    registerBtnText.textContent = 'Creating Account...';
    
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          firstName, lastName, email, phone, password, userType, agreedToTerms
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        showSuccess('registerSuccess', data.message || '✅ Account created successfully! Please login to continue.');
        
        document.getElementById('registerForm').reset();
        resetCaptcha('register');
        
        setTimeout(() => {
          switchToLogin();
          const loginEmailInput = document.getElementById('loginEmail');
          if (loginEmailInput) {
            loginEmailInput.value = email;
          }
          showSuccess('loginSuccess', '🎉 Registration complete! Please login with your credentials.');
        }, 2000);
        
      } else {
        showError('registerError', data.message || 'Registration failed. Please try again.');
        registerBtn.disabled = false;
        registerBtnText.textContent = originalText;
        resetCaptcha('register');
      }
      
    } catch (error) {
      let errorMessage = error.message || 'Network error. Please check your connection.';
      
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        errorMessage = '⚠️ Cannot connect to server. Please make sure the server is running.';
      }
      
      showError('registerError', errorMessage);
      registerBtn.disabled = false;
      registerBtnText.textContent = originalText;
      resetCaptcha('register');
    }
  });
}

function generateImageGrid(formType) {
  const state = captchaStates[formType];
  const grid = document.getElementById(formType + 'ImageGrid');
  const targetAnimal = state.target;
  
  if (!grid) return;
  
  grid.innerHTML = '';
  state.selectedImages = [];
  
  const images = [];
  const targetCount = Math.floor(Math.random() * 2) + 3;
  
  const targetImages = animalImages[targetAnimal];
  for (let i = 0; i < targetCount && i < targetImages.length; i++) {
    const randomImage = targetImages[Math.floor(Math.random() * targetImages.length)];
    images.push({ src: randomImage.src, alt: randomImage.alt, isTarget: true, id: i });
  }
  
  const otherTypes = Object.keys(animalImages).filter(type => type !== targetAnimal);
  for (let i = targetCount; i < 9; i++) {
    const randomType = otherTypes[Math.floor(Math.random() * otherTypes.length)];
    const randomImages = animalImages[randomType];
    const randomImage = randomImages[Math.floor(Math.random() * randomImages.length)];
    images.push({ src: randomImage.src, alt: randomImage.alt, isTarget: false, id: i });
  }
  
  for (let i = images.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [images[i], images[j]] = [images[j], images[i]];
  }
  
  images.forEach((image, index) => {
    const imageItem = document.createElement('div');
    imageItem.className = 'image-item';
    imageItem.dataset.isTarget = image.isTarget;
    imageItem.dataset.index = index;
    imageItem.onclick = () => toggleImageSelection(formType, index);
    
    const img = document.createElement('img');
    img.src = image.src;
    img.alt = image.alt;
    img.style.width = '100%';
    img.style.height = '100%';
    img.style.objectFit = 'cover';
    
    imageItem.appendChild(img);
    grid.appendChild(imageItem);
  });
  
  updateVerifyButton(formType);
}

function toggleImageSelection(formType, index) {
  const state = captchaStates[formType];
  const imageItem = document.querySelector(`#${formType}ImageGrid .image-item[data-index="${index}"]`);
  
  if (!imageItem) return;
  
  if (state.selectedImages.includes(index)) {
    state.selectedImages = state.selectedImages.filter(i => i !== index);
    imageItem.classList.remove('selected');
  } else {
    state.selectedImages.push(index);
    imageItem.classList.add('selected');
  }
  
  updateVerifyButton(formType);
}

function updateVerifyButton(formType) {
  const state = captchaStates[formType];
  const verifyBtn = document.getElementById(formType + 'VerifyBtn');
  if (verifyBtn) {
    verifyBtn.disabled = state.selectedImages.length === 0;
  }
}

function handleRobotCheck(formType) {
  const checkbox = document.getElementById(formType + 'RobotCheckbox');
  const challenge = document.getElementById(formType + 'ImageChallenge');
  const title = document.getElementById(formType + 'ChallengeTitle');
  
  if (!checkbox || !challenge || !title) return;
  
  if (!checkbox.classList.contains('checked')) {
    checkbox.classList.add('checked');
    challenge.classList.add('active');
    title.textContent = `Select all images with ${captchaStates[formType].target}`;
    generateImageGrid(formType);
    captchaStates[formType].verified = false;
  }
}

function verifyChallenge(formType) {
  const state = captchaStates[formType];
  const grid = document.getElementById(formType + 'ImageGrid');
  
  if (!grid) return;
  
  const images = grid.querySelectorAll('.image-item');
  let correctSelections = 0;
  let totalTargets = 0;
  let hasWrongSelection = false;
  
  images.forEach((item, index) => {
    const isTarget = item.dataset.isTarget === 'true';
    const isSelected = state.selectedImages.includes(index);
    
    if (isTarget) {
      totalTargets++;
      if (isSelected) correctSelections++;
    } else if (isSelected) {
      hasWrongSelection = true;
    }
  });
  
  if (correctSelections === totalTargets && !hasWrongSelection && totalTargets > 0) {
    state.verified = true;
    const challenge = document.getElementById(formType + 'ImageChallenge');
    const checkbox = document.getElementById(formType + 'RobotCheckbox');
    
    if (challenge) challenge.classList.remove('active');
    if (checkbox) {
      checkbox.style.background = '#22c55e';
      checkbox.style.borderColor = '#22c55e';
    }
    
    showSuccess(formType + 'Success', '✅ Captcha verification successful!');
  } else {
    showError(formType + 'Error', '❌ Verification failed. Please try again.');
    refreshChallenge(formType);
  }
}

function refreshChallenge(formType) {
  const state = captchaStates[formType];
  state.target = animalTypes[Math.floor(Math.random() * animalTypes.length)];
  
  const title = document.getElementById(formType + 'ChallengeTitle');
  if (title) {
    title.textContent = `Select all images with ${state.target}`;
  }
  
  generateImageGrid(formType);
}

function resetCaptcha(formType) {
  const state = captchaStates[formType];
  const checkbox = document.getElementById(formType + 'RobotCheckbox');
  const challenge = document.getElementById(formType + 'ImageChallenge');
  
  state.verified = false;
  state.selectedImages = [];
  
  if (checkbox) {
    checkbox.classList.remove('checked');
    checkbox.style.background = 'white';
    checkbox.style.borderColor = '#9d59d4';
  }
  
  if (challenge) {
    challenge.classList.remove('active');
  }
}

function showError(elementId, message) {
  const errorElement = document.getElementById(elementId);
  if (errorElement) {
    errorElement.textContent = message;
    errorElement.style.display = 'block';
    setTimeout(() => {
      errorElement.style.display = 'none';
    }, 5000);
  }
}

function showSuccess(elementId, message) {
  const successElement = document.getElementById(elementId);
  if (successElement) {
    successElement.textContent = message;
    successElement.style.display = 'block';
    setTimeout(() => {
      successElement.style.display = 'none';
    }, 3000);
  }
}

function togglePassword(inputId, button) {
  const input = document.getElementById(inputId);
  if (input) {
    const type = input.type === 'password' ? 'text' : 'password';
    input.type = type;
    button.textContent = type === 'password' ? '👁️' : '🙈';
  }
}

function showTermsModal() {
  if (event) event.preventDefault();
  const modal = document.getElementById('termsModal');
  if (modal) modal.style.display = 'flex';
}

function hideTermsModal() {
  const modal = document.getElementById('termsModal');
  if (modal) modal.style.display = 'none';
}

function showPrivacyModal() {
  if (event) event.preventDefault();
  const modal = document.getElementById('privacyModal');
  if (modal) modal.style.display = 'flex';
}

function hidePrivacyModal() {
  const modal = document.getElementById('privacyModal');
  if (modal) modal.style.display = 'none';
}

function acceptTerms() {
  const checkbox = document.getElementById('termsCheckbox');
  if (checkbox) checkbox.checked = true;
  hideTermsModal();
}

window.onclick = function(event) {
  const termsModal = document.getElementById('termsModal');
  const privacyModal = document.getElementById('privacyModal');
  const pincodeModal = document.getElementById('pincodeModal');
  
  if (event.target === termsModal) hideTermsModal();
  if (event.target === privacyModal) hidePrivacyModal();
  if (event.target === pincodeModal) hidePincodeModal();
};

window.addEventListener('resize', function() {
  const wasMobile = isMobile;
  isMobile = window.innerWidth <= 768;
  
  if (wasMobile !== isMobile) {
    currentForm = 'login';
  }
});




window.API_URL = API_URL;

