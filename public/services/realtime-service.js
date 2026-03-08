// Real-time Notifications Service
// Handles live updates, WebSocket connections, and real-time messaging

class RealtimeService {
    constructor() {
        this.db = null;
        this.auth = null;
        this.messaging = null;
        this.listeners = new Map();
        this.isConnected = false;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.initializeServices();
    }

    initializeServices() {
        const checkFirebase = () => {
            if (window.firebase && window.firebase.db && window.firebase.auth) {
                this.db = window.firebase.db;
                this.auth = window.firebase.auth();
                this.setupMessaging();
                console.log("Realtime Service initialized");
            } else {
                setTimeout(checkFirebase, 100);
            }
        };
        checkFirebase();
    }

    async setupMessaging() {
        try {
            // Initialize Firebase Cloud Messaging
            if ('Notification' in window && 'serviceWorker' in navigator) {
                this.messaging = window.firebase.messaging;
                
                // Request permission for notifications
                const permission = await Notification.requestPermission();
                
                if (permission === 'granted') {
                    console.log('Notification permission granted');
                    
                    // Get FCM token
                    const token = await this.messaging.getToken();
                    await this.saveFCMToken(token);
                    
                    // Handle token refresh
                    this.messaging.onTokenRefresh(async (newToken) => {
                        await this.saveFCMToken(newToken);
                    });
                    
                    // Handle incoming messages
                    this.messaging.onMessage((payload) => {
                        this.handleIncomingMessage(payload);
                    });
                    
                } else {
                    console.log('Notification permission denied');
                }
            }
        } catch (error) {
            console.error("Error setting up messaging:", error);
        }
    }

    async saveFCMToken(token) {
        try {
            const currentUser = this.auth.currentUser;
            if (!currentUser) return;

            const userRef = window.doc(this.db, "users", currentUser.uid);
            await window.updateDoc(userRef, {
                fcmToken: token,
                tokenUpdatedAt: new Date().toISOString()
            });

            console.log('FCM token saved successfully');
        } catch (error) {
            console.error("Error saving FCM token:", error);
        }
    }

    handleIncomingMessage(payload) {
        try {
            const notification = payload.notification;
            const data = payload.data;

            // Show browser notification
            if (notification) {
                new Notification(notification.title, {
                    body: notification.body,
                    icon: notification.icon,
                    badge: notification.badge,
                    data: data
                });
            }

            // Trigger custom event
            const event = new CustomEvent('realtimeMessage', {
                detail: {
                    notification: notification,
                    data: data,
                    timestamp: new Date().toISOString()
                }
            });
            window.dispatchEvent(event);

            // Update UI based on message type
            if (data && data.type) {
                this.handleRealtimeUpdate(data.type, data);
            }

        } catch (error) {
            console.error("Error handling incoming message:", error);
        }
    }

    handleRealtimeUpdate(type, data) {
        switch (type) {
            case 'new_event':
                this.onNewEvent(data);
                break;
            case 'event_update':
                this.onEventUpdate(data);
                break;
            case 'event_cancellation':
                this.onEventCancellation(data);
                break;
            case 'registration_confirmation':
                this.onRegistrationConfirmation(data);
                break;
            case 'waiting_list_update':
                this.onWaitingListUpdate(data);
                break;
            case 'event_reminder':
                this.onEventReminder(data);
                break;
            case 'user_message':
                this.onUserMessage(data);
                break;
            case 'system_notification':
                this.onSystemNotification(data);
                break;
            default:
                console.log('Unknown realtime message type:', type);
        }
    }

    // Real-time listeners
    listenToEvents(callback) {
        if (!this.db) return;

        const unsubscribe = window.onSnapshot(
            window.query(
                window.collection(this.db, "events"),
                window.where("status", "==", "approved")
            ),
            (snapshot) => {
                const changes = snapshot.docChanges();
                changes.forEach(change => {
                    if (change.type === 'added') {
                        callback({
                            type: 'event_added',
                            event: { id: change.doc.id, ...change.doc.data() }
                        });
                    } else if (change.type === 'modified') {
                        callback({
                            type: 'event_modified',
                            event: { id: change.doc.id, ...change.doc.data() }
                        });
                    } else if (change.type === 'removed') {
                        callback({
                            type: 'event_removed',
                            eventId: change.doc.id
                        });
                    }
                });
            },
            (error) => {
                console.error("Error listening to events:", error);
            }
        );

        this.listeners.set('events', unsubscribe);
    }

