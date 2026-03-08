// User Registration and Profile Management Service
// Handles complete user registration flow with profile management

class UserRegistrationService {
    constructor() {
        this.db = null;
        this.auth = null;
        this.initializeServices();
    }

    initializeServices() {
        const checkFirebase = () => {
            if (window.firebase && window.firebase.auth) {
                this.auth = window.firebase.auth();
                this.db = window.firebase.firestore();
                console.log("User Registration Service initialized");
            } else {
                setTimeout(checkFirebase, 100);
            }
        };
        checkFirebase();
    }

    async registerStudent(studentData) {
        try {
            // Validate required fields
            const validation = this.validateStudentData(studentData);
            if (!validation.isValid) {
                return { success: false, errors: validation.errors };
            }

            // Check if email already exists
            const existingUser = await this.checkEmailExists(studentData.email);
            if (existingUser) {
                return { success: false, error: "Email already registered" };
            }

            // Check if roll number already exists
            const existingRoll = await this.checkRollNumberExists(studentData.rollNumber);
            if (existingRoll) {
                return { success: false, error: "Roll number already registered" };
            }

            // Create user account
            const registrationResult = await window.advancedAuthService.registerUser({
                email: studentData.email,
                password: studentData.password,
                displayName: `${studentData.firstName} ${studentData.lastName}`,
                role: 'student',
                department: studentData.department,
                year: studentData.year,
                rollNumber: studentData.rollNumber,
                phone: studentData.phone,
                address: studentData.address,
                bio: studentData.bio || '',
                skills: studentData.skills || [],
                interests: studentData.interests || [],
                emergencyContact: studentData.emergencyContact
            });

            if (registrationResult.success) {
                // Send welcome email notification
                await this.sendWelcomeNotification(studentData);
                
                return {
                    success: true,
                    message: "Registration successful! Please check your email for verification.",
                    user: registrationResult.user
                };
            } else {
                return registrationResult;
            }

        } catch (error) {
            console.error("Student registration error:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async registerFaculty(facultyData) {
        try {
            // Validate required fields
            const validation = this.validateFacultyData(facultyData);
            if (!validation.isValid) {
                return { success: false, errors: validation.errors };
            }

            // Check if email already exists
            const existingUser = await this.checkEmailExists(facultyData.email);
            if (existingUser) {
                return { success: false, error: "Email already registered" };
            }

            // Create faculty account
            const registrationResult = await window.advancedAuthService.registerUser({
                email: facultyData.email,
                password: facultyData.password,
                displayName: `${facultyData.firstName} ${facultyData.lastName}`,
                role: 'faculty',
                department: facultyData.department,
                phone: facultyData.phone,
                address: facultyData.address,
                bio: facultyData.bio || '',
                skills: facultyData.skills || [],
                specialization: facultyData.specialization || [],
                employeeId: facultyData.employeeId || '',
                designation: facultyData.designation || '',
                emergencyContact: facultyData.emergencyContact
            });

            if (registrationResult.success) {
                // Send welcome email notification
                await this.sendWelcomeNotification(facultyData);
                
                return {
                    success: true,
                    message: "Faculty registration successful! Please check your email for verification.",
                    user: registrationResult.user
                };
            } else {
                return registrationResult;
            }

        } catch (error) {
            console.error("Faculty registration error:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async updateProfile(profileData) {
        if (!window.advancedAuthService.isLoggedIn()) {
            return { success: false, error: "User not logged in" };
        }

        try {
            const result = await window.advancedAuthService.updateProfile(profileData);
            
            if (result.success) {
                // Send profile update notification
                await this.sendProfileUpdateNotification(profileData);
            }
            
            return result;

        } catch (error) {
            console.error("Profile update error:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async uploadProfilePicture(file) {
        if (!window.advancedAuthService.isLoggedIn()) {
            return { success: false, error: "User not logged in" };
        }

        try {
            // This would integrate with Firebase Storage
            // For now, return a placeholder URL
            const currentUser = window.advancedAuthService.getCurrentUser();
            const photoURL = `https://picsum.photos/seed/${currentUser.uid}/200/200.jpg`;
            
            await window.advancedAuthService.updateProfile({ photoURL });
            
            return {
                success: true,
                photoURL: photoURL
            };

        } catch (error) {
            console.error("Profile picture upload error:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    validateStudentData(data) {
        const errors = [];
        const required = ['firstName', 'lastName', 'email', 'password', 'rollNumber', 'department', 'year', 'phone'];

        required.forEach(field => {
            if (!data[field] || data[field].trim() === '') {
                errors.push(`${field} is required`);
            }
        });

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (data.email && !emailRegex.test(data.email)) {
            errors.push('Invalid email format');
        }

        // Phone validation
        const phoneRegex = /^[0-9]{10}$/;
        if (data.phone && !phoneRegex.test(data.phone.replace(/\D/g, ''))) {
            errors.push('Invalid phone number format');
        }

        // Password validation
        if (data.password) {
            const passwordValidation = window.advancedAuthService.validatePassword(data.password);
            if (!passwordValidation.isValid) {
                errors.push(...passwordValidation.errors);
            }
        }

        // Roll number validation
        if (data.rollNumber && data.rollNumber.length < 5) {
            errors.push('Roll number must be at least 5 characters');
        }

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    validateFacultyData(data) {
        const errors = [];
        const required = ['firstName', 'lastName', 'email', 'password', 'department', 'phone'];

        required.forEach(field => {
            if (!data[field] || data[field].trim() === '') {
                errors.push(`${field} is required`);
            }
        });

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (data.email && !emailRegex.test(data.email)) {
            errors.push('Invalid email format');
        }

        // Phone validation
        const phoneRegex = /^[0-9]{10}$/;
        if (data.phone && !phoneRegex.test(data.phone.replace(/\D/g, ''))) {
            errors.push('Invalid phone number format');
        }

        // Password validation
        if (data.password) {
            const passwordValidation = window.advancedAuthService.validatePassword(data.password);
            if (!passwordValidation.isValid) {
                errors.push(...passwordValidation.errors);
            }
        }

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    async checkEmailExists(email) {
        try {
            const usersRef = window.collection(this.db, "users");
            const query = window.query(usersRef, window.where("email", "==", email));
            const snapshot = await window.getDocs(query);
            return !snapshot.empty;
        } catch (error) {
            console.error("Error checking email existence:", error);
            return false;
        }
    }

    async checkRollNumberExists(rollNumber) {
        try {
            const usersRef = window.collection(this.db, "users");
            const query = window.query(usersRef, window.where("rollNumber", "==", rollNumber));
            const snapshot = await window.getDocs(query);
            return !snapshot.empty;
        } catch (error) {
            console.error("Error checking roll number existence:", error);
            return false;
        }
    }

    async getUserProfile(uid) {
        try {
            const usersRef = window.collection(this.db, "users");
            const query = window.query(usersRef, window.where("uid", "==", uid));
            const snapshot = await window.getDocs(query);
            
            if (!snapshot.empty) {
                return {
                    success: true,
                    profile: snapshot.docs[0].data()
                };
            }
            
            return { success: false, error: "User profile not found" };

        } catch (error) {
            console.error("Error getting user profile:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async getAllUsers(role = null) {
        try {
            let query = window.collection(this.db, "users");
            
            if (role) {
                query = window.query(query, window.where("role", "==", role));
            }
            
            const snapshot = await window.getDocs(query);
            const users = [];
            
            snapshot.forEach(doc => {
                users.push({
                    id: doc.id,
                    ...doc.data()
                });
            });

            return {
                success: true,
                users: users
            };

        } catch (error) {
            console.error("Error getting all users:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async deactivateUser(uid) {
        try {
            const usersRef = window.collection(this.db, "users");
            const query = window.query(usersRef, window.where("uid", "==", uid));
            const snapshot = await window.getDocs(query);
            
            if (!snapshot.empty) {
                await window.updateDoc(snapshot.docs[0].ref, {
                    isActive: false,
                    deactivatedAt: new Date().toISOString()
                });
                
                return { success: true };
            }
            
            return { success: false, error: "User not found" };

        } catch (error) {
            console.error("Error deactivating user:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async sendWelcomeNotification(userData) {
        try {
            // This would integrate with your notification system
            console.log("Welcome notification sent to:", userData.email);
            
            // Store notification in database
            const notification = {
                userId: userData.uid,
                type: 'welcome',
                title: 'Welcome to College Event Management System',
                message: `Hi ${userData.firstName}, welcome to our platform!`,
                email: userData.email,
                createdAt: new Date().toISOString(),
                read: false
            };

            await window.addDoc(window.collection(this.db, "notifications"), notification);

        } catch (error) {
            console.error("Error sending welcome notification:", error);
        }
    }

    async sendProfileUpdateNotification(profileData) {
        try {
            const currentUser = window.advancedAuthService.getCurrentUser();
            
            const notification = {
                userId: currentUser.uid,
                type: 'profile_update',
                title: 'Profile Updated Successfully',
                message: 'Your profile has been updated successfully.',
                createdAt: new Date().toISOString(),
                read: false
            };

            await window.addDoc(window.collection(this.db, "notifications"), notification);

        } catch (error) {
            console.error("Error sending profile update notification:", error);
        }
    }

    // Get departments for registration form
    getDepartments() {
        return [
            'Computer Science',
            'Information Technology',
            'Electronics Engineering',
            'Electrical Engineering',
            'Mechanical Engineering',
            'Civil Engineering',
            'Chemical Engineering',
            'Biotechnology',
            'Pharmacy',
            'Management',
            'Applied Sciences',
            'Architecture'
        ];
    }

    // Get years for student registration
    getAcademicYears() {
        return [
            '1st Year',
            '2nd Year', 
            '3rd Year',
            '4th Year',
            '5th Year',
            'Post Graduate 1st Year',
            'Post Graduate 2nd Year',
            'PhD'
        ];
    }

    // Get skills for registration
    getSkills() {
        return [
            'Programming',
            'Web Development',
            'Mobile Development',
            'Data Science',
            'Machine Learning',
            'Artificial Intelligence',
            'Cloud Computing',
            'Cybersecurity',
            'Blockchain',
            'IoT',
            'Database Management',
            'UI/UX Design',
            'Project Management',
            'Communication',
            'Leadership',
            'Public Speaking',
            'Creative Writing',
            'Photography',
            'Video Editing',
            'Graphic Design'
        ];
    }

    // Get interests for registration
    getInterests() {
        return [
            'Technical Events',
            'Cultural Events',
            'Sports',
            'Workshops',
            'Seminars',
            'Hackathons',
            'Competitions',
            'Social Activities',
            'Volunteering',
            'Research',
            'Entrepreneurship',
            'Innovation',
            'Gaming',
            'Music',
            'Dance',
            'Drama',
            'Art',
            'Literature',
            'Debate',
            'Quiz'
        ];
    }
}

// Create global instance
window.userRegistrationService = new UserRegistrationService();

console.log("User Registration Service loaded");
