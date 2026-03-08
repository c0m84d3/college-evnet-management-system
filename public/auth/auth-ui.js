// Simple Auth UI components for Firebase Authentication

// Login Modal Handler
class AuthUI {
    constructor() {
        this.loginModal = null;
        this.loginForm = null;
        this.initializeElements();
        this.attachEventListeners();
    }

    initializeElements() {
        this.loginModal = document.getElementById('loginModal');
        this.loginForm = document.getElementById('loginForm');
    }

    attachEventListeners() {
        const loginBtn = document.getElementById('loginSubmitBtn');
        const logoutBtn = document.getElementById('logoutBtn');
        
        if (loginBtn) {
            loginBtn.addEventListener('click', () => this.handleLogin());
        }
        
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.handleLogout());
        }

        // Handle form submission
        if (this.loginForm) {
            this.loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleLogin();
            });
        }
    }

    async handleLogin() {
        const email = document.getElementById('adminEmail')?.value;
        const password = document.getElementById('adminPassword')?.value;

        if (!email || !password) {
            this.showMessage('Please enter email and password', 'danger');
            return;
        }

        try {
            const result = await window.authService.login(email, password);
            
            if (result.success) {
                this.showMessage('Login successful!', 'success');
                this.hideLoginModal();
                this.updateUIForLoggedInUser();
            } else {
                this.showMessage(result.error, 'danger');
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showMessage('Login failed. Please try again.', 'danger');
        }
    }

    async handleLogout() {
        try {
            const result = await window.authService.logout();
            
            if (result.success) {
                this.showMessage('Logged out successfully!', 'success');
                this.updateUIForLoggedOutUser();
            } else {
                this.showMessage(result.error, 'danger');
            }
        } catch (error) {
            console.error('Logout error:', error);
            this.showMessage('Logout failed', 'danger');
        }
    }

    hideLoginModal() {
        if (this.loginModal) {
            const modal = bootstrap.Modal.getInstance(this.loginModal);
            if (modal) {
                modal.hide();
            }
        }
    }

    updateUIForLoggedInUser() {
        // Show admin sections
        const adminSection = document.getElementById('admin');
        const adminSettings = document.getElementById('adminSettings');
        const addEventBtns = document.querySelectorAll('#addEventBtn, #addEventBtn2');
        const loginBtn = document.getElementById('loginBtn');
        
        if (adminSection) adminSection.style.display = 'block';
        if (adminSettings) adminSettings.style.display = 'block';
        
        addEventBtns.forEach(btn => {
            if (btn) btn.disabled = false;
        });
        
        if (loginBtn) {
            loginBtn.innerHTML = '<i class="fas fa-sign-out-alt me-1"></i>Logout';
            loginBtn.onclick = () => this.handleLogout();
        }
    }

    updateUIForLoggedOutUser() {
        // Hide admin sections
        const adminSection = document.getElementById('admin');
        const adminSettings = document.getElementById('adminSettings');
        const addEventBtns = document.querySelectorAll('#addEventBtn, #addEventBtn2');
        const loginBtn = document.getElementById('loginBtn');
        
        if (adminSection) adminSection.style.display = 'none';
        if (adminSettings) adminSettings.style.display = 'none';
        
        addEventBtns.forEach(btn => {
            if (btn) btn.disabled = true;
        });
        
        if (loginBtn) {
            loginBtn.innerHTML = '<i class="fas fa-sign-in-alt me-1"></i>Admin Login';
            loginBtn.onclick = () => this.showLoginModal();
        }
    }

    showMessage(message, type = 'info') {
        // Create toast notification
        const toastContainer = document.querySelector('.toast-container');
        if (!toastContainer) return;

        const toast = document.createElement('div');
        toast.className = `toast align-items-center text-bg-${type} border-0`;
        toast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">${message}</div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast">×</button>
            </div>
        `;
        
        toastContainer.appendChild(toast);
        
        const bsToast = new bootstrap.Toast(toast, { delay: 3000 });
        bsToast.show();
        
        // Remove after hidden
        toast.addEventListener('hidden.bs.toast', () => toast.remove());
    }

    showLoginModal() {
        if (this.loginModal) {
            const modal = bootstrap.Modal.getInstance(this.loginModal);
            if (modal) {
                modal.show();
            }
        }
    }

    // Check authentication state on load
    async checkAuthState() {
        const user = await window.authService.getCurrentUser();
        if (user) {
            this.updateUIForLoggedInUser();
        } else {
            this.updateUIForLoggedOutUser();
        }
    }
}

// Initialize Auth UI when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.authUI = new AuthUI();
    window.authUI.checkAuthState();
    
    // Setup login button to show modal
    const loginBtn = document.getElementById('loginBtn');
    if (loginBtn) {
        loginBtn.addEventListener('click', () => {
            window.authUI.showLoginModal();
        });
    }
});

console.log("Auth UI loaded");
