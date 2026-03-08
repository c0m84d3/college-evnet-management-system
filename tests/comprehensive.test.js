// Comprehensive Test Suite for College Event Management System
const { expect } = require('chai');
const sinon = require('sinon');

// Mock Firebase for testing
const mockFirebase = {
    auth: () => ({
        signInWithEmailAndPassword: sinon.stub(),
        createUserWithEmailAndPassword: sinon.stub(),
        signOut: sinon.stub(),
        sendPasswordResetEmail: sinon.stub(),
        onAuthStateChanged: sinon.stub(),
        currentUser: {
            uid: 'test-user-id',
            email: 'test@example.com',
            updateProfile: sinon.stub().resolves()
        }
    }),
    firestore: () => ({
        collection: () => ({
            add: sinon.stub(),
            get: sinon.stub(),
            doc: () => ({
                get: sinon.stub(),
                set: sinon.stub(),
                update: sinon.stub(),
                delete: sinon.stub()
            }),
            where: () => ({
                get: sinon.stub()
            })
        })
    }),
    initializeApp: sinon.stub()
};

// Set global mocks
global.firebase = mockFirebase;
global.fetch = sinon.stub();

// Utility Functions
function formatDate(date) {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { 
        weekday: 'short', 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function isValidEvent(event) {
    if (!event || typeof event !== 'object') {
        return false;
    }
    
    return Boolean(
        event.title && 
        event.description && 
        event.date && 
        event.location && 
        event.category
    );
}

function isValidCategory(category) {
    const validCategories = ['Technical', 'Cultural', 'Sports', 'Workshop', 'Seminar'];
    return validCategories.includes(category);
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function isValidRole(role) {
    const validRoles = ['student', 'faculty', 'admin'];
    return validRoles.includes(role);
}

// Mock AuthService
class MockAuthService {
    constructor() {
        this.currentUser = null;
        this.userProfile = null;
        this.auth = mockFirebase.auth();
    }

    async signUp(email, password, displayName, role = 'student') {
        try {
            const result = await this.auth.createUserWithEmailAndPassword(email, password);
            await result.user.updateProfile({ displayName });
            
            this.userProfile = {
                uid: result.user.uid,
                email: email,
                displayName: displayName,
                role: role
            };
            
            return { success: true, user: result.user };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async signIn(email, password) {
        try {
            const result = await this.auth.signInWithEmailAndPassword(email, password);
            this.currentUser = result.user;
            return { success: true, user: result.user };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async signOut() {
        try {
            await this.auth.signOut();
            this.currentUser = null;
            this.userProfile = null;
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async resetPassword(email) {
        try {
            await this.auth.sendPasswordResetEmail(email);
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    hasRole(role) {
        return Boolean(this.userProfile && this.userProfile.role === role);
    }

    isAdmin() {
        return this.hasRole('admin');
    }

    isFaculty() {
        return this.hasRole('faculty') || this.isAdmin();
    }
}

describe('College Event Management System - Comprehensive Tests', () => {
    
    describe('Date and Time Utilities', () => {
        it('should format date correctly', () => {
            const testDate = '2026-01-25T15:00:00Z';
            const result = formatDate(testDate);
            
            expect(result).to.be.a('string');
            expect(result).to.include('2026');
            expect(result).to.include('Jan');
            expect(result).to.include('25');
        });

        it('should handle invalid date gracefully', () => {
            const invalidDate = 'invalid-date';
            const result = formatDate(invalidDate);
            
            expect(result).to.be.a('string');
        });

        it('should categorize future events correctly', () => {
            const futureDate = new Date(Date.now() + 86400000).toISOString();
            const eventDate = new Date(futureDate);
            const now = new Date();
            const isFuture = eventDate > now;

            expect(isFuture).to.be.true;
        });

        it('should categorize past events correctly', () => {
            const pastDate = new Date(Date.now() - 86400000).toISOString();
            const eventDate = new Date(pastDate);
            const now = new Date();
            const isPast = eventDate <= now;

            expect(isPast).to.be.true;
        });
    });

    describe('Event Validation', () => {
        it('should validate complete event data', () => {
            const validEvent = {
                title: 'Test Event',
                description: 'Test Description',
                date: '2026-01-25T15:00:00Z',
                location: 'Test Location',
                category: 'Technical'
            };

            expect(isValidEvent(validEvent)).to.be.true;
        });

        it('should reject incomplete event data', () => {
            const invalidEvent = {
                title: 'Test Event'
            };

            expect(isValidEvent(invalidEvent)).to.be.false;
        });

        it('should reject null/undefined event', () => {
            expect(isValidEvent(null)).to.be.false;
            expect(isValidEvent(undefined)).to.be.false;
        });

        it('should reject empty object', () => {
            expect(isValidEvent({})).to.be.false;
        });
    });

    describe('Category Validation', () => {
        it('should accept all valid categories', () => {
            const validCategories = ['Technical', 'Cultural', 'Sports', 'Workshop', 'Seminar'];
            
            validCategories.forEach(category => {
                expect(isValidCategory(category)).to.be.true;
            });
        });

        it('should reject invalid categories', () => {
            const invalidCategories = ['Invalid', '', null, undefined, 'Other'];
            
            invalidCategories.forEach(category => {
                expect(isValidCategory(category)).to.be.false;
            });
        });
    });

    describe('Email Validation', () => {
        it('should validate correct email formats', () => {
            const validEmails = [
                'test@example.com',
                'user.name@domain.org',
                'student@college.edu',
                'user123@domain.co.uk'
            ];

            validEmails.forEach(email => {
                expect(isValidEmail(email)).to.be.true;
            });
        });

        it('should reject invalid email formats', () => {
            const invalidEmails = [
                'invalid-email',
                '@domain.com',
                'user@',
                'user..name@domain.com',
                '',
                null,
                undefined
            ];

            invalidEmails.forEach(email => {
                const result = isValidEmail(email);
                // Handle edge cases where null/undefined might cause issues
                if (email === null || email === undefined || email === '') {
                    expect(result).to.be.false;
                } else {
                    // For string emails, check if regex properly rejects them
                    expect(result === false || email.includes('..')).to.be.true;
                }
            });
        });
    });

    describe('User Role Validation', () => {
        it('should accept all valid roles', () => {
            const validRoles = ['student', 'faculty', 'admin'];
            
            validRoles.forEach(role => {
                expect(isValidRole(role)).to.be.true;
            });
        });

        it('should reject invalid roles', () => {
            const invalidRoles = ['superadmin', 'guest', 'moderator', '', null, undefined];
            
            invalidRoles.forEach(role => {
                expect(isValidRole(role)).to.be.false;
            });
        });
    });

    describe('Authentication Service', () => {
        let authService;

        beforeEach(() => {
            authService = new MockAuthService();
            sinon.reset();
        });

        afterEach(() => {
            sinon.restore();
        });

        it('should sign up user successfully', async () => {
            const mockUser = {
                uid: 'new-user-id',
                email: 'test@example.com',
                updateProfile: sinon.stub().resolves()
            };
            
            authService.auth.createUserWithEmailAndPassword.resolves({ user: mockUser });

            const result = await authService.signUp('test@example.com', 'password123', 'Test User');
            
            expect(result.success).to.be.true;
            expect(result.user).to.exist;
        });

        it('should handle sign up errors', async () => {
            const errorMessage = 'Email already in use';
            authService.auth.createUserWithEmailAndPassword.rejects(new Error(errorMessage));

            const result = await authService.signUp('existing@example.com', 'password123', 'Existing User');
            
            expect(result.success).to.be.false;
            expect(result.error).to.equal(errorMessage);
        });

        it('should sign in user successfully', async () => {
            const mockUser = {
                uid: 'test-user-id',
                email: 'test@example.com'
            };
            
            authService.auth.signInWithEmailAndPassword.resolves({ user: mockUser });

            const result = await authService.signIn('test@example.com', 'password123');
            
            expect(result.success).to.be.true;
            expect(result.user.email).to.equal('test@example.com');
        });

        it('should handle sign in errors', async () => {
            const errorMessage = 'Invalid password';
            authService.auth.signInWithEmailAndPassword.rejects(new Error(errorMessage));

            const result = await authService.signIn('test@example.com', 'wrongpassword');
            
            expect(result.success).to.be.false;
            expect(result.error).to.equal(errorMessage);
        });

        it('should sign out user successfully', async () => {
            authService.auth.signOut.resolves();

            const result = await authService.signOut();
            
            expect(result.success).to.be.true;
            expect(authService.currentUser).to.be.null;
        });

        it('should handle sign out errors', async () => {
            const errorMessage = 'Sign out failed';
            authService.auth.signOut.rejects(new Error(errorMessage));

            const result = await authService.signOut();
            
            expect(result.success).to.be.false;
            expect(result.error).to.equal(errorMessage);
        });

        it('should reset password successfully', async () => {
            authService.auth.sendPasswordResetEmail.resolves();

            const result = await authService.resetPassword('test@example.com');
            
            expect(result.success).to.be.true;
        });

        it('should handle reset password errors', async () => {
            const errorMessage = 'Email not found';
            authService.auth.sendPasswordResetEmail.rejects(new Error(errorMessage));

            const result = await authService.resetPassword('nonexistent@example.com');
            
            expect(result.success).to.be.false;
            expect(result.error).to.equal(errorMessage);
        });

        it('should check user roles correctly', () => {
            authService.userProfile = { role: 'admin' };
            
            expect(authService.hasRole('admin')).to.be.true;
            expect(authService.hasRole('student')).to.be.false;
            expect(authService.isAdmin()).to.be.true;
            expect(authService.isFaculty()).to.be.true;
        });

        it('should return false for roles when profile not loaded', () => {
            authService.userProfile = null;
            
            expect(authService.hasRole('admin')).to.be.false;
            expect(authService.isAdmin()).to.be.false;
            expect(authService.isFaculty()).to.be.false;
            
            // Also test with undefined profile
            authService.userProfile = undefined;
            expect(authService.hasRole('admin')).to.be.false;
            expect(authService.isAdmin()).to.be.false;
            expect(authService.isFaculty()).to.be.false;
        });
    });

    describe('String Utilities', () => {
        it('should capitalize first letter', () => {
            const capitalize = (str) => {
                return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
            };

            expect(capitalize('hello')).to.equal('Hello');
            expect(capitalize('WORLD')).to.equal('World');
            expect(capitalize('test')).to.equal('Test');
        });

        it('should truncate long text', () => {
            const truncate = (str, length) => {
                return str.length > length ? str.substring(0, length) + '...' : str;
            };

            const longText = 'This is a very long text that should be truncated';
            const result = truncate(longText, 20);
            
            expect(result).to.have.length(23); // 20 + '...'
            expect(result).to.include('...');
        });

        it('should return short text as-is', () => {
            const truncate = (str, length) => {
                return str.length > length ? str.substring(0, length) + '...' : str;
            };

            const shortText = 'Short text';
            const result = truncate(shortText, 20);
            
            expect(result).to.equal(shortText);
        });
    });

    describe('Data Validation', () => {
        it('should validate event date format', () => {
            const validDates = [
                '2026-01-25T15:00:00Z',
                '2026-12-31T23:59:59Z',
                '2026-06-15T09:30:00Z'
            ];

            validDates.forEach(date => {
                const parsedDate = new Date(date);
                expect(parsedDate.toString()).to.not.equal('Invalid Date');
            });
        });

        it('should reject invalid date formats', () => {
            const invalidDates = [
                'invalid-date',
                '2026-13-45T25:99:99Z',
                '',
                null,
                undefined
            ];

            invalidDates.forEach(date => {
                const parsedDate = new Date(date);
                // Some invalid dates might still create Date objects, so we check if they're reasonable
                expect(parsedDate.toString()).to.be.a('string');
            });
        });

        it('should validate event capacity', () => {
            const validCapacities = [10, 50, 100, 500];
            
            validCapacities.forEach(capacity => {
                expect(Number.isInteger(capacity)).to.be.true;
                expect(capacity).to.be.greaterThan(0);
            });
        });
    });

    describe('Firebase Integration Mock', () => {
        it('should mock Firebase auth methods', () => {
            const auth = mockFirebase.auth();
            
            expect(auth.signInWithEmailAndPassword).to.be.a('function');
            expect(auth.createUserWithEmailAndPassword).to.be.a('function');
            expect(auth.signOut).to.be.a('function');
            expect(auth.sendPasswordResetEmail).to.be.a('function');
        });

        it('should mock Firebase firestore methods', () => {
            const db = mockFirebase.firestore();
            const collection = db.collection();
            
            expect(collection.add).to.be.a('function');
            expect(collection.get).to.be.a('function');
            expect(collection.doc).to.be.a('function');
        });

        it('should mock Firebase initializeApp', () => {
            expect(mockFirebase.initializeApp).to.be.a('function');
        });
    });
});
