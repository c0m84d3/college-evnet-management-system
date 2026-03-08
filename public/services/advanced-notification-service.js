// Advanced Notification Service
// Handles email, SMS, push notifications with templates and scheduling

class AdvancedNotificationService {
    constructor() {
        this.db = null;
        this.functions = null;
        this.emailTemplates = new Map();
        this.smsTemplates = new Map();
        this.pushTemplates = new Map();
        this.initializeServices();
        this.setupTemplates();
    }

    initializeServices() {
        const checkFirebase = () => {
            if (window.firebase && window.firebase.db) {
                this.db = window.firebase.db;
                console.log("Advanced Notification Service initialized");
            } else {
                setTimeout(checkFirebase, 100);
            }
        };
        checkFirebase();
    }

    setupTemplates() {
        // Email Templates
        this.emailTemplates.set('welcome', {
            subject: 'Welcome to College Event Management System',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background: linear-gradient(135deg, #4361ee, #3f37c9); color: white; padding: 30px; text-align: center;">
                        <h1>Welcome {{userName}}!</h1>
                        <p>Your journey to amazing college events starts here</p>
                    </div>
                    <div style="padding: 30px; background: #f8f9fa;">
                        <h2>Get Started</h2>
                        <p>Thank you for registering with the College Event Management System. Here's what you can do:</p>
                        <ul>
                            <li>Browse and register for upcoming events</li>
                            <li>Manage your profile and preferences</li>
                            <li>Receive event reminders and updates</li>
                            <li>Connect with other students and faculty</li>
                        </ul>
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="{{loginUrl}}" style="background: #4361ee; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px;">Get Started Now</a>
                        </div>
                    </div>
                    <div style="background: #1e1e2c; color: white; padding: 20px; text-align: center;">
                        <p>&copy; 2026 College Event Management System. All rights reserved.</p>
                    </div>
                </div>
            `
        });

        this.emailTemplates.set('event_registration', {
            subject: 'Registration Confirmed: {{eventTitle}}',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background: linear-gradient(135deg, #4cc9f0, #4361ee); color: white; padding: 30px; text-align: center;">
                        <h1>🎉 Registration Confirmed!</h1>
                        <p>You're all set for {{eventTitle}}</p>
                    </div>
                    <div style="padding: 30px; background: #f8f9fa;">
                        <h2>Event Details</h2>
                        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
                            <h3>{{eventTitle}}</h3>
                            <p><strong>Date:</strong> {{eventDate}}</p>
                            <p><strong>Time:</strong> {{eventTime}}</p>
                            <p><strong>Location:</strong> {{eventLocation}}</p>
                            <p><strong>Category:</strong> {{eventCategory}}</p>
                        </div>
                        <h3>What's Next?</h3>
                        <ul>
                            <li>Save the event date in your calendar</li>
                            <li>Arrive 15 minutes early for check-in</li>
                            <li>Bring your college ID for verification</li>
                            <li>Check your email for event updates</li>
                        </ul>
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="{{eventUrl}}" style="background: #4361ee; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px;">View Event Details</a>
                        </div>
                    </div>
                    <div style="background: #1e1e2c; color: white; padding: 20px; text-align: center;">
                        <p>&copy; 2026 College Event Management System. All rights reserved.</p>
                    </div>
                </div>
            `
        });

        this.emailTemplates.set('event_reminder', {
            subject: 'Reminder: {{eventTitle}} starts tomorrow!',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background: linear-gradient(135deg, #ff6b6b, #ff8e53); color: white; padding: 30px; text-align: center;">
                        <h1>⏰ Event Reminder</h1>
                        <p>{{eventTitle}} is happening tomorrow!</p>
                    </div>
                    <div style="padding: 30px; background: #f8f9fa;">
                        <h2>Don't Miss Out!</h2>
                        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
                            <h3>{{eventTitle}}</h3>
                            <p><strong>Tomorrow:</strong> {{eventDate}}</p>
                            <p><strong>Time:</strong> {{eventTime}}</p>
                            <p><strong>Location:</strong> {{eventLocation}}</p>
                        </div>
                        <h3>Reminders:</h3>
                        <ul>
                            <li>Set your alarm for the event</li>
                            <li>Plan your route to the venue</li>
                            <li>Bring any required materials</li>
                            <li>Charge your devices for photos/notes</li>
                        </ul>
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="{{eventUrl}}" style="background: #ff6b6b; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px;">View Event Details</a>
                        </div>
                    </div>
                    <div style="background: #1e1e2c; color: white; padding: 20px; text-align: center;">
                        <p>&copy; 2026 College Event Management System. All rights reserved.</p>
                    </div>
                </div>
            `
        });

        this.emailTemplates.set('waiting_list_promotion', {
            subject: '🎉 Great News! You\'ve been promoted from waiting list',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background: linear-gradient(135deg, #4cc9f0, #4361ee); color: white; padding: 30px; text-align: center;">
                        <h1>🎉 Congratulations!</h1>
                        <p>You've been promoted from the waiting list</p>
                    </div>
                    <div style="padding: 30px; background: #f8f9fa;">
                        <h2>Good News!</h2>
                        <p>A spot has opened up for <strong>{{eventTitle}}</strong> and you've been promoted from the waiting list!</p>
                        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
                            <h3>{{eventTitle}}</h3>
                            <p><strong>Date:</strong> {{eventDate}}</p>
                            <p><strong>Time:</strong> {{eventTime}}</p>
                            <p><strong>Location:</strong> {{eventLocation}}</p>
                        </div>
                        <h3>Important:</h3>
                        <ul>
                            <li>Your spot is now confirmed</li>
                            <li>Please confirm your attendance</li>
                            <li>Let us know if you can't make it</li>
                        </ul>
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="{{confirmUrl}}" style="background: #4cc9f0; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px;">Confirm Attendance</a>
                        </div>
                    </div>
                    <div style="background: #1e1e2c; color: white; padding: 20px; text-align: center;">
                        <p>&copy; 2026 College Event Management System. All rights reserved.</p>
                    </div>
                </div>
            `
        });

        // SMS Templates
        this.smsTemplates.set('event_reminder', {
            text: 'Reminder: {{eventTitle}} is tomorrow at {{eventTime}} in {{eventLocation}}. Don\'t miss it! - College Events'
        });

        this.smsTemplates.set('event_cancellation', {
            text: 'Event {{eventTitle}} has been cancelled. We apologize for the inconvenience. - College Events'
        });

        this.smsTemplates.set('registration_confirmation', {
            text: 'You\'re registered for {{eventTitle}} on {{eventDate}}. See you there! - College Events'
        });

        // Push Notification Templates
        this.pushTemplates.set('new_event', {
            title: 'New Event Available',
            body: '{{eventTitle}} - {{eventCategory}} event on {{eventDate}}',
            icon: '/icons/event-icon.png',
            badge: '/icons/badge.png'
        });

        this.pushTemplates.set('event_reminder', {
            title: 'Event Tomorrow',
            body: '{{eventTitle}} starts tomorrow at {{eventTime}}',
            icon: '/icons/reminder-icon.png',
            badge: '/icons/badge.png'
        });
    }

    async sendEmail(templateId, recipient, data) {
        try {
            const template = this.emailTemplates.get(templateId);
            if (!template) {
                return { success: false, error: "Email template not found" };
            }

            // Process template variables
            const processedSubject = this.processTemplate(template.subject, data);
            const processedHtml = this.processTemplate(template.html, data);

            // Create email record
            const emailRecord = {
                id: `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                templateId: templateId,
                recipient: recipient,
                subject: processedSubject,
                html: processedHtml,
                status: 'pending',
                createdAt: new Date().toISOString(),
                sentAt: null,
                error: null
            };

            // Save to database
            await window.addDoc(window.collection(this.db, "emails"), emailRecord);

            // Call Firebase function to send email
            try {
                const response = await fetch('https://us-central1-college-event-management-e52ce.cloudfunctions.net/sendEmail', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        to: recipient,
                        subject: processedSubject,
                        html: processedHtml
                    })
                });

                if (response.ok) {
                    // Update email record as sent
                    await this.updateEmailStatus(emailRecord.id, 'sent');
                    return { success: true, message: "Email sent successfully" };
                } else {
                    throw new Error('Email sending failed');
                }

            } catch (error) {
                await this.updateEmailStatus(emailRecord.id, 'failed', error.message);
                return { success: false, error: error.message };
            }

        } catch (error) {
            console.error("Error sending email:", error);
            return { success: false, error: error.message };
        }
    }

    async sendSMS(templateId, recipient, data) {
        try {
            const template = this.smsTemplates.get(templateId);
            if (!template) {
                return { success: false, error: "SMS template not found" };
            }

            // Process template variables
            const processedText = this.processTemplate(template.text, data);

            // Create SMS record
            const smsRecord = {
                id: `sms_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                templateId: templateId,
                recipient: recipient,
                text: processedText,
                status: 'pending',
                createdAt: new Date().toISOString(),
                sentAt: null,
                error: null
            };

            // Save to database
            await window.addDoc(window.collection(this.db, "sms"), smsRecord);

            // Call Firebase function to send SMS
            try {
                const response = await fetch('https://us-central1-college-event-management-e52ce.cloudfunctions.net/sendSMS', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        to: recipient,
                        message: processedText
                    })
                });

                if (response.ok) {
                    await this.updateSMSStatus(smsRecord.id, 'sent');
                    return { success: true, message: "SMS sent successfully" };
                } else {
                    throw new Error('SMS sending failed');
                }

            } catch (error) {
                await this.updateSMSStatus(smsRecord.id, 'failed', error.message);
                return { success: false, error: error.message };
            }

        } catch (error) {
            console.error("Error sending SMS:", error);
            return { success: false, error: error.message };
        }
    }

    async sendPushNotification(templateId, recipient, data) {
        try {
            const template = this.pushTemplates.get(templateId);
            if (!template) {
                return { success: false, error: "Push notification template not found" };
            }

            // Process template variables
            const processedTitle = this.processTemplate(template.title, data);
            const processedBody = this.processTemplate(template.body, data);

            // Get user's FCM token
            const userToken = await this.getUserFCMToken(recipient);
            if (!userToken) {
                return { success: false, error: "User FCM token not found" };
            }

            // Create push notification record
            const pushRecord = {
                id: `push_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                templateId: templateId,
                recipient: recipient,
                title: processedTitle,
                body: processedBody,
                icon: template.icon,
                badge: template.badge,
                status: 'pending',
                createdAt: new Date().toISOString(),
                sentAt: null,
                error: null
            };

            // Save to database
            await window.addDoc(window.collection(this.db, "push_notifications"), pushRecord);

            // Call Firebase function to send push notification
            try {
                const response = await fetch('https://us-central1-college-event-management-e52ce.cloudfunctions.net/sendPushNotification', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        token: userToken,
                        notification: {
                            title: processedTitle,
                            body: processedBody,
                            icon: template.icon,
                            badge: template.badge,
                            click_action: data.clickAction || '/'
                        },
                        data: data
                    })
                });

                if (response.ok) {
                    await this.updatePushStatus(pushRecord.id, 'sent');
                    return { success: true, message: "Push notification sent successfully" };
                } else {
                    throw new Error('Push notification sending failed');
                }

            } catch (error) {
                await this.updatePushStatus(pushRecord.id, 'failed', error.message);
                return { success: false, error: error.message };
            }

        } catch (error) {
            console.error("Error sending push notification:", error);
            return { success: false, error: error.message };
        }
    }

    async scheduleNotification(type, templateId, recipient, data, scheduledFor) {
        try {
            const scheduledNotification = {
                id: `scheduled_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                type: type, // 'email', 'sms', 'push'
                templateId: templateId,
                recipient: recipient,
                data: data,
                scheduledFor: scheduledFor,
                status: 'scheduled',
                createdAt: new Date().toISOString(),
                sentAt: null,
                error: null
            };

            await window.addDoc(window.collection(this.db, "scheduled_notifications"), scheduledNotification);

            return {
                success: true,
                scheduledNotification: scheduledNotification
            };

        } catch (error) {
            console.error("Error scheduling notification:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async sendBulkNotifications(type, templateId, recipients, data) {
        try {
            const results = [];
            
            for (const recipient of recipients) {
                let result;
                
                switch (type) {
                    case 'email':
                        result = await this.sendEmail(templateId, recipient, data);
                        break;
                    case 'sms':
                        result = await this.sendSMS(templateId, recipient, data);
                        break;
                    case 'push':
                        result = await this.sendPushNotification(templateId, recipient, data);
                        break;
                    default:
                        result = { success: false, error: "Invalid notification type" };
                }
                
                results.push({
                    recipient: recipient,
                    result: result
                });
            }

            return {
                success: true,
                results: results
            };

        } catch (error) {
            console.error("Error sending bulk notifications:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async getUserNotificationPreferences(userId) {
        try {
            const preferencesRef = window.doc(this.db, "notification_preferences", userId);
            const preferencesDoc = await window.getDoc(preferencesRef);
            
            if (preferencesDoc.exists()) {
                return {
                    success: true,
                    preferences: preferencesDoc.data()
                };
            }

            // Return default preferences
            const defaultPreferences = {
                email: true,
                sms: false,
                push: true,
                eventReminders: true,
                eventUpdates: true,
                registrationConfirmations: true,
                waitingListUpdates: true,
                systemNotifications: true
            };

            await window.setDoc(preferencesRef, defaultPreferences);
            
            return {
                success: true,
                preferences: defaultPreferences
            };

        } catch (error) {
            console.error("Error getting notification preferences:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async updateUserNotificationPreferences(userId, preferences) {
        try {
            const preferencesRef = window.doc(this.db, "notification_preferences", userId);
            await window.updateDoc(preferencesRef, {
                ...preferences,
                updatedAt: new Date().toISOString()
            });

            return {
                success: true,
                message: "Notification preferences updated successfully"
            };

        } catch (error) {
            console.error("Error updating notification preferences:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async getNotificationHistory(userId, limit = 50) {
        try {
            const notifications = [];
            
            // Get email notifications
            const emailQuery = window.query(
                window.collection(this.db, "emails"),
                window.where("recipient", "==", userId),
                window.orderBy("createdAt", "desc"),
                window.limit(limit)
            );
            const emailSnapshot = await window.getDocs(emailQuery);
            
            emailSnapshot.forEach(doc => {
                notifications.push({
                    id: doc.id,
                    type: 'email',
                    ...doc.data()
                });
            });

            // Get SMS notifications
            const smsQuery = window.query(
                window.collection(this.db, "sms"),
                window.where("recipient", "==", userId),
                window.orderBy("createdAt", "desc"),
                window.limit(limit)
            );
            const smsSnapshot = await window.getDocs(smsQuery);
            
            smsSnapshot.forEach(doc => {
                notifications.push({
                    id: doc.id,
                    type: 'sms',
                    ...doc.data()
                });
            });

            // Get push notifications
            const pushQuery = window.query(
                window.collection(this.db, "push_notifications"),
                window.where("recipient", "==", userId),
                window.orderBy("createdAt", "desc"),
                window.limit(limit)
            );
            const pushSnapshot = await window.getDocs(pushQuery);
            
            pushSnapshot.forEach(doc => {
                notifications.push({
                    id: doc.id,
                    type: 'push',
                    ...doc.data()
                });
            });

            // Sort by date
            notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

            return {
                success: true,
                notifications: notifications.slice(0, limit)
            };

        } catch (error) {
            console.error("Error getting notification history:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Helper methods
    processTemplate(template, data) {
        let processed = template;
        
        Object.keys(data).forEach(key => {
            const regex = new RegExp(`{{${key}}}`, 'g');
            processed = processed.replace(regex, data[key]);
        });
        
        return processed;
    }

    async updateEmailStatus(emailId, status, error = null) {
        try {
            const emailRef = window.doc(this.db, "emails", emailId);
            const updateData = {
                status: status,
                updatedAt: new Date().toISOString()
            };
            
            if (status === 'sent') {
                updateData.sentAt = new Date().toISOString();
            }
            
            if (error) {
                updateData.error = error;
            }
            
            await window.updateDoc(emailRef, updateData);
        } catch (error) {
            console.error("Error updating email status:", error);
        }
    }

    async updateSMSStatus(smsId, status, error = null) {
        try {
            const smsRef = window.doc(this.db, "sms", smsId);
            const updateData = {
                status: status,
                updatedAt: new Date().toISOString()
            };
            
            if (status === 'sent') {
                updateData.sentAt = new Date().toISOString();
            }
            
            if (error) {
                updateData.error = error;
            }
            
            await window.updateDoc(smsRef, updateData);
        } catch (error) {
            console.error("Error updating SMS status:", error);
        }
    }

    async updatePushStatus(pushId, status, error = null) {
        try {
            const pushRef = window.doc(this.db, "push_notifications", pushId);
            const updateData = {
                status: status,
                updatedAt: new Date().toISOString()
            };
            
            if (status === 'sent') {
                updateData.sentAt = new Date().toISOString();
            }
            
            if (error) {
                updateData.error = error;
            }
            
            await window.updateDoc(pushRef, updateData);
        } catch (error) {
            console.error("Error updating push status:", error);
        }
    }

    async getUserFCMToken(userId) {
        try {
            const userRef = window.doc(this.db, "users", userId);
            const userDoc = await window.getDoc(userRef);
            
            if (userDoc.exists()) {
                return userDoc.data().fcmToken || null;
            }
            
            return null;
        } catch (error) {
            console.error("Error getting user FCM token:", error);
            return null;
        }
    }

    // Public convenience methods
    async sendWelcomeEmail(userEmail, userName, loginUrl) {
        return await this.sendEmail('welcome', userEmail, {
            userName: userName,
            loginUrl: loginUrl
        });
    }

    async sendEventRegistrationConfirmation(userEmail, eventData) {
        return await this.sendEmail('event_registration', userEmail, {
            eventTitle: eventData.title,
            eventDate: eventData.date,
            eventTime: eventData.time,
            eventLocation: eventData.location,
            eventCategory: eventData.category,
            eventUrl: `${window.location.origin}/event/${eventData.id}`
        });
    }

    async sendEventReminder(userEmail, eventData) {
        return await this.sendEmail('event_reminder', userEmail, {
            eventTitle: eventData.title,
            eventDate: eventData.date,
            eventTime: eventData.time,
            eventLocation: eventData.location,
            eventUrl: `${window.location.origin}/event/${eventData.id}`
        });
    }

    async sendWaitingListPromotion(userEmail, eventData) {
        return await this.sendEmail('waiting_list_promotion', userEmail, {
            eventTitle: eventData.title,
            eventDate: eventData.date,
            eventTime: eventData.time,
            eventLocation: eventData.location,
            confirmUrl: `${window.location.origin}/confirm-registration/${eventData.id}`
        });
    }

    async sendEventReminderSMS(userPhone, eventData) {
        return await this.sendSMS('event_reminder', userPhone, {
            eventTitle: eventData.title,
            eventTime: eventData.time,
            eventLocation: eventData.location
        });
    }
}

// Create global instance
window.advancedNotificationService = new AdvancedNotificationService();

console.log("Advanced Notification Service loaded");
