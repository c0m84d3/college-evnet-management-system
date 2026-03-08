// Advanced Authentication Service with Multi-Role Support
// Supports Admin, Faculty, Student, Guest roles with proper permissions

class AdvancedAuthService {
    constructor() {
        this.auth = null;
        this.db = null;
        this.currentUser = null;
        this.roles = {
            ADMIN: 'admin',
            FACULTY: 'faculty', 
            STUDENT: 'student',
            GUEST: 'guest'
        };
        this.permissions = {
            admin: ['create_event', 'edit_event', 'delete_event', 'manage_users', 'view_analytics', 'approve_events', 'send_notifications'],
            faculty: ['create_event', 'edit_event', 'view_registrations', 'approve_events', 'send_notifications'],
            student: ['register_event', 'view_events', 'update_profile', 'view_own_registrations'],
            guest: ['view_events', 'register_event']
        };
        this.initializeServices();
    }

    initializeServices() {
        const checkFirebase = () => {
            if (window.firebase && window.firebase.auth) {
                this.auth = window.firebase.auth();
                this.db = window.firebase.firestore();
                this.setupAuthListener();
                console.log("Advanced Auth Service initialized");
            } else {
                setTimeout(checkFirebase, 100);
            }
        };
        checkFirebase();
    }

    setupAuthListener() {
        this.auth.onAuthStateChanged((user) => {
            this.currentUser = user;
            if (user) {
                this.loadUserProfile(user);
            }
        });
    }

    async loadUserProfile(user) {
        try {
            const userDoc = await this.db.collection("users")
                .where("uid", "==", user.uid)
                .get();
            
            if (!userDoc.empty) {
                const userData = userDoc.docs[0].data();
                this.currentUserProfile = userData;
                window.currentUserProfile = userData;
            } else {
                // Create basic profile if doesn't exist
                await this.createBasicProfile(user);
            }
        } catch (error) {
            console.error("Error loading user profile:", error);
        }
    }

    async createBasicProfile(user) {
        const profile = {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || user.email.split('@')[0],
            role: this.roles.STUDENT, // Default role
            photoURL: user.photoURL || null,
            createdAt: new Date().toISOString(),
            lastLogin: new Date().toISOString(),
            isActive: true,
            emailVerified: user.emailVerified,
            department: '',
            year: '',
            rollNumber: '',
            phone: '',
            address: '',
            bio: '',
            skills: [],
            interests: []
        };

        await this.db.collection("users").add(profile);
        this.currentUserProfile = profile;
        window.currentUserProfile = profile;
    }

