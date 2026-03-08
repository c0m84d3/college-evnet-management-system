// Authentication Service for College Event Management System
class AuthService {
    constructor() {
        this.auth = firebase.auth();
        this.db = firebase.firestore();
        this.currentUser = null;
        this.userProfile = null;
        
        // Listen to auth state changes
        this.auth.onAuthStateChanged((user) => {
            this.currentUser = user;
            if (user) {
                this.loadUserProfile(user.uid);
            } else {
                this.userProfile = null;
            }
            this.onAuthStateChanged(user);
        });
    }

    // Callback for auth state changes
    onAuthStateChanged(user) {
        // Override in your main application
        console.log('Auth state changed:', user ? user.email : 'No user');
    }

    // Load user profile from Firestore
    async loadUserProfile(uid) {
        try {
            const doc = await this.db.collection('users').doc(uid).get();
            if (doc.exists) {
                this.userProfile = doc.data();
            } else {
                // Create default profile
                await this.createUserProfile(uid);
            }
        } catch (error) {
            console.error('Error loading user profile:', error);
        }
    }

    // Create user profile in Firestore
    async createUserProfile(uid) {
        const user = this.auth.currentUser;
        const profile = {
            uid: uid,
            email: user.email,
            displayName: user.displayName || user.email.split('@')[0],
            photoURL: user.photoURL || '',
            role: 'student', // Default role
            department: '',
            semester: '',
            phone: '',
            createdAt: new Date(),
            lastLogin: new Date(),
            isActive: true,
            registeredEvents: [],
            attendedEvents: []
        };

        await this.db.collection('users').doc(uid).set(profile);
        this.userProfile = profile;
        return profile;
    }

    // Sign up with email and password
    async signUp(email, password, displayName, role = 'student') {
        try {
            const result = await this.auth.createUserWithEmailAndPassword(email, password);
            
            // Update display name
            await result.user.updateProfile({ displayName });
            
            // Create user profile with role
            await this.createUserProfile(result.user.uid);
            
            // Update role if not student
            if (role !== 'student') {
                await this.db.collection('users').doc(result.user.uid).update({ role });
            }
            
            return { success: true, user: result.user };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Sign in with email and password
    async signIn(email, password) {
        try {
            const result = await this.auth.signInWithEmailAndPassword(email, password);
            
            // Update last login
            await this.db.collection('users').doc(result.user.uid).update({
                lastLogin: new Date()
            });
            
            return { success: true, user: result.user };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Sign in with Google
    async signInWithGoogle() {
        try {
            const provider = new firebase.auth.GoogleAuthProvider();
            const result = await this.auth.signInWithPopup(provider);
            
            // Create or update user profile
            await this.loadUserProfile(result.user.uid);
            
            return { success: true, user: result.user };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Sign out
    async signOut() {
        try {
            await this.auth.signOut();
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Reset password
    async resetPassword(email) {
        try {
            await this.auth.sendPasswordResetEmail(email);
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Update user profile
    async updateProfile(updates) {
        try {
            const uid = this.currentUser.uid;
            
            // Update auth profile if displayName or photoURL
            if (updates.displayName || updates.photoURL) {
                const authUpdates = {};
                if (updates.displayName) authUpdates.displayName = updates.displayName;
                if (updates.photoURL) authUpdates.photoURL = updates.photoURL;
                await this.currentUser.updateProfile(authUpdates);
            }
            
            // Update Firestore profile
            await this.db.collection('users').doc(uid).update(updates);
            
            // Reload profile
            await this.loadUserProfile(uid);
            
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Check if user has specific role
    hasRole(role) {
        return this.userProfile && this.userProfile.role === role;
    }

    // Check if user is admin
    isAdmin() {
        return this.hasRole('admin');
    }

    // Check if user is faculty
    isFaculty() {
        return this.hasRole('faculty') || this.isAdmin();
    }

    // Get current user profile
    getUserProfile() {
        return this.userProfile;
    }

    // Get all users (admin only)
    async getAllUsers() {
        if (!this.isAdmin()) {
            throw new Error('Admin access required');
        }
        
        try {
            const snapshot = await this.db.collection('users').get();
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            throw error;
        }
    }

    // Update user role (admin only)
    async updateUserRole(uid, newRole) {
        if (!this.isAdmin()) {
            throw new Error('Admin access required');
        }
        
        try {
            await this.db.collection('users').doc(uid).update({ role: newRole });
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AuthService;
} else {
    window.AuthService = AuthService;
}