    listenToUserRegistrations(userId, callback) {
        if (!this.db) return;

        const unsubscribe = window.onSnapshot(
            window.query(
                window.collection(this.db, "registrations"),
                window.where("userId", "==", userId)
            ),
            (snapshot) => {
                const changes = snapshot.docChanges();
                changes.forEach(change => {
                    if (change.type === 'added') {
                        callback({
                            type: 'registration_added',
                            registration: { id: change.doc.id, ...change.doc.data() }
                        });
                    } else if (change.type === 'modified') {
                        callback({
                            type: 'registration_modified',
                            registration: { id: change.doc.id, ...change.doc.data() }
                        });
                    }
                });
            },
            (error) => {
                console.error("Error listening to user registrations:", error);
            }
        );

        this.listeners.set(`registrations_${userId}`, unsubscribe);
    }

    listenToEventRegistrations(eventId, callback) {
        if (!this.db) return;

        const unsubscribe = window.onSnapshot(
            window.query(
                window.collection(this.db, "registrations"),
                window.where("eventId", "==", eventId)
            ),
            (snapshot) => {
                const count = snapshot.size;
                callback({
                    type: 'registration_count_update',
                    eventId: eventId,
                    count: count
                });
            },
            (error) => {
                console.error("Error listening to event registrations:", error);
            }
        );

        this.listeners.set(`event_registrations_${eventId}`, unsubscribe);
    }

    listenToNotifications(userId, callback) {
        if (!this.db) return;

        const unsubscribe = window.onSnapshot(
            window.query(
                window.collection(this.db, "notifications"),
                window.where("userId", "==", userId),
                window.where("read", "==", false),
                window.orderBy("createdAt", "desc")
            ),
            (snapshot) => {
                const changes = snapshot.docChanges();
                changes.forEach(change => {
                    if (change.type === 'added') {
                        callback({
                            type: 'new_notification',
                            notification: { id: change.doc.id, ...change.doc.data() }
                        });
                    }
                });
            },
            (error) => {
                console.error("Error listening to notifications:", error);
            }
        );

        this.listeners.set(`notifications_${userId}`, unsubscribe);
    }

    listenToMessages(chatId, callback) {
        if (!this.db) return;

        const unsubscribe = window.onSnapshot(
            window.query(
                window.collection(this.db, "messages"),
                window.where("chatId", "==", chatId),
                window.orderBy("createdAt", "asc")
            ),
            (snapshot) => {
                const changes = snapshot.docChanges();
                changes.forEach(change => {
                    if (change.type === 'added') {
                        callback({
                            type: 'new_message',
                            message: { id: change.doc.id, ...change.doc.data() }
                        });
                    }
                });
            },
            (error) => {
                console.error("Error listening to messages:", error);
            }
        );

        this.listeners.set(`messages_${chatId}`, unsubscribe);
    }

    // Stop listening
    stopListening(listenerKey) {
        const unsubscribe = this.listeners.get(listenerKey);
        if (unsubscribe) {
            unsubscribe();
            this.listeners.delete(listenerKey);
        }
    }

    stopAllListeners() {
        this.listeners.forEach((unsubscribe, key) => {
            unsubscribe();
        });
        this.listeners.clear();
    }

    // Event handlers
    onNewEvent(data) {
        console.log('New event:', data);
        
        // Show toast notification
        if (window.showToast) {
            window.showToast(`New event: ${data.title}`, 'info');
        }

        // Update event list if on events page
        this.updateEventList(data);
    }

    onEventUpdate(data) {
        console.log('Event updated:', data);
        
        // Show toast notification
        if (window.showToast) {
            window.showToast(`Event updated: ${data.title}`, 'info');
        }

        // Update event details if on event page
        this.updateEventDetails(data);
    }

    onEventCancellation(data) {
        console.log('Event cancelled:', data);
        
        // Show toast notification
        if (window.showToast) {
            window.showToast(`Event cancelled: ${data.title}`, 'warning');
        }

        // Remove event from list
        this.removeEventFromList(data.eventId);
    }