    async registerUser(userData) {
        if (!this.auth) {
            return { success: false, error: "Firebase not initialized" };
        }

        try {
            // Create user with email and password
            const userCredential = await this.auth.createUserWithEmailAndPassword(
                userData.email, 
                userData.password
            );

            // Update display name
            await userCredential.user.updateProfile({
                displayName: userData.displayName
            });

            // Send email verification
            await userCredential.user.sendEmailVerification();

            // Create detailed profile
            const profile = {
                uid: userCredential.user.uid,
                email: userData.email,
                displayName: userData.displayName,
                role: userData.role || this.roles.STUDENT,
                photoURL: null,
                createdAt: new Date().toISOString(),
                lastLogin: new Date().toISOString(),
                isActive: true,
                emailVerified: false,
                department: userData.department || '',
                year: userData.year || '',
                rollNumber: userData.rollNumber || '',
                phone: userData.phone || '',
                address: userData.address || '',
                bio: userData.bio || '',
                skills: userData.skills || [],
                interests: userData.interests || [],
                emergencyContact: userData.emergencyContact || {}
            };

            await this.db.collection("users").add(profile);

            return {
                success: true,
                user: userCredential.user,
                message: "Registration successful! Please check your email for verification."
            };

        } catch (error) {
            console.error("Registration error:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async login(email, password) {
        if (!this.auth) {
            return { success: false, error: "Firebase not initialized" };
        }

        try {
            const userCredential = await this.auth.signInWithEmailAndPassword(email, password);
            
            // Update last login
            await this.updateLastLogin(userCredential.user.uid);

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

    async logout() {
        if (!this.auth) {
            return { success: false, error: "Firebase not initialized" };
        }

        try {
            await this.auth.signOut();
            this.currentUser = null;
            this.currentUserProfile = null;
            window.currentUserProfile = null;
            return { success: true };
        } catch (error) {
            console.error("Logout error:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async updateProfile(profileData) {
        if (!this.currentUser || !this.db) {
            return { success: false, error: "User not logged in" };
        }

        try {
            const userDocs = await this.db.collection("users")
                .where("uid", "==", this.currentUser.uid)
                .get();

            if (!userDocs.empty) {
                const userDoc = userDocs.docs[0];
                await userDoc.ref.update({
                    ...profileData,
                    updatedAt: new Date().toISOString()
                });

                // Update current profile
                this.currentUserProfile = { ...this.currentUserProfile, ...profileData };
                window.currentUserProfile = this.currentUserProfile;

                return { success: true };
            }

            return { success: false, error: "User profile not found" };

        } catch (error) {
            console.error("Profile update error:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async updateLastLogin(uid) {
        try {
            const userDocs = await this.db.collection("users")
                .where("uid", "==", uid)
                .get();

            if (!userDocs.empty) {
                await userDocs.docs[0].ref.update({
                    lastLogin: new Date().toISOString()
                });
            }
        } catch (error) {
            console.error("Error updating last login:", error);
        }
    }

    async resetPassword(email) {
        if (!this.auth) {
            return { success: false, error: "Firebase not initialized" };
        }

        try {
            await this.auth.sendPasswordResetEmail(email);
            return {
                success: true,
                message: "Password reset email sent! Please check your inbox."
            };
        } catch (error) {
            console.error("Password reset error:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    hasPermission(permission) {
        if (!this.currentUserProfile) return false;
        
        const userRole = this.currentUserProfile.role;
        const rolePermissions = this.permissions[userRole] || [];
        return rolePermissions.includes(permission);
    }

    isAdmin() {
        return this.currentUserProfile?.role === this.roles.ADMIN;
    }

    isFaculty() {
        return this.currentUserProfile?.role === this.roles.FACULTY;
    }

    isStudent() {
        return this.currentUserProfile?.role === this.roles.STUDENT;
    }

    isGuest() {
        return this.currentUserProfile?.role === this.roles.GUEST;
    }

    canCreateEvent() {
        return this.hasPermission('create_event');
    }

    canEditEvent() {
        return this.hasPermission('edit_event');
    }

    canDeleteEvent() {
        return this.hasPermission('delete_event');
    }

    canManageUsers() {
        return this.hasPermission('manage_users');
    }

    canViewAnalytics() {
        return this.hasPermission('view_analytics');
    }

    getCurrentUser() {
        return this.currentUser;
    }

    getCurrentProfile() {
        return this.currentUserProfile;
    }

    isLoggedIn() {
        return this.currentUser !== null;
    }

    // Password strength validation
    validatePassword(password) {
        const minLength = 8;
        const hasUpperCase = /[A-Z]/.test(password);
        const hasLowerCase = /[a-z]/.test(password);
        const hasNumbers = /\d/.test(password);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

        const errors = [];
        
        if (password.length < minLength) {
            errors.push(`Password must be at least ${minLength} characters long`);
        }
        if (!hasUpperCase) {
            errors.push('Password must contain at least one uppercase letter');
        }
        if (!hasLowerCase) {
            errors.push('Password must contain at least one lowercase letter');
        }
        if (!hasNumbers) {
            errors.push('Password must contain at least one number');
        }
        if (!hasSpecialChar) {
            errors.push('Password must contain at least one special character');
        }

        return {
            isValid: errors.length === 0,
            errors: errors,
            strength: this.calculatePasswordStrength(password)
        };
    }

    calculatePasswordStrength(password) {
        let strength = 0;
        
        if (password.length >= 8) strength++;
        if (password.length >= 12) strength++;
        if (/[A-Z]/.test(password)) strength++;
        if (/[a-z]/.test(password)) strength++;
        if (/\d/.test(password)) strength++;
        if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength++;
        if (password.length >= 16) strength++;

        if (strength <= 2) return 'weak';
        if (strength <= 4) return 'medium';
        if (strength <= 6) return 'strong';
        return 'very-strong';
    }
}

// Create global instance
window.advancedAuthService = new AdvancedAuthService();

console.log("Advanced Authentication Service loaded");
