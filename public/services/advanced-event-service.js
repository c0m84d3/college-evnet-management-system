// Advanced Event Management Service
// Handles event creation, capacity limits, waiting lists, and approval workflows

class AdvancedEventService {
    constructor() {
        this.db = null;
        this.initializeServices();
    }

    initializeServices() {
        const checkFirebase = () => {
            if (window.firebase && window.firebase.firestore) {
                this.db = window.firebase.firestore();
                console.log("Advanced Event Service initialized");
            } else {
                setTimeout(checkFirebase, 100);
            }
        };
        checkFirebase();
    }

    async createEvent(eventData, createdBy) {
        try {
            // Validate event data
            const validation = this.validateEventData(eventData);
            if (!validation.isValid) {
                return { success: false, errors: validation.errors };
            }

            // Check for scheduling conflicts
            const conflicts = await this.checkSchedulingConflicts(eventData);
            if (conflicts.length > 0) {
                return { 
                    success: false, 
                    error: "Scheduling conflict detected",
                    conflicts: conflicts 
                };
            }

            // Create event object
            const event = {
                ...eventData,
                id: window.doc(window.collection(this.db, "events")).id,
                createdBy: createdBy,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                status: this.getInitialStatus(createdBy),
                currentRegistrations: 0,
                maxCapacity: eventData.maxCapacity || 100,
                isWaitingListEnabled: eventData.isWaitingListEnabled !== false,
                waitingList: [],
                tags: eventData.tags || [],
                requirements: eventData.requirements || [],
                resources: eventData.resources || [],
                approvalRequired: this.needsApproval(createdBy),
                approvedBy: null,
                approvedAt: null,
                isFeatured: false,
                viewCount: 0,
                registrationCount: 0,
                cancelledAt: null,
                cancellationReason: null,
                rescheduledFrom: null,
                feedbackEnabled: true,
                certificateEnabled: true,
                attendanceTracking: true
            };

            // Add event to database
            await window.addDoc(window.collection(this.db, "events"), event);

            // Send notifications to relevant users
            await this.notifyEventCreation(event);

            return {
                success: true,
                event: event,
                message: "Event created successfully!"
            };

        } catch (error) {
            console.error("Error creating event:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async updateEvent(eventId, updateData, updatedBy) {
        try {
            const eventRef = window.doc(this.db, "events", eventId);
            const eventDoc = await window.getDoc(eventRef);

            if (!eventDoc.exists()) {
                return { success: false, error: "Event not found" };
            }

            const eventData = eventDoc.data();

            // Check permissions
            if (!this.canEditEvent(eventData, updatedBy)) {
                return { success: false, error: "Permission denied" };
            }

            // Validate update data
            const validation = this.validateEventData(updateData);
            if (!validation.isValid) {
                return { success: false, errors: validation.errors };
            }

            // Check for scheduling conflicts if date/time changed
            if (updateData.date || updateData.time) {
                const updatedEvent = { ...eventData, ...updateData };
                const conflicts = await this.checkSchedulingConflicts(updatedEvent, eventId);
                if (conflicts.length > 0) {
                    return { 
                        success: false, 
                        error: "Scheduling conflict detected",
                        conflicts: conflicts 
                    };
                }
            }

            // Update event
            const updatedEvent = {
                ...updateData,
                updatedAt: new Date().toISOString(),
                updatedBy: updatedBy
            };

            await window.updateDoc(eventRef, updatedEvent);

            // Notify about event update
            await this.notifyEventUpdate(eventId, updateData);

            return {
                success: true,
                message: "Event updated successfully!"
            };

        } catch (error) {
            console.error("Error updating event:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async registerForEvent(eventId, registrationData) {
        try {
            const eventRef = window.doc(this.db, "events", eventId);
            const eventDoc = await window.getDoc(eventRef);

            if (!eventDoc.exists()) {
                return { success: false, error: "Event not found" };
            }

            const event = eventDoc.data();

            // Check if registration is still open
            if (!this.isRegistrationOpen(event)) {
                return { success: false, error: "Registration is closed for this event" };
            }

            // Check if user is already registered
            const existingRegistration = await this.checkExistingRegistration(eventId, registrationData.userId);
            if (existingRegistration) {
                return { success: false, error: "Already registered for this event" };
            }

            // Check capacity
            const currentRegistrations = await this.getCurrentRegistrationCount(eventId);
            
            let registrationStatus = 'confirmed';
            let positionInWaitingList = null;

            if (currentRegistrations >= event.maxCapacity) {
                if (!event.isWaitingListEnabled) {
                    return { success: false, error: "Event is full and waiting list is not enabled" };
                }
                registrationStatus = 'waiting_list';
                positionInWaitingList = await this.getWaitingListPosition(eventId);
            }

            // Create registration
            const registration = {
                eventId: eventId,
                userId: registrationData.userId,
                email: registrationData.email,
                name: registrationData.name,
                phone: registrationData.phone,
                department: registrationData.department,
                year: registrationData.year,
                rollNumber: registrationData.rollNumber,
                status: registrationStatus,
                positionInWaitingList: positionInWaitingList,
                registeredAt: new Date().toISOString(),
                checkedIn: false,
                checkedInAt: null,
                attended: false,
                certificateIssued: false,
                feedbackSubmitted: false,
                specialRequirements: registrationData.specialRequirements || '',
                emergencyContact: registrationData.emergencyContact || {}
            };

            await window.addDoc(window.collection(this.db, "registrations"), registration);

            // Update event registration count
            await this.updateRegistrationCount(eventId);

            // Send confirmation notification
            await this.sendRegistrationConfirmation(event, registration);

            // If on waiting list, notify about position
            if (registrationStatus === 'waiting_list') {
                await this.notifyWaitingListPosition(event, registration);
            }

            return {
                success: true,
                registration: registration,
                message: registrationStatus === 'confirmed' 
                    ? "Registration successful!" 
                    : `Added to waiting list. Position: ${positionInWaitingList}`
            };

        } catch (error) {
            console.error("Error registering for event:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async cancelRegistration(eventId, userId) {
        try {
            const registrationsRef = window.collection(this.db, "registrations");
            const query = window.query(
                registrationsRef,
                window.where("eventId", "==", eventId),
                window.where("userId", "==", userId)
            );
            const snapshot = await window.getDocs(query);

            if (snapshot.empty) {
                return { success: false, error: "Registration not found" };
            }

            const registration = snapshot.docs[0].data();
            const registrationRef = snapshot.docs[0].ref;

            // Cancel registration
            await window.updateDoc(registrationRef, {
                status: 'cancelled',
                cancelledAt: new Date().toISOString()
            });

            // Update event registration count
            await this.updateRegistrationCount(eventId);

            // If user was on waiting list, promote next person
            if (registration.status === 'waiting_list') {
                await this.promoteFromWaitingList(eventId);
            } else if (registration.status === 'confirmed') {
                // Promote first person from waiting list
                await this.promoteFromWaitingList(eventId);
            }

            // Send cancellation notification
            await this.sendCancellationNotification(eventId, userId);

            return {
                success: true,
                message: "Registration cancelled successfully"
            };

        } catch (error) {
            console.error("Error cancelling registration:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async promoteFromWaitingList(eventId) {
        try {
            const registrationsRef = window.collection(this.db, "registrations");
            const query = window.query(
                registrationsRef,
                window.where("eventId", "==", eventId),
                window.where("status", "==", "waiting_list"),
                window.orderBy("positionInWaitingList"),
                window.limit(1)
            );
            const snapshot = await window.getDocs(query);

            if (!snapshot.empty) {
                const waitingRegistration = snapshot.docs[0];
                const waitingRegistrationRef = waitingRegistration.ref;

                // Promote to confirmed
                await window.updateDoc(waitingRegistrationRef, {
                    status: 'confirmed',
                    positionInWaitingList: null,
                    promotedAt: new Date().toISOString()
                });

                // Send promotion notification
                const eventData = await this.getEventById(eventId);
                const registrationData = waitingRegistration.data();
                await this.sendPromotionNotification(eventData, registrationData);

                return true;
            }

            return false;

        } catch (error) {
            console.error("Error promoting from waiting list:", error);
            return false;
        }
    }

    async checkInUser(eventId, userId, checkInMethod = 'manual') {
        try {
            const registrationsRef = window.collection(this.db, "registrations");
            const query = window.query(
                registrationsRef,
                window.where("eventId", "==", eventId),
                window.where("userId", "==", userId),
                window.where("status", "==", "confirmed")
            );
            const snapshot = await window.getDocs(query);

            if (snapshot.empty) {
                return { success: false, error: "Valid registration not found" };
            }

            const registrationRef = snapshot.docs[0].ref;
            const registration = snapshot.docs[0].data();

            if (registration.checkedIn) {
                return { success: false, error: "Already checked in" };
            }

            // Check in user
            await window.updateDoc(registrationRef, {
                checkedIn: true,
                checkedInAt: new Date().toISOString(),
                checkInMethod: checkInMethod
            });

            // Update attendance tracking
            await this.updateAttendanceTracking(eventId, userId, true);

            return {
                success: true,
                message: "Check-in successful!"
            };

        } catch (error) {
            console.error("Error checking in user:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async generateCertificate(eventId, userId) {
        try {
            const eventData = await this.getEventById(eventId);
            const userData = await window.userRegistrationService.getUserProfile(userId);
            
            if (!eventData || !userData.success) {
                return { success: false, error: "Event or user not found" };
            }

            // Check if user attended and certificate is enabled
            const attendance = await this.checkUserAttendance(eventId, userId);
            if (!attendance || !eventData.certificateEnabled) {
                return { success: false, error: "Certificate not available" };
            }

            // Generate certificate (this would integrate with a certificate generation service)
            const certificate = {
                id: `cert_${eventId}_${userId}_${Date.now()}`,
                eventId: eventId,
                userId: userId,
                eventName: eventData.title,
                userName: userData.profile.displayName,
                department: userData.profile.department,
                date: eventData.date,
                issuedAt: new Date().toISOString(),
                certificateUrl: `https://api.certificate.com/generate/${eventId}/${userId}`,
                verified: false
            };

            // Save certificate
            await window.addDoc(window.collection(this.db, "certificates"), certificate);

            // Update registration
            await this.updateRegistrationCertificate(eventId, userId, certificate.id);

            return {
                success: true,
                certificate: certificate
            };

        } catch (error) {
            console.error("Error generating certificate:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async getEventById(eventId) {
        try {
            const eventRef = window.doc(this.db, "events", eventId);
            const eventDoc = await window.getDoc(eventRef);
            
            if (eventDoc.exists()) {
                return {
                    success: true,
                    event: eventDoc.data()
                };
            }
            
            return { success: false, error: "Event not found" };

        } catch (error) {
            console.error("Error getting event:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async getUpcomingEvents(limit = 10) {
        try {
            const now = new Date();
            const eventsRef = window.collection(this.db, "events");
            const query = window.query(
                eventsRef,
                window.where("date", ">=", now.toISOString()),
                window.where("status", "==", "approved"),
                window.orderBy("date"),
                window.limit(limit)
            );
            const snapshot = await window.getDocs(query);

            const events = [];
            snapshot.forEach(doc => {
                events.push({
                    id: doc.id,
                    ...doc.data()
                });
            });

            return {
                success: true,
                events: events
            };

        } catch (error) {
            console.error("Error getting upcoming events:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async getEventsByCategory(category, limit = 20) {
        try {
            const eventsRef = window.collection(this.db, "events");
            const query = window.query(
                eventsRef,
                window.where("category", "==", category),
                window.where("status", "==", "approved"),
                window.orderBy("date"),
                window.limit(limit)
            );
            const snapshot = await window.getDocs(query);

            const events = [];
            snapshot.forEach(doc => {
                events.push({
                    id: doc.id,
                    ...doc.data()
                });
            });

            return {
                success: true,
                events: events
            };

        } catch (error) {
            console.error("Error getting events by category:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Helper methods
    validateEventData(data) {
        const errors = [];
        const required = ['title', 'description', 'date', 'time', 'location', 'category'];

        required.forEach(field => {
            if (!data[field] || data[field].trim() === '') {
                errors.push(`${field} is required`);
            }
        });

        // Date validation
        if (data.date) {
            const eventDate = new Date(data.date);
            if (eventDate <= new Date()) {
                errors.push('Event date must be in the future');
            }
        }

        // Capacity validation
        if (data.maxCapacity && (data.maxCapacity < 1 || data.maxCapacity > 10000)) {
            errors.push('Capacity must be between 1 and 10000');
        }

        return {
            isValid: errors.length === 0,
            errors: errors
        };
    }

    async checkSchedulingConflicts(eventData, excludeEventId = null) {
        try {
            const conflicts = [];
            const eventDateTime = new Date(`${eventData.date}T${eventData.time}`);
            const eventEndTime = new Date(eventDateTime.getTime() + (eventData.duration || 60) * 60 * 1000);

            let query = window.collection(this.db, "events");
            query = window.query(query, window.where("date", "==", eventData.date));

            if (excludeEventId) {
                // Would need to exclude specific event ID in a real implementation
            }

            const snapshot = await window.getDocs(query);

            snapshot.forEach(doc => {
                const existingEvent = doc.data();
                if (existingEvent.status === 'approved') {
                    const existingEventTime = new Date(`${existingEvent.date}T${existingEvent.time}`);
                    const existingEventEndTime = new Date(existingEventTime.getTime() + (existingEvent.duration || 60) * 60 * 1000);

                    // Check for time overlap
                    if ((eventDateTime < existingEventEndTime) && (eventEndTime > existingEventTime)) {
                        if (existingEvent.location === eventData.location) {
                            conflicts.push({
                                eventId: doc.id,
                                title: existingEvent.title,
                                conflict: 'Same location and time'
                            });
                        }
                    }
                }
            });

            return conflicts;

        } catch (error) {
            console.error("Error checking scheduling conflicts:", error);
            return [];
        }
    }

    getInitialStatus(createdBy) {
        const userRole = window.advancedAuthService?.getCurrentProfile()?.role;
        return userRole === 'admin' ? 'approved' : 'pending';
    }

    needsApproval(createdBy) {
        const userRole = window.advancedAuthService?.getCurrentProfile()?.role;
        return userRole !== 'admin';
    }

    canEditEvent(eventData, userId) {
        if (eventData.createdBy === userId) return true;
        return window.advancedAuthService?.hasPermission('edit_event') || false;
    }

    isRegistrationOpen(event) {
        const now = new Date();
        const registrationDeadline = event.registrationDeadline || new Date(event.date);
        return new Date(registrationDeadline) > now && event.status === 'approved';
    }

    async checkExistingRegistration(eventId, userId) {
        try {
            const registrationsRef = window.collection(this.db, "registrations");
            const query = window.query(
                registrationsRef,
                window.where("eventId", "==", eventId),
                window.where("userId", "==", userId),
                window.where("status", "in", ["confirmed", "waiting_list"])
            );
            const snapshot = await window.getDocs(query);
            return !snapshot.empty;
        } catch (error) {
            return false;
        }
    }

    async getCurrentRegistrationCount(eventId) {
        try {
            const registrationsRef = window.collection(this.db, "registrations");
            const query = window.query(
                registrationsRef,
                window.where("eventId", "==", eventId),
                window.where("status", "==", "confirmed")
            );
            const snapshot = await window.getDocs(query);
            return snapshot.size;
        } catch (error) {
            return 0;
        }
    }

    async getWaitingListPosition(eventId) {
        try {
            const registrationsRef = window.collection(this.db, "registrations");
            const query = window.query(
                registrationsRef,
                window.where("eventId", "==", eventId),
                window.where("status", "==", "waiting_list")
            );
            const snapshot = await window.getDocs(query);
            return snapshot.size + 1;
        } catch (error) {
            return 1;
        }
    }

    async updateRegistrationCount(eventId) {
        try {
            const count = await this.getCurrentRegistrationCount(eventId);
            const eventRef = window.doc(this.db, "events", eventId);
            await window.updateDoc(eventRef, {
                currentRegistrations: count,
                registrationCount: count
            });
        } catch (error) {
            console.error("Error updating registration count:", error);
        }
    }

    async updateAttendanceTracking(eventId, userId, attended) {
        try {
            const attendanceRef = window.doc(this.db, "attendance", `${eventId}_${userId}`);
            const attendanceData = {
                eventId: eventId,
                userId: userId,
                attended: attended,
                timestamp: new Date().toISOString()
            };

            await window.setDoc(attendanceRef, attendanceData);

            // Update registration
            const registrationsRef = window.collection(this.db, "registrations");
            const query = window.query(
                registrationsRef,
                window.where("eventId", "==", eventId),
                window.where("userId", "==", userId)
            );
            const snapshot = await window.getDocs(query);

            if (!snapshot.empty) {
                await window.updateDoc(snapshot.docs[0].ref, {
                    attended: attended
                });
            }

        } catch (error) {
            console.error("Error updating attendance tracking:", error);
        }
    }

    async checkUserAttendance(eventId, userId) {
        try {
            const attendanceRef = window.doc(this.db, "attendance", `${eventId}_${userId}`);
            const attendanceDoc = await window.getDoc(attendanceRef);
            return attendanceDoc.exists() ? attendanceDoc.data().attended : false;
        } catch (error) {
            return false;
        }
    }

    async updateRegistrationCertificate(eventId, userId, certificateId) {
        try {
            const registrationsRef = window.collection(this.db, "registrations");
            const query = window.query(
                registrationsRef,
                window.where("eventId", "==", eventId),
                window.where("userId", "==", userId)
            );
            const snapshot = await window.getDocs(query);

            if (!snapshot.empty) {
                await window.updateDoc(snapshot.docs[0].ref, {
                    certificateIssued: true,
                    certificateId: certificateId
                });
            }
        } catch (error) {
            console.error("Error updating registration certificate:", error);
        }
    }

    // Notification methods (would integrate with notification service)
    async notifyEventCreation(event) {
        console.log("Event creation notification sent:", event.title);
    }

    async notifyEventUpdate(eventId, updateData) {
        console.log("Event update notification sent for event:", eventId);
    }

    async sendRegistrationConfirmation(event, registration) {
        console.log("Registration confirmation sent to:", registration.email);
    }

    async notifyWaitingListPosition(event, registration) {
        console.log("Waiting list notification sent:", registration.email);
    }

    async sendCancellationNotification(eventId, userId) {
        console.log("Cancellation notification sent to user:", userId);
    }

    async sendPromotionNotification(event, registration) {
        console.log("Promotion notification sent to:", registration.email);
    }
}

// Create global instance
window.advancedEventService = new AdvancedEventService();

console.log("Advanced Event Service loaded");