    onRegistrationConfirmation(data) {
        console.log('Registration confirmed:', data);
        
        // Show toast notification
        if (window.showToast) {
            window.showToast('Registration confirmed!', 'success');
        }

        // Update registration status
        this.updateRegistrationStatus(data);
    }

    onWaitingListUpdate(data) {
        console.log('Waiting list updated:', data);
        
        // Show toast notification
        if (window.showToast) {
            window.showToast(data.message, 'info');
        }

        // Update waiting list position
        this.updateWaitingListPosition(data);
    }

    onEventReminder(data) {
        console.log('Event reminder:', data);
        
        // Show toast notification
        if (window.showToast) {
            window.showToast(`Reminder: ${data.title} is tomorrow!`, 'warning');
        }
    }

    onUserMessage(data) {
        console.log('User message:', data);
        
        // Show toast notification
        if (window.showToast) {
            window.showToast(`New message from ${data.senderName}`, 'info');
        }

        // Update chat interface
        this.updateChatInterface(data);
    }

    onSystemNotification(data) {
        console.log('System notification:', data);
        
        // Show toast notification
        if (window.showToast) {
            window.showToast(data.message, data.type || 'info');
        }
    }

    // UI update methods
    updateEventList(eventData) {
        // Update event list if on events page
        const eventsContainer = document.getElementById('upcomingEventsContainer');
        if (eventsContainer) {
            // This would integrate with your event display logic
            console.log('Updating event list with new event:', eventData);
        }
    }

    updateEventDetails(eventData) {
        // Update event details if on event page
        const eventDetailsContainer = document.getElementById('eventDetailsContent');
        if (eventDetailsContainer) {
            // This would integrate with your event details display logic
            console.log('Updating event details:', eventData);
        }
    }

    removeEventFromList(eventId) {
        // Remove event from list if cancelled
        const eventElement = document.querySelector(`[data-event-id="${eventId}"]`);
        if (eventElement) {
            eventElement.remove();
        }
    }

    updateRegistrationStatus(data) {
        // Update registration status in UI
        const registrationElements = document.querySelectorAll(`[data-registration-id="${data.registrationId}"]`);
        registrationElements.forEach(element => {
            element.setAttribute('data-status', data.status);
        });
    }

    updateWaitingListPosition(data) {
        // Update waiting list position in UI
        const waitingListElements = document.querySelectorAll(`[data-event-id="${data.eventId}"] .waiting-list-position`);
        waitingListElements.forEach(element => {
            element.textContent = `Position: ${data.position}`;
        });
    }

    updateChatInterface(data) {
        // Update chat interface with new message
        const chatContainer = document.getElementById(`chat-messages-${data.chatId}`);
        if (chatContainer) {
            // This would integrate with your chat display logic
            console.log('Updating chat interface:', data);
        }
    }

    // Connection management
    async connect() {
        try {
            if (this.isConnected) return;

            // Start all listeners
            this.startDefaultListeners();
            
            this.isConnected = true;
            this.reconnectAttempts = 0;
            
            console.log('Realtime service connected');
            
            // Show connection status
            this.updateConnectionStatus('connected');

        } catch (error) {
            console.error("Error connecting realtime service:", error);
            this.handleConnectionError(error);
        }
    }

    disconnect() {
        this.stopAllListeners();
        this.isConnected = false;
        
        console.log('Realtime service disconnected');
        
        // Update connection status
        this.updateConnectionStatus('disconnected');
    }

    startDefaultListeners() {
        const currentUser = this.auth.currentUser;
        if (!currentUser) return;

        // Listen to events
        this.listenToEvents((data) => {
            console.log('Realtime event update:', data);
        });

        // Listen to user registrations
        this.listenToUserRegistrations(currentUser.uid, (data) => {
            console.log('Realtime registration update:', data);
        });

        // Listen to notifications
        this.listenToNotifications(currentUser.uid, (data) => {
            console.log('Realtime notification:', data);
        });
    }

