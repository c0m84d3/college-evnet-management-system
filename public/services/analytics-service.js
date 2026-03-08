// Analytics Service with Charts and Reports
// Provides comprehensive analytics for events, users, and system performance

class AnalyticsService {
    constructor() {
        this.db = null;
        this.chartInstances = new Map();
        this.initializeServices();
    }

    initializeServices() {
        const checkFirebase = () => {
            if (window.firebase && window.firebase.db) {
                this.db = window.firebase.db;
                console.log("Analytics Service initialized");
            } else {
                setTimeout(checkFirebase, 100);
            }
        };
        checkFirebase();
    }

    async getDashboardStats() {
        try {
            const stats = {
                totalEvents: 0,
                upcomingEvents: 0,
                pastEvents: 0,
                totalUsers: 0,
                activeUsers: 0,
                totalRegistrations: 0,
                pendingRegistrations: 0,
                confirmedRegistrations: 0,
                totalAttendance: 0,
                averageAttendance: 0,
                eventCategories: {},
                departmentStats: {},
                monthlyStats: {},
                userGrowth: [],
                eventTrends: [],
                topEvents: [],
                recentActivity: []
            };

            // Get events statistics
            const eventsSnapshot = await window.getDocs(window.collection(this.db, "events"));
            const now = new Date();
            
            eventsSnapshot.forEach(doc => {
                const event = doc.data();
                stats.totalEvents++;
                
                if (new Date(event.date) > now) {
                    stats.upcomingEvents++;
                } else {
                    stats.pastEvents++;
                }

                // Category statistics
                const category = event.category || 'Other';
                stats.eventCategories[category] = (stats.eventCategories[category] || 0) + 1;
            });

            // Get users statistics
            const usersSnapshot = await window.getDocs(window.collection(this.db, "users"));
            const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            
            usersSnapshot.forEach(doc => {
                const user = doc.data();
                stats.totalUsers++;
                
                if (new Date(user.lastLogin) > thirtyDaysAgo) {
                    stats.activeUsers++;
                }

                // Department statistics
                const department = user.department || 'Other';
                stats.departmentStats[department] = (stats.departmentStats[department] || 0) + 1;
            });

            // Get registrations statistics
            const registrationsSnapshot = await window.getDocs(window.collection(this.db, "registrations"));
            
            registrationsSnapshot.forEach(doc => {
                const registration = doc.data();
                stats.totalRegistrations++;
                
                if (registration.status === 'confirmed') {
                    stats.confirmedRegistrations++;
                } else if (registration.status === 'pending') {
                    stats.pendingRegistrations++;
                }
                
                if (registration.attended) {
                    stats.totalAttendance++;
                }
            });

            // Calculate average attendance
            if (stats.pastEvents > 0) {
                stats.averageAttendance = Math.round((stats.totalAttendance / stats.pastEvents) * 100) / 100;
            }

            // Get monthly statistics for the last 6 months
            stats.monthlyStats = await this.getMonthlyStats(6);

            // Get user growth data
            stats.userGrowth = await this.getUserGrowthData(12);

            // Get event trends
            stats.eventTrends = await this.getEventTrends(12);

            // Get top events
            stats.topEvents = await this.getTopEvents(10);

            // Get recent activity
            stats.recentActivity = await this.getRecentActivity(20);

            return {
                success: true,
                stats: stats
            };

        } catch (error) {
            console.error("Error getting dashboard stats:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async getMonthlyStats(months = 6) {
        try {
            const monthlyStats = {};
            const now = new Date();
            
            for (let i = 0; i < months; i++) {
                const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const monthKey = monthDate.toISOString().slice(0, 7); // YYYY-MM format
                
                monthlyStats[monthKey] = {
                    month: monthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
                    events: 0,
                    registrations: 0,
                    users: 0,
                    attendance: 0
                };
            }

            // Get events per month
            const eventsSnapshot = await window.getDocs(window.collection(this.db, "events"));
            eventsSnapshot.forEach(doc => {
                const event = doc.data();
                const eventMonth = new Date(event.date).toISOString().slice(0, 7);
                
                if (monthlyStats[eventMonth]) {
                    monthlyStats[eventMonth].events++;
                }
            });

            // Get registrations per month
            const registrationsSnapshot = await window.getDocs(window.collection(this.db, "registrations"));
            registrationsSnapshot.forEach(doc => {
                const registration = doc.data();
                const registrationMonth = new Date(registration.registeredAt).toISOString().slice(0, 7);
                
                if (monthlyStats[registrationMonth]) {
                    monthlyStats[registrationMonth].registrations++;
                }
            });

            // Get users per month
            const usersSnapshot = await window.getDocs(window.collection(this.db, "users"));
            usersSnapshot.forEach(doc => {
                const user = doc.data();
                const userMonth = new Date(user.createdAt).toISOString().slice(0, 7);
                
                if (monthlyStats[userMonth]) {
                    monthlyStats[userMonth].users++;
                }
            });

            return monthlyStats;

        } catch (error) {
            console.error("Error getting monthly stats:", error);
            return {};
        }
    }

    async getUserGrowthData(months = 12) {
        try {
            const growthData = [];
            const now = new Date();
            
            for (let i = months - 1; i >= 0; i--) {
                const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const monthStart = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
                const monthEnd = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
                
                const usersSnapshot = await window.getDocs(
                    window.query(
                        window.collection(this.db, "users"),
                        window.where("createdAt", ">=", monthStart.toISOString()),
                        window.where("createdAt", "<=", monthEnd.toISOString())
                    )
                );

                growthData.push({
                    month: monthDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
                    users: usersSnapshot.size,
                    cumulative: await this.getCumulativeUsers(monthEnd)
                });
            }

            return growthData;

        } catch (error) {
            console.error("Error getting user growth data:", error);
            return [];
        }
    }

    async getCumulativeUsers(date) {
        try {
            const usersSnapshot = await window.getDocs(
                window.query(
                    window.collection(this.db, "users"),
                    window.where("createdAt", "<=", date.toISOString())
                )
            );
            return usersSnapshot.size;
        } catch (error) {
            return 0;
        }
    }

    async getEventTrends(months = 12) {
        try {
            const trendsData = [];
            const now = new Date();
            
            for (let i = months - 1; i >= 0; i--) {
                const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const monthStart = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
                const monthEnd = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
                
                const eventsSnapshot = await window.getDocs(
                    window.query(
                        window.collection(this.db, "events"),
                        window.where("createdAt", ">=", monthStart.toISOString()),
                        window.where("createdAt", "<=", monthEnd.toISOString())
                    )
                );

                trendsData.push({
                    month: monthDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
                    events: eventsSnapshot.size,
                    registrations: await this.getMonthRegistrations(monthStart, monthEnd)
                });
            }

            return trendsData;

        } catch (error) {
            console.error("Error getting event trends:", error);
            return [];
        }
    }

    async getMonthRegistrations(startDate, endDate) {
        try {
            const registrationsSnapshot = await window.getDocs(
                window.query(
                    window.collection(this.db, "registrations"),
                    window.where("registeredAt", ">=", startDate.toISOString()),
                    window.where("registeredAt", "<=", endDate.toISOString())
                )
            );
            return registrationsSnapshot.size;
        } catch (error) {
            return 0;
        }
    }

    async getTopEvents(limit = 10) {
        try {
            const eventsSnapshot = await window.getDocs(window.collection(this.db, "events"));
            const eventsWithStats = [];

            for (const doc of eventsSnapshot.docs) {
                const event = doc.data();
                const registrationCount = await this.getEventRegistrationCount(doc.id);
                const attendanceCount = await this.getEventAttendanceCount(doc.id);

                eventsWithStats.push({
                    id: doc.id,
                    title: event.title,
                    category: event.category,
                    date: event.date,
                    registrations: registrationCount,
                    attendance: attendanceCount,
                    attendanceRate: registrationCount > 0 ? Math.round((attendanceCount / registrationCount) * 100) : 0
                });
            }

            // Sort by registration count and return top events
            return eventsWithStats.sort((a, b) => b.registrations - a.registrations).slice(0, limit);

        } catch (error) {
            console.error("Error getting top events:", error);
            return [];
        }
    }

    async getEventRegistrationCount(eventId) {
        try {
            const registrationsSnapshot = await window.getDocs(
                window.query(
                    window.collection(this.db, "registrations"),
                    window.where("eventId", "==", eventId),
                    window.where("status", "==", "confirmed")
                )
            );
            return registrationsSnapshot.size;
        } catch (error) {
            return 0;
        }
    }

    async getEventAttendanceCount(eventId) {
        try {
            const registrationsSnapshot = await window.getDocs(
                window.query(
                    window.collection(this.db, "registrations"),
                    window.where("eventId", "==", eventId),
                    window.where("attended", "==", true)
                )
            );
            return registrationsSnapshot.size;
        } catch (error) {
            return 0;
        }
    }

    async getRecentActivity(limit = 20) {
        try {
            const activities = [];
            
            // Get recent registrations
            const registrationsSnapshot = await window.getDocs(
                window.query(
                    window.collection(this.db, "registrations"),
                    window.orderBy("registeredAt", "desc"),
                    window.limit(limit)
                )
            );

            registrationsSnapshot.forEach(doc => {
                const registration = doc.data();
                activities.push({
                    id: doc.id,
                    type: 'registration',
                    title: `${registration.name} registered for event`,
                    description: `Event ID: ${registration.eventId}`,
                    timestamp: registration.registeredAt,
                    user: registration.name
                });
            });

            // Get recent events
            const eventsSnapshot = await window.getDocs(
                window.query(
                    window.collection(this.db, "events"),
                    window.orderBy("createdAt", "desc"),
                    window.limit(limit)
                )
            );

            eventsSnapshot.forEach(doc => {
                const event = doc.data();
                activities.push({
                    id: doc.id,
                    type: 'event',
                    title: `New event created: ${event.title}`,
                    description: `Category: ${event.category}`,
                    timestamp: event.createdAt,
                    user: event.createdBy
                });
            });

            // Sort by timestamp and return recent activities
            return activities
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                .slice(0, limit);

        } catch (error) {
            console.error("Error getting recent activity:", error);
            return [];
        }
    }

    async generateReport(reportType, filters = {}) {
        try {
            switch (reportType) {
                case 'events':
                    return await this.generateEventsReport(filters);
                case 'users':
                    return await this.generateUsersReport(filters);
                case 'registrations':
                    return await this.generateRegistrationsReport(filters);
                case 'attendance':
                    return await this.generateAttendanceReport(filters);
                case 'department':
                    return await this.generateDepartmentReport(filters);
                default:
                    return { success: false, error: "Invalid report type" };
            }
        } catch (error) {
            console.error("Error generating report:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async generateEventsReport(filters) {
        try {
            let query = window.collection(this.db, "events");
            
            if (filters.startDate) {
                query = window.query(query, window.where("date", ">=", filters.startDate));
            }
            
            if (filters.endDate) {
                query = window.query(query, window.where("date", "<=", filters.endDate));
            }
            
            if (filters.category) {
                query = window.query(query, window.where("category", "==", filters.category));
            }

            const snapshot = await window.getDocs(query);
            const events = [];

            for (const doc of snapshot.docs) {
                const event = doc.data();
                const registrationCount = await this.getEventRegistrationCount(doc.id);
                const attendanceCount = await this.getEventAttendanceCount(doc.id);

                events.push({
                    id: doc.id,
                    title: event.title,
                    category: event.category,
                    date: event.date,
                    time: event.time,
                    location: event.location,
                    status: event.status,
                    registrations: registrationCount,
                    attendance: attendanceCount,
                    attendanceRate: registrationCount > 0 ? Math.round((attendanceCount / registrationCount) * 100) : 0,
                    createdBy: event.createdBy,
                    createdAt: event.createdAt
                });
            }

            return {
                success: true,
                report: {
                    type: 'events',
                    data: events,
                    total: events.length,
                    generatedAt: new Date().toISOString()
                }
            };

        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    async generateUsersReport(filters) {
        try {
            let query = window.collection(this.db, "users");
            
            if (filters.department) {
                query = window.query(query, window.where("department", "==", filters.department));
            }
            
            if (filters.role) {
                query = window.query(query, window.where("role", "==", filters.role));
            }

            const snapshot = await window.getDocs(query);
            const users = [];

            for (const doc of snapshot.docs) {
                const user = doc.data();
                const registrationCount = await this.getUserRegistrationCount(user.uid);
                const attendanceCount = await this.getUserAttendanceCount(user.uid);

                users.push({
                    uid: user.uid,
                    displayName: user.displayName,
                    email: user.email,
                    role: user.role,
                    department: user.department,
                    year: user.year,
                    registrations: registrationCount,
                    attendance: attendanceCount,
                    attendanceRate: registrationCount > 0 ? Math.round((attendanceCount / registrationCount) * 100) : 0,
                    isActive: user.isActive,
                    lastLogin: user.lastLogin,
                    createdAt: user.createdAt
                });
            }

            return {
                success: true,
                report: {
                    type: 'users',
                    data: users,
                    total: users.length,
                    generatedAt: new Date().toISOString()
                }
            };

        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    async getUserRegistrationCount(userId) {
        try {
            const registrationsSnapshot = await window.getDocs(
                window.query(
                    window.collection(this.db, "registrations"),
                    window.where("userId", "==", userId),
                    window.where("status", "==", "confirmed")
                )
            );
            return registrationsSnapshot.size;
        } catch (error) {
            return 0;
        }
    }

    async getUserAttendanceCount(userId) {
        try {
            const registrationsSnapshot = await window.getDocs(
                window.query(
                    window.collection(this.db, "registrations"),
                    window.where("userId", "==", userId),
                    window.where("attended", "==", true)
                )
            );
            return registrationsSnapshot.size;
        } catch (error) {
            return 0;
        }
    }

    // Chart rendering methods
    renderEventCategoryChart(containerId, data) {
        const ctx = document.getElementById(containerId);
        if (!ctx) return;

        // Destroy existing chart if it exists
        if (this.chartInstances.has(containerId)) {
            this.chartInstances.get(containerId).destroy();
        }

        const chart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(data),
                datasets: [{
                    data: Object.values(data),
                    backgroundColor: [
                        '#4361ee',
                        '#3f37c9',
                        '#4cc9f0',
                        '#f72585',
                        '#7209b7',
                        '#06ffa5',
                        '#ffbe0b',
                        '#fb5607'
                    ],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 15,
                            font: {
                                size: 12
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed || 0;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: ${value} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });

        this.chartInstances.set(containerId, chart);
    }

    renderUserGrowthChart(containerId, data) {
        const ctx = document.getElementById(containerId);
        if (!ctx) return;

        if (this.chartInstances.has(containerId)) {
            this.chartInstances.get(containerId).destroy();
        }

        const chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.map(d => d.month),
                datasets: [{
                    label: 'New Users',
                    data: data.map(d => d.users),
                    borderColor: '#4361ee',
                    backgroundColor: 'rgba(67, 97, 238, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true
                }, {
                    label: 'Cumulative Users',
                    data: data.map(d => d.cumulative),
                    borderColor: '#4cc9f0',
                    backgroundColor: 'rgba(76, 201, 240, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        }
                    }
                }
            }
        });

        this.chartInstances.set(containerId, chart);
    }

    renderMonthlyStatsChart(containerId, data) {
        const ctx = document.getElementById(containerId);
        if (!ctx) return;

        if (this.chartInstances.has(containerId)) {
            this.chartInstances.get(containerId).destroy();
        }

        const months = Object.keys(data).sort();
        const chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: months.map(m => data[m].month),
                datasets: [{
                    label: 'Events',
                    data: months.map(m => data[m].events),
                    backgroundColor: '#4361ee'
                }, {
                    label: 'Registrations',
                    data: months.map(m => data[m].registrations),
                    backgroundColor: '#4cc9f0'
                }, {
                    label: 'New Users',
                    data: months.map(m => data[m].users),
                    backgroundColor: '#f72585'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        }
                    }
                }
            }
        });

        this.chartInstances.set(containerId, chart);
    }

    renderDepartmentStatsChart(containerId, data) {
        const ctx = document.getElementById(containerId);
        if (!ctx) return;

        if (this.chartInstances.has(containerId)) {
            this.chartInstances.get(containerId).destroy();
        }

        const chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: Object.keys(data),
                datasets: [{
                    label: 'Students',
                    data: Object.values(data),
                    backgroundColor: [
                        '#4361ee',
                        '#3f37c9',
                        '#4cc9f0',
                        '#f72585',
                        '#7209b7',
                        '#06ffa5',
                        '#ffbe0b',
                        '#fb5607',
                        '#8338ec',
                        '#3a86ff'
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        }
                    }
                }
            }
        });

        this.chartInstances.set(containerId, chart);
    }

    // Export methods
    async exportToCSV(reportData, filename) {
        try {
            const csv = this.convertToCSV(reportData);
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            
            link.setAttribute('href', url);
            link.setAttribute('download', filename);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            return { success: true };

        } catch (error) {
            console.error("Error exporting to CSV:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    convertToCSV(data) {
        if (!data || data.length === 0) return '';
        
        const headers = Object.keys(data[0]);
        const csvHeaders = headers.join(',');
        const csvRows = data.map(row => 
            headers.map(header => {
                const value = row[header];
                return typeof value === 'string' && value.includes(',') 
                    ? `"${value}"` 
                    : value;
            }).join(',')
        );

        return [csvHeaders, ...csvRows].join('\n');
    }
}

// Create global instance
window.analyticsService = new AnalyticsService();

console.log("Analytics Service loaded");
