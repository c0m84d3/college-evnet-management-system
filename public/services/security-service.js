// Security Service for Data Validation and Protection
// Handles input validation, XSS protection, CSRF protection, and security measures

class SecurityService {
    constructor() {
        this.csrfToken = null;
        this.encryptionKey = null;
        this.rateLimiters = new Map();
        this.suspiciousActivities = new Map();
        this.initializeSecurity();
    }

    initializeSecurity() {
        this.generateCSRFToken();
        this.setupSecurityHeaders();
        this.initializeRateLimiting();
        this.setupContentSecurityPolicy();
        console.log('Security Service initialized');
    }

    // CSRF Protection
    generateCSRFToken() {
        const array = new Uint8Array(32);
        crypto.getRandomValues(array);
        this.csrfToken = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
        
        // Store token in sessionStorage
        if (typeof sessionStorage !== 'undefined') {
            sessionStorage.setItem('csrf_token', this.csrfToken);
        }
    }

    getCSRFToken() {
        if (!this.csrfToken) {
            this.generateCSRFToken();
        }
        return this.csrfToken;
    }

    validateCSRFToken(token) {
        const storedToken = sessionStorage.getItem('csrf_token');
        return token === storedToken;
    }

    // Input Validation
    validateInput(input, rules = {}) {
        const errors = [];
        const value = input.toString().trim();

        // Required validation
        if (rules.required && (!value || value.length === 0)) {
            errors.push('This field is required');
        }

        // Length validation
        if (rules.minLength && value.length < rules.minLength) {
            errors.push(`Minimum length is ${rules.minLength} characters`);
        }

        if (rules.maxLength && value.length > rules.maxLength) {
            errors.push(`Maximum length is ${rules.maxLength} characters`);
        }

        // Email validation
        if (rules.email && value) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
                errors.push('Invalid email format');
            }
        }

        // Phone validation
        if (rules.phone && value) {
            const phoneRegex = /^[0-9]{10}$/;
            if (!phoneRegex.test(value.replace(/\D/g, ''))) {
                errors.push('Invalid phone number format');
            }
        }

        // Password validation
        if (rules.password && value) {
            const passwordValidation = this.validatePassword(value);
            if (!passwordValidation.isValid) {
                errors.push(...passwordValidation.errors);
            }
        }

        // URL validation
        if (rules.url && value) {
            try {
                new URL(value);
            } catch (error) {
                errors.push('Invalid URL format');
            }
        }

        // Number validation
        if (rules.number && value) {
            const num = parseFloat(value);
            if (isNaN(num)) {
                errors.push('Must be a valid number');
            } else {
                if (rules.min !== undefined && num < rules.min) {
                    errors.push(`Minimum value is ${rules.min}`);
                }
                if (rules.max !== undefined && num > rules.max) {
                    errors.push(`Maximum value is ${rules.max}`);
                }
            }
        }

        // Pattern validation
        if (rules.pattern && value) {
            const regex = new RegExp(rules.pattern);
            if (!regex.test(value)) {
                errors.push(rules.errorMessage || 'Invalid format');
            }
        }

        // Custom validation
        if (rules.custom && typeof rules.custom === 'function') {
            const customError = rules.custom(value);
            if (customError) {
                errors.push(customError);
            }
        }

        return {
            isValid: errors.length === 0,
            errors: errors,
            sanitizedValue: this.sanitizeInput(value)
        };
    }

    validatePassword(password) {
        const errors = [];
        let strength = 0;

        // Length check
        if (password.length < 8) {
            errors.push('Password must be at least 8 characters long');
        } else {
            strength++;
        }

        if (password.length >= 12) {
            strength++;
        }

        // Uppercase check
        if (!/[A-Z]/.test(password)) {
            errors.push('Password must contain at least one uppercase letter');
        } else {
            strength++;
        }

        // Lowercase check
        if (!/[a-z]/.test(password)) {
            errors.push('Password must contain at least one lowercase letter');
        } else {
            strength++;
        }

        // Number check
        if (!/\d/.test(password)) {
            errors.push('Password must contain at least one number');
        } else {
            strength++;
        }

        // Special character check
        if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
            errors.push('Password must contain at least one special character');
        } else {
            strength++;
        }

        // Common password check
        const commonPasswords = ['password', '123456', 'qwerty', 'abc123', 'password123'];
        if (commonPasswords.includes(password.toLowerCase())) {
            errors.push('Password is too common');
            strength = Math.max(0, strength - 2);
        }

        return {
            isValid: errors.length === 0,
            errors: errors,
            strength: this.getPasswordStrengthLevel(strength)
        };
    }

    getPasswordStrengthLevel(strength) {
        if (strength <= 2) return 'weak';
        if (strength <= 4) return 'medium';
        if (strength <= 6) return 'strong';
        return 'very-strong';
    }

    // XSS Protection
    sanitizeInput(input) {
        if (!input) return '';

        // Remove potentially dangerous characters
        const sanitized = input
            .replace(/[<>]/g, '') // Remove angle brackets
            .replace(/javascript:/gi, '') // Remove javascript protocol
            .replace(/on\w+\s*=/gi, '') // Remove event handlers
            .replace(/eval\(/gi, '') // Remove eval calls
            .trim();

        // Additional sanitization for HTML content
        return this.escapeHTML(sanitized);
    }

    escapeHTML(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // SQL Injection Protection (for client-side validation)
    validateSQLInput(input) {
        const sqlPatterns = [
            /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/gi,
            /(--|#|\/\*|\*\/)/gi,
            /(\bOR\b.*=.*\bOR\b)/gi,
            /(\bAND\b.*=.*\bAND\b)/gi,
            /(\bWHERE\b.*\bOR\b)/gi,
            /(\bWHERE\b.*\bAND\b)/gi
        ];

        for (const pattern of sqlPatterns) {
            if (pattern.test(input)) {
                return false;
            }
        }

        return true;
    }

    // Rate Limiting
    initializeRateLimiting() {
        // Clean up old rate limiters periodically
        setInterval(() => {
            this.cleanupRateLimiters();
        }, 60000); // Every minute
    }

    checkRateLimit(identifier, limit = 10, windowMs = 60000) {
        const now = Date.now();
        const key = identifier;
        
        if (!this.rateLimiters.has(key)) {
            this.rateLimiters.set(key, []);
        }

        const requests = this.rateLimiters.get(key);
        
        // Remove old requests outside the window
        const validRequests = requests.filter(timestamp => now - timestamp < windowMs);
        this.rateLimiters.set(key, validRequests);

        // Check if limit exceeded
        if (validRequests.length >= limit) {
            this.logSuspiciousActivity('rate_limit_exceeded', {
                identifier: identifier,
                requests: validRequests.length,
                limit: limit,
                windowMs: windowMs
            });
            return false;
        }

        // Add current request
        validRequests.push(now);
        return true;
    }

    cleanupRateLimiters() {
        const now = Date.now();
        const windowMs = 60000; // 1 minute

        this.rateLimiters.forEach((requests, key) => {
            const validRequests = requests.filter(timestamp => now - timestamp < windowMs);
            if (validRequests.length === 0) {
                this.rateLimiters.delete(key);
            } else {
                this.rateLimiters.set(key, validRequests);
            }
        });
    }

    // Suspicious Activity Monitoring
    logSuspiciousActivity(type, data) {
        const activity = {
            type: type,
            timestamp: new Date().toISOString(),
            data: data,
            userAgent: navigator.userAgent,
            ip: this.getClientIP(),
            sessionId: this.getSessionId()
        };

        this.suspiciousActivities.set(Date.now(), activity);

        // Send to server for logging
        this.reportSuspiciousActivity(activity);

        // Take action based on activity type
        this.handleSuspiciousActivity(type, data);
    }

    getClientIP() {
        // In a real implementation, this would get the client IP from server
        return 'client_ip';
    }

    getSessionId() {
        if (typeof sessionStorage !== 'undefined') {
            let sessionId = sessionStorage.getItem('session_id');
            if (!sessionId) {
                sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                sessionStorage.setItem('session_id', sessionId);
            }
            return sessionId;
        }
        return 'unknown_session';
    }

    async reportSuspiciousActivity(activity) {
        try {
            // Report to server for logging and analysis
            await fetch('/api/security/report-suspicious-activity', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-Token': this.getCSRFToken()
                },
                body: JSON.stringify(activity)
            });
        } catch (error) {
            console.error('Error reporting suspicious activity:', error);
        }
    }

    handleSuspiciousActivity(type, data) {
        switch (type) {
            case 'rate_limit_exceeded':
                this.showSecurityWarning('Too many requests. Please try again later.');
                break;
            case 'invalid_csrf_token':
                this.showSecurityWarning('Security token invalid. Please refresh the page.');
                break;
            case 'xss_attempt':
                this.showSecurityWarning('Invalid input detected.');
                break;
            case 'sql_injection_attempt':
                this.showSecurityWarning('Invalid input detected.');
                break;
            default:
                console.warn('Suspicious activity detected:', type, data);
        }
    }

    showSecurityWarning(message) {
        // Show user-friendly security warning
        if (window.showToast) {
            window.showToast(message, 'warning');
        } else {
            alert(message);
        }
    }

    // Content Security Policy
    setupContentSecurityPolicy() {
        // This would typically be set server-side, but we can add client-side checks
        this.checkCSPViolations();
    }

    checkCSPViolations() {
        // Listen for CSP violations
        if (typeof window.addEventListener !== 'undefined') {
            window.addEventListener('securitypolicyviolation', (event) => {
                this.logSuspiciousActivity('csp_violation', {
                    blockedURI: event.blockedURI,
                    violatedDirective: event.violatedDirective,
                    originalPolicy: event.originalPolicy
                });
            });
        }
    }

    // Encryption
    async encryptData(data) {
        try {
            if (!this.encryptionKey) {
                this.encryptionKey = await this.generateEncryptionKey();
            }

            const encoder = new TextEncoder();
            const dataBuffer = encoder.encode(JSON.stringify(data));
            
            const encryptedBuffer = await crypto.subtle.encrypt(
                {
                    name: 'AES-GCM',
                    iv: crypto.getRandomValues(new Uint8Array(12))
                },
                this.encryptionKey,
                dataBuffer
            );

            return {
                encrypted: Array.from(new Uint8Array(encryptedBuffer)),
                iv: Array.from(new Uint8Array(12))
            };

        } catch (error) {
            console.error('Encryption error:', error);
            throw error;
        }
    }

    async decryptData(encryptedData, iv) {
        try {
            if (!this.encryptionKey) {
                throw new Error('Encryption key not available');
            }

            const encryptedBuffer = new Uint8Array(encryptedData);
            const ivBuffer = new Uint8Array(iv);

            const decryptedBuffer = await crypto.subtle.decrypt(
                {
                    name: 'AES-GCM',
                    iv: ivBuffer
                },
                this.encryptionKey,
                encryptedBuffer
            );

            const decoder = new TextDecoder();
            return JSON.parse(decoder.decode(decryptedBuffer));

        } catch (error) {
            console.error('Decryption error:', error);
            throw error;
        }
    }

    async generateEncryptionKey() {
        return await crypto.subtle.generateKey(
            {
                name: 'AES-GCM',
                length: 256
            },
            true,
            ['encrypt', 'decrypt']
        );
    }

    // File Upload Security
    validateFileUpload(file, options = {}) {
        const errors = [];
        const maxSize = options.maxSize || 5 * 1024 * 1024; // 5MB default
        const allowedTypes = options.allowedTypes || ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];

        // File size check
        if (file.size > maxSize) {
            errors.push(`File size exceeds limit of ${maxSize / 1024 / 1024}MB`);
        }

        // File type check
        if (!allowedTypes.includes(file.type)) {
            errors.push('File type not allowed');
        }

        // File name validation
        const fileName = file.name.toLowerCase();
        const dangerousExtensions = ['.exe', '.bat', '.cmd', '.com', '.pif', '.scr', '.vbs', '.js', '.jar'];
        const hasDangerousExtension = dangerousExtensions.some(ext => fileName.endsWith(ext));

        if (hasDangerousExtension) {
            errors.push('File type not allowed');
        }

        // Scan for malicious content in file name
        const maliciousPatterns = [/script/i, /javascript/i, /vbscript/i, /onload/i, /onerror/i];
        const hasMaliciousPattern = maliciousPatterns.some(pattern => pattern.test(fileName));

        if (hasMaliciousPattern) {
            errors.push('Invalid file name');
        }

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    // Authentication Security
    validateLoginAttempt(email, success) {
        const key = `login_${email}`;
        
        if (!success) {
            // Track failed login attempts
            const attempts = this.checkRateLimit(key, 5, 900000); // 5 attempts in 15 minutes
            
            if (!attempts) {
                this.logSuspiciousActivity('brute_force_attempt', {
                    email: email,
                    attempts: 5
                });
                return false;
            }
        } else {
            // Reset rate limit on successful login
            this.rateLimiters.delete(key);
        }

        return true;
    }

    // Session Security
    validateSession() {
        const sessionStart = sessionStorage.getItem('session_start');
        
        if (!sessionStart) {
            sessionStorage.setItem('session_start', Date.now().toString());
            return true;
        }

        const sessionAge = Date.now() - parseInt(sessionStart);
        const maxSessionAge = 8 * 60 * 60 * 1000; // 8 hours

        if (sessionAge > maxSessionAge) {
            this.logSuspiciousActivity('session_expired', {
                sessionAge: sessionAge
            });
            return false;
        }

        return true;
    }

    // API Security
    secureAPICall(url, options = {}) {
        const secureOptions = {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                'X-CSRF-Token': this.getCSRFToken(),
                ...options.headers
            }
        };

        // Add request timestamp for replay protection
        secureOptions.headers['X-Request-Time'] = Date.now().toString();

        return fetch(url, secureOptions);
    }

    // Security Headers (client-side validation)
    setupSecurityHeaders() {
        // Check if security headers are present
        this.checkSecurityHeaders();
    }

    checkSecurityHeaders() {
        // This would typically be done server-side, but we can add client-side checks
        const requiredHeaders = [
            'X-Content-Type-Options',
            'X-Frame-Options',
            'X-XSS-Protection',
            'Strict-Transport-Security'
        ];

        // Log missing headers for debugging
        requiredHeaders.forEach(header => {
            // In a real implementation, you'd check response headers
            // For now, we'll just log that we should check these
            console.log(`Checking security header: ${header}`);
        });
    }

    // Data Validation Utilities
    validateEmail(email) {
        const validation = this.validateInput(email, {
            required: true,
            email: true,
            maxLength: 254
        });
        return validation.isValid;
    }

    validatePhone(phone) {
        const validation = this.validateInput(phone, {
            required: true,
            phone: true,
            maxLength: 20
        });
        return validation.isValid;
    }

    validateURL(url) {
        const validation = this.validateInput(url, {
            required: true,
            url: true,
            maxLength: 2048
        });
        return validation.isValid;
    }

    validateName(name) {
        const validation = this.validateInput(name, {
            required: true,
            minLength: 2,
            maxLength: 100,
            pattern: /^[a-zA-Z\s'-]+$/,
            errorMessage: 'Name can only contain letters, spaces, hyphens, and apostrophes'
        });
        return validation.isValid;
    }

    validateRollNumber(rollNumber) {
        const validation = this.validateInput(rollNumber, {
            required: true,
            minLength: 5,
            maxLength: 20,
            pattern: /^[a-zA-Z0-9-]+$/,
            errorMessage: 'Roll number can only contain letters, numbers, and hyphens'
        });
        return validation.isValid;
    }

    validateEventTitle(title) {
        const validation = this.validateInput(title, {
            required: true,
            minLength: 3,
            maxLength: 200,
            pattern: /^[a-zA-Z0-9\s\-_.,!?()]+$/,
            errorMessage: 'Title contains invalid characters'
        });
        return validation.isValid;
    }

    validateEventDescription(description) {
        const validation = this.validateInput(description, {
            required: true,
            minLength: 10,
            maxLength: 2000,
            pattern: /^[a-zA-Z0-9\s\-_.,!?()'"\\\/\n\r]+$/,
            errorMessage: 'Description contains invalid characters'
        });
        return validation.isValid;
    }

    // Get security metrics
    getSecurityMetrics() {
        return {
            csrfToken: this.getCSRFToken(),
            rateLimiters: this.rateLimiters.size,
            suspiciousActivities: this.suspiciousActivities.size,
            sessionValid: this.validateSession(),
            encryptionEnabled: this.encryptionKey !== null,
            supportedFeatures: this.getSupportedSecurityFeatures()
        };
    }

    getSupportedSecurityFeatures() {
        return {
            csrf: typeof crypto !== 'undefined',
            encryption: typeof crypto !== 'undefined' && crypto.subtle,
            rateLimiting: true,
            inputValidation: true,
            fileValidation: true,
            sessionManagement: typeof sessionStorage !== 'undefined',
            secureStorage: typeof localStorage !== 'undefined'
        };
    }
}

// Create global instance
window.securityService = new SecurityService();

console.log('Security Service loaded');