    handleConnectionError(error) {
        console.error("Connection error:", error);
        this.isConnected = false;
        
        // Update connection status
        this.updateConnectionStatus('error');
        
        // Attempt reconnection
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            const delay = Math.pow(2, this.reconnectAttempts) * 1000; // Exponential backoff
            
            console.log(`Attempting reconnection in ${delay}ms...`);
            
            setTimeout(() => {
                this.connect();
            }, delay);
        } else {
            console.error('Max reconnection attempts reached');
            this.updateConnectionStatus('failed');
        }
    }

    updateConnectionStatus(status) {
        const statusElement = document.getElementById('connection-status');
        if (statusElement) {
            statusElement.className = `connection-status ${status}`;
            statusElement.textContent = status;
        }

        // Update connection indicator in navbar
        const navbarIndicator = document.getElementById('realtime-indicator');
        if (navbarIndicator) {
            navbarIndicator.className = `realtime-indicator ${status}`;
        }
    }

    // WebSocket alternative (if Firebase Realtime Database is not available)
    setupWebSocket() {
        try {
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            const wsUrl = `${protocol}//${window.location.host}/ws`;
            
            this.ws = new WebSocket(wsUrl);
            
            this.ws.onopen = () => {
                console.log('WebSocket connected');
                this.isConnected = true;
                this.updateConnectionStatus('connected');
            };
            
            this.ws.onmessage = (event) => {
                const data = JSON.parse(event.data);
                this.handleIncomingMessage(data);
            };
            
            this.ws.onclose = () => {
                console.log('WebSocket disconnected');
                this.isConnected = false;
                this.updateConnectionStatus('disconnected');
                this.attemptWebSocketReconnect();
            };
            
            this.ws.onerror = (error) => {
                console.error('WebSocket error:', error);
                this.handleConnectionError(error);
            };
            
        } catch (error) {
            console.error("Error setting up WebSocket:", error);
        }
    }

    attemptWebSocketReconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            const delay = Math.pow(2, this.reconnectAttempts) * 1000;
            
            console.log(`Attempting WebSocket reconnection in ${delay}ms...`);
            
            setTimeout(() => {
                this.setupWebSocket();
            }, delay);
        }
    }

    // Message sending
    async sendMessage(chatId, message, senderId) {
        try {
            const messageData = {
                chatId: chatId,
                senderId: senderId,
                text: message,
                createdAt: new Date().toISOString(),
                type: 'text',
                read: false
            };

            await window.addDoc(window.collection(this.db, "messages"), messageData);

            return {
                success: true,
                message: "Message sent successfully"
            };

        } catch (error) {
            console.error("Error sending message:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async markMessageAsRead(messageId) {
        try {
            const messageRef = window.doc(this.db, "messages", messageId);
            await window.updateDoc(messageRef, {
                read: true,
                readAt: new Date().toISOString()
            });

            return {
                success: true
            };

        } catch (error) {
            console.error("Error marking message as read:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async markNotificationAsRead(notificationId) {
        try {
            const notificationRef = window.doc(this.db, "notifications", notificationId);
            await window.updateDoc(notificationRef, {
                read: true,
                readAt: new Date().toISOString()
            });

            return {
                success: true
            };

        } catch (error) {
            console.error("Error marking notification as read:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Presence tracking
    async setUserOnline(userId) {
        try {
            const presenceRef = window.doc(this.db, "presence", userId);
            await window.setDoc(presenceRef, {
                userId: userId,
                status: 'online',
                lastSeen: new Date().toISOString()
            });

        } catch (error) {
            console.error("Error setting user online:", error);
        }
    }

    async setUserOffline(userId) {
        try {
            const presenceRef = window.doc(this.db, "presence", userId);
            await window.updateDoc(presenceRef, {
                status: 'offline',
                lastSeen: new Date().toISOString()
            });

        } catch (error) {
            console.error("Error setting user offline:", error);
        }
    }

    listenToUserPresence(userId, callback) {
        if (!this.db) return;

        const unsubscribe = window.onSnapshot(
            window.doc(this.db, "presence", userId),
            (doc) => {
                if (doc.exists()) {
                    callback({
                        type: 'presence_update',
                        userId: userId,
                        presence: doc.data()
                    });
                }
            },
            (error) => {
                console.error("Error listening to user presence:", error);
            }
        );

        this.listeners.set(`presence_${userId}`, unsubscribe);
    }
}

// Create global instance
window.realtimeService = new RealtimeService();

console.log("Realtime Service loaded");
