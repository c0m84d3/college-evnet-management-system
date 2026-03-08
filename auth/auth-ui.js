// Authentication UI Components
class AuthUI {
    constructor(authService) {
        this.authService = authService;
        this.setupAuthUI();
    }

    setupAuthUI() {
        this.createAuthModal();
        this.createAuthButtons();
        this.setupAuthStateListener();
    }

    createAuthModal() {
        // Create modal HTML if not exists
        if (!document.getElementById('authModal')) {
            const modalHTML = `
                <div class="modal fade" id="authModal" tabindex="-1" aria-labelledby="authModalLabel" aria-hidden="true">
                    <div class="modal-dialog modal-dialog-centered">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="authModalLabel">Login / Sign Up</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <div class="modal-body">
                                <!-- Login Form -->
                                <div id="loginForm">
                                    <h6 class="mb-3">Login to Your Account</h6>
                                    <form id="loginFormElement">
                                        <div class="mb-3">
                                            <label for="loginEmail" class="form-label">Email address</label>
                                            <input type="email" class="form-control" id="loginEmail" required>
                                        </div>
                                        <div class="mb-3">
                                            <label for="loginPassword" class="form-label">Password</label>
                                            <input type="password" class="form-control" id="loginPassword" required>
                                        </div>
                                        <button type="submit" class="btn btn-primary w-100">Login</button>
                                    </form>
                                    <div class="text-center mt-3">
                                        <button class="btn btn-outline-danger w-100" id="googleSignInBtn">
                                            <i class="fab fa-google"></i> Sign in with Google
                                        </button>
                                    </div>
                                    <div class="text-center mt-3">
                                        <a href="#" id="showSignUpLink">Don't have an account? Sign up</a>
                                        <br>
                                        <a href="#" id="forgotPasswordLink">Forgot Password?</a>
                                    </div>
                                </div>

                                <!-- Sign Up Form -->
                                <div id="signUpForm" style="display: none;">
                                    <h6 class="mb-3">Create New Account</h6>
                                    <form id="signUpFormElement">
                                        <div class="mb-3">
                                            <label for="signUpName" class="form-label">Full Name</label>
                                            <input type="text" class="form-control" id="signUpName" required>
                                        </div>
                                        <div class="mb-3">
                                            <label for="signUpEmail" class="form-label">Email address</label>
                                            <input type="email" class="form-control" id="signUpEmail" required>
                                        </div>
                                        <div class="mb-3">
                                            <label for="signUpPassword" class="form-label">Password</label>
                                            <input type="password" class="form-control" id="signUpPassword" required minlength="6">
                                        </div>
                                        <div class="mb-3">
                                            <label for="signUpConfirmPassword" class="form-label">Confirm Password</label>
                                            <input type="password" class="form-control" id="signUpConfirmPassword" required>
                                        </div>
                                        <div class="mb-3">
                                            <label for="signUpRole" class="form-label">Role</label>
                                            <select class="form-select" id="signUpRole">
                                                <option value="student">Student</option>
                                                <option value="faculty">Faculty</option>
                                            </select>
                                        </div>
                                        <button type="submit" class="btn btn-success w-100">Sign Up</button>
                                    </form>
                                    <div class="text-center mt-3">
                                        <a href="#" id="showLoginLink">Already have an account? Login</a>
                                    </div>
                                </div>

                                <!-- Forgot Password Form -->
                                <div id="forgotPasswordForm" style="display: none;">
                                    <h6 class="mb-3">Reset Password</h6>
                                    <form id="forgotPasswordFormElement">
                                        <div class="mb-3">
                                            <label for="resetEmail" class="form-label">Email address</label>
                                            <input type="email" class="form-control" id="resetEmail" required>
                                            <div class="form-text">We'll send you a password reset link.</div>
                                        </div>
                                        <button type="submit" class="btn btn-warning w-100">Send Reset Link</button>
                                    </form>
                                    <div class="text-center mt-3">
                                        <a href="#" id="backToLoginLink">Back to Login</a>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            document.body.insertAdjacentHTML('beforeend', modalHTML);
            this.setupFormHandlers();
        }
    }

    createAuthButtons() {
        // Create auth buttons in navbar if not exists
        const navbar = document.querySelector('.navbar-nav.ms-auto');
        if (navbar && !navbar.querySelector('.auth-buttons')) {
            const authButtonsHTML = `
                <div class="auth-buttons">
                    <li class="nav-item">
                        <button class="btn btn-outline-primary me-2" id="loginBtn">Login</button>
                    </li>
                    <li class="nav-item">
                        <button class="btn btn-primary" id="signUpBtn">Sign Up</button>
                    </li>
                </div>
            `;
            navbar.insertAdjacentHTML('beforeend', authButtonsHTML);
            
            // Add event listeners
            document.getElementById('loginBtn').addEventListener('click', () => this.showAuthModal('login'));
            document.getElementById('signUpBtn').addEventListener('click', () => this.showAuthModal('signup'));
        }
    }

    setupFormHandlers() {
        // Login form
        document.getElementById('loginFormElement').addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;
            
            const result = await this.authService.signIn(email, password);
            if (result.success) {
                this.hideAuthModal();
                this.showSuccessMessage('Login successful!');
            } else {
                this.showErrorMessage(result.error);
            }
        });

        // Sign up form
        document.getElementById('signUpFormElement').addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('signUpName').value;
            const email = document.getElementById('signUpEmail').value;
            const password = document.getElementById('signUpPassword').value;
            const confirmPassword = document.getElementById('signUpConfirmPassword').value;
            const role = document.getElementById('signUpRole').value;
            
            if (password !== confirmPassword) {
                this.showErrorMessage('Passwords do not match!');
                return;
            }
            
            const result = await this.authService.signUp(email, password, name, role);
            if (result.success) {
                this.hideAuthModal();
                this.showSuccessMessage('Account created successfully!');
            } else {
                this.showErrorMessage(result.error);
            }
        });

        // Forgot password form
        document.getElementById('forgotPasswordFormElement').addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('resetEmail').value;
            
            const result = await this.authService.resetPassword(email);
            if (result.success) {
                this.showSuccessMessage('Password reset link sent to your email!');
                this.showAuthForm('login');
            } else {
                this.showErrorMessage(result.error);
            }
        });

        // Google sign in
        document.getElementById('googleSignInBtn').addEventListener('click', async () => {
            const result = await this.authService.signInWithGoogle();
            if (result.success) {
                this.hideAuthModal();
                this.showSuccessMessage('Login successful!');
            } else {
                this.showErrorMessage(result.error);
            }
        });

        // Form switching links
        document.getElementById('showSignUpLink').addEventListener('click', (e) => {
            e.preventDefault();
            this.showAuthForm('signup');
        });

        document.getElementById('showLoginLink').addEventListener('click', (e) => {
            e.preventDefault();
            this.showAuthForm('login');
        });

        document.getElementById('forgotPasswordLink').addEventListener('click', (e) => {
            e.preventDefault();
            this.showAuthForm('forgot');
        });

        document.getElementById('backToLoginLink').addEventListener('click', (e) => {
            e.preventDefault();
            this.showAuthForm('login');
        });
    }

    setupAuthStateListener() {
        // Override the auth service callback
        this.authService.onAuthStateChanged = (user) => {
            this.updateUIForAuthState(user);
        };
    }

    updateUIForAuthState(user) {
        const authButtons = document.querySelector('.auth-buttons');
        if (!authButtons) return;

        if (user) {
            // User is logged in
            const profile = this.authService.getUserProfile();
            authButtons.innerHTML = `
                <li class="nav-item dropdown">
                    <a class="nav-link dropdown-toggle" href="#" id="navbarDropdown" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                        <img src="${profile.photoURL || 'https://picsum.photos/seed/user/32/32.jpg'}" alt="Profile" class="rounded-circle me-2" width="32" height="32">
                        ${profile.displayName}
                    </a>
                    <ul class="dropdown-menu" aria-labelledby="navbarDropdown">
                        <li><a class="dropdown-item" href="#" onclick="authUI.showProfile()">
                            <i class="fas fa-user"></i> Profile
                        </a></li>
                        <li><a class="dropdown-item" href="#" onclick="authUI.showMyEvents()">
                            <i class="fas fa-calendar"></i> My Events
                        </a></li>
                        ${this.authService.isAdmin() ? '<li><hr class="dropdown-divider"></li><li><a class="dropdown-item" href="#" onclick="authUI.showAdminPanel()"><i class="fas fa-cog"></i> Admin Panel</a></li>' : ''}
                        <li><hr class="dropdown-divider"></li>
                        <li><a class="dropdown-item" href="#" onclick="authUI.signOut()">
                            <i class="fas fa-sign-out-alt"></i> Logout
                        </a></li>
                    </ul>
                </li>
            `;
        } else {
            // User is not logged in
            authButtons.innerHTML = `
                <li class="nav-item">
                    <button class="btn btn-outline-primary me-2" onclick="authUI.showAuthModal('login')">Login</button>
                </li>
                <li class="nav-item">
                    <button class="btn btn-primary" onclick="authUI.showAuthModal('signup')">Sign Up</button>
                </li>
            `;
        }
    }

    showAuthModal(form = 'login') {
        this.showAuthForm(form);
        const modal = new bootstrap.Modal(document.getElementById('authModal'));
        modal.show();
    }

    hideAuthModal() {
        const modal = bootstrap.Modal.getInstance(document.getElementById('authModal'));
        if (modal) modal.hide();
    }

    showAuthForm(form) {
        document.getElementById('loginForm').style.display = form === 'login' ? 'block' : 'none';
        document.getElementById('signUpForm').style.display = form === 'signup' ? 'block' : 'none';
        document.getElementById('forgotPasswordForm').style.display = form === 'forgot' ? 'block' : 'none';
    }

    showSuccessMessage(message) {
        // Create toast notification
        this.showToast(message, 'success');
    }

    showErrorMessage(message) {
        // Create toast notification
        this.showToast(message, 'danger');
    }

    showToast(message, type = 'info') {
        const toastHTML = `
            <div class="toast align-items-center text-white bg-${type} border-0" role="alert" aria-live="assertive" aria-atomic="true">
                <div class="d-flex">
                    <div class="toast-body">
                        ${message}
                    </div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
                </div>
            </div>
        `;
        
        let toastContainer = document.getElementById('toastContainer');
        if (!toastContainer) {
            toastContainer = document.createElement('div');
            toastContainer.id = 'toastContainer';
            toastContainer.className = 'toast-container position-fixed bottom-0 end-0 p-3';
            document.body.appendChild(toastContainer);
        }
        
        toastContainer.insertAdjacentHTML('beforeend', toastHTML);
        const toastElement = toastContainer.lastElementChild;
        const toast = new bootstrap.Toast(toastElement);
        toast.show();
        
        // Remove toast after it's hidden
        toastElement.addEventListener('hidden.bs.toast', () => {
            toastElement.remove();
        });
    }

    async signOut() {
        const result = await this.authService.signOut();
        if (result.success) {
            this.showSuccessMessage('Logged out successfully!');
        } else {
            this.showErrorMessage(result.error);
        }
    }

    showProfile() {
        // TODO: Implement profile modal
        alert('Profile feature coming soon!');
    }

    showMyEvents() {
        // TODO: Implement my events page
        alert('My Events feature coming soon!');
    }

    showAdminPanel() {
        // TODO: Implement admin panel
        alert('Admin Panel feature coming soon!');
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AuthUI;
} else {
    window.AuthUI = AuthUI;
}
