// Authentication Service for College Event Management System

// Firebase Auth wrapper functions
class AuthService {
    constructor() {
        this.auth = null;
        this.db = null;
        this.initializeServices();
    }

    initializeServices() {
        // Wait for Firebase to be available
        const checkFirebase = () => {
            if (window.firebase && window.firebase.auth) {
                this.auth = window.firebase.auth();
                this.db = window.firebase.firestore();
                console.log("Auth Service initialized with Firebase");
                
                // Notify that auth service is ready
                window.dispatchEvent(new CustomEvent('authServiceReady'));
            } else {
                console.log("Waiting for Firebase to be available...");
                setTimeout(checkFirebase, 100);
            }
        };
        checkFirebase();
    }

    // Login with email and password
    async login(email, password) {
        if (!this.auth) {
            return { success: false, error: "Firebase not initialized" };
        }
        
        try {
            const userCredential = await this.auth.signInWithEmailAndPassword(email, password);
            return {
                success: true,
                user: userCredential.user
            };
        } catch (error) {
            console.error("Login error:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Logout current user
    async logout() {
        if (!this.auth) {
            return { success: false, error: "Firebase not initialized" };
        }
        
        try {
            await this.auth.signOut();
            return { success: true };
        } catch (error) {
            console.error("Logout error:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Get current user
    getCurrentUser() {
        if (!this.auth) {
            return Promise.resolve(null);
        }
        
        return new Promise((resolve) => {
            this.auth.onAuthStateChanged((user) => {
                resolve(user);
            });
        });
    }

    // Check if user is logged in
    isLoggedIn() {
        return this.auth && this.auth.currentUser !== null;
    }

    // Get user UID
    getUserUID() {
        return this.auth && this.auth.currentUser ? this.auth.currentUser.uid : null;
    }

    // Get user email
    getUserEmail() {
        return this.auth && this.auth.currentUser ? this.auth.currentUser.email : null;
    }
}

// Create global instance
window.authService = new AuthService();

console.log("Auth service loaded");
