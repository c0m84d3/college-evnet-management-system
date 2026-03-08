// Advanced Search and Filtering Service
// Provides powerful search capabilities with filters, sorting, and faceted search

class AdvancedSearchService {
    constructor() {
        this.db = null;
        this.searchIndex = new Map();
        this.filters = new Map();
        this.sortOptions = new Map();
        this.initializeService();
    }

    initializeService() {
        const checkFirebase = () => {
            if (window.firebase && window.firebase.db) {
                this.db = window.firebase.db;
                this.setupDefaultFilters();
                this.setupDefaultSortOptions();
                console.log("Advanced Search Service initialized");
            } else {
                setTimeout(checkFirebase, 100);
            }
        };
        checkFirebase();
    }

    setupDefaultFilters() {
        // Event filters
        this.filters.set('events', {
            category: {
                type: 'select',
                label: 'Category',
                options: [
                    'All Categories',
                    'Technical',
                    'Cultural',
                    'Sports',
                    'Educational',
                    'Social',
                    'Corporate',
                    'Placement',
                    'Information'
                ]
            },
            dateRange: {
                type: 'daterange',
                label: 'Date Range',
                options: ['Today', 'This Week', 'This Month', 'Next Month', 'Custom']
            },
            status: {
                type: 'select',
                label: 'Status',
                options: ['All', 'Upcoming', 'Past', 'Cancelled']
            },
            location: {
                type: 'text',
                label: 'Location',
                placeholder: 'Search by location...'
            },
            capacity: {
                type: 'range',
                label: 'Capacity',
                min: 0,
                max: 1000,
                step: 10
            },
            price: {
                type: 'select',
                label: 'Price',
                options: ['All', 'Free', 'Paid']
            },
            tags: {
                type: 'multiselect',
                label: 'Tags',
                options: ['Workshop', 'Competition', 'Seminar', 'Conference', 'Training']
            }
        });

        // User filters
        this.filters.set('users', {
            role: {
                type: 'select',
                label: 'Role',
                options: ['All Roles', 'Admin', 'Faculty', 'Student', 'Guest']
            },
            department: {
                type: 'select',
                label: 'Department',
                options: [
                    'All Departments',
                    'Computer Science',
                    'Information Technology',
                    'Electronics',
                    'Mechanical',
                    'Civil',
                    'Electrical',
                    'Chemical',
                    'Biotechnology',
                    'Pharmacy',
                    'Management',
                    'Applied Sciences'
                ]
            },
            year: {
                type: 'select',
                label: 'Academic Year',
                options: ['All Years', '1st Year', '2nd Year', '3rd Year', '4th Year', 'Post Graduate']
            },
            status: {
                type: 'select',
                label: 'Status',
                options: ['All', 'Active', 'Inactive']
            },
            registrationDate: {
                type: 'daterange',
                label: 'Registration Date',
                options: ['Last 7 Days', 'Last 30 Days', 'Last 3 Months', 'Last Year']
            }
        });
    }

    setupDefaultSortOptions() {
        this.sortOptions.set('events', {
            'date-asc': { label: 'Date (Earliest)', field: 'date', direction: 'asc' },
            'date-desc': { label: 'Date (Latest)', field: 'date', direction: 'desc' },
            'title-asc': { label: 'Title (A-Z)', field: 'title', direction: 'asc' },
            'title-desc': { label: 'Title (Z-A)', field: 'title', direction: 'desc' },
            'registrations-desc': { label: 'Most Popular', field: 'registrationCount', direction: 'desc' },
            'created-desc': { label: 'Recently Added', field: 'createdAt', direction: 'desc' }
        });

        this.sortOptions.set('users', {
            'name-asc': { label: 'Name (A-Z)', field: 'displayName', direction: 'asc' },
            'name-desc': { label: 'Name (Z-A)', field: 'displayName', direction: 'desc' },
            'email-asc': { label: 'Email (A-Z)', field: 'email', direction: 'asc' },
            'email-desc': { label: 'Email (Z-A)', field: 'email', direction: 'desc' },
            'role-asc': { label: 'Role', field: 'role', direction: 'asc' },
            'created-desc': { label: 'Recently Joined', field: 'createdAt', direction: 'desc' }
        });
    }

    async searchEvents(query, filters = {}, sort = 'date-asc', page = 1, limit = 20) {
        try {
            let eventsQuery = window.collection(this.db, "events");
            
            // Apply filters
            eventsQuery = this.applyEventFilters(eventsQuery, filters);
            
            // Apply sorting
            const sortOption = this.sortOptions.get('events')[sort];
            if (sortOption) {
                eventsQuery = window.query(
                    eventsQuery,
                    window.orderBy(sortOption.field, sortOption.direction === 'desc' ? 'desc' : 'asc')
                );
            }

            // Apply pagination
            const offset = (page - 1) * limit;
            eventsQuery = window.query(eventsQuery, window.limit(limit));

            const snapshot = await window.getDocs(eventsQuery);
            const events = [];

            snapshot.forEach(doc => {
                const event = doc.data();
                event.id = doc.id;
                
                // Apply text search filtering
                if (query && !this.matchesSearchQuery(event, query)) {
                    return;
                }
                
                // Apply additional client-side filtering
                if (this.matchesFilters(event, filters)) {
                    events.push(event);
                }
            });

            // Get total count for pagination
            const totalCount = await this.getEventCount(filters);

            return {
                success: true,
                results: events,
                pagination: {
                    page: page,
                    limit: limit,
                    total: totalCount,
                    totalPages: Math.ceil(totalCount / limit)
                },
                filters: filters,
                sort: sort
            };

        } catch (error) {
            console.error("Error searching events:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async searchUsers(query, filters = {}, sort = 'name-asc', page = 1, limit = 20) {
        try {
            let usersQuery = window.collection(this.db, "users");
            
            // Apply filters
            usersQuery = this.applyUserFilters(usersQuery, filters);
            
            // Apply sorting
            const sortOption = this.sortOptions.get('users')[sort];
            if (sortOption) {
                usersQuery = window.query(
                    usersQuery,
                    window.orderBy(sortOption.field, sortOption.direction === 'desc' ? 'desc' : 'asc')
                );
            }

            // Apply pagination
            const offset = (page - 1) * limit;
            usersQuery = window.query(usersQuery, window.limit(limit));

            const snapshot = await window.getDocs(usersQuery);
            const users = [];

            snapshot.forEach(doc => {
                const user = doc.data();
                user.id = doc.id;
                
                // Apply text search filtering
                if (query && !this.matchesSearchQuery(user, query)) {
                    return;
                }
                
                // Apply additional client-side filtering
                if (this.matchesUserFilters(user, filters)) {
                    users.push(user);
                }
            });

            // Get total count for pagination
            const totalCount = await this.getUserCount(filters);

            return {
                success: true,
                results: users,
                pagination: {
                    page: page,
                    limit: limit,
                    total: totalCount,
                    totalPages: Math.ceil(totalCount / limit)
                },
                filters: filters,
                sort: sort
            };

        } catch (error) {
            console.error("Error searching users:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async searchRegistrations(query, filters = {}, sort = 'date-desc', page = 1, limit = 20) {
        try {
            let registrationsQuery = window.collection(this.db, "registrations");
            
            // Apply filters
            registrationsQuery = this.applyRegistrationFilters(registrationsQuery, filters);
            
            // Apply sorting
            const sortOption = {
                'date-desc': { field: 'registeredAt', direction: 'desc' },
                'date-asc': { field: 'registeredAt', direction: 'asc' },
                'name-asc': { field: 'name', direction: 'asc' },
                'name-desc': { field: 'name', direction: 'desc' }
            }[sort] || { field: 'registeredAt', direction: 'desc' };

            registrationsQuery = window.query(
                registrationsQuery,
                window.orderBy(sortOption.field, sortOption.direction === 'desc' ? 'desc' : 'asc')
            );

            // Apply pagination
            registrationsQuery = window.query(registrationsQuery, window.limit(limit));

            const snapshot = await window.getDocs(registrationsQuery);
            const registrations = [];

            for (const doc of snapshot.docs) {
                const registration = doc.data();
                registration.id = doc.id;
                
                // Get event details
                const eventDoc = await window.getDoc(window.doc(this.db, "events", registration.eventId));
                if (eventDoc.exists()) {
                    registration.event = eventDoc.data();
                }
                
                // Get user details
                const userDoc = await window.getDoc(window.doc(this.db, "users", registration.userId));
                if (userDoc.exists()) {
                    registration.user = userDoc.data();
                }
                
                // Apply text search filtering
                if (query && !this.matchesSearchQuery(registration, query)) {
                    return;
                }
                
                registrations.push(registration);
            }

            return {
                success: true,
                results: registrations,
                pagination: {
                    page: page,
                    limit: limit,
                    total: registrations.length,
                    totalPages: Math.ceil(registrations.length / limit)
                }
            };

        } catch (error) {
            console.error("Error searching registrations:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    applyEventFilters(query, filters) {
        // Category filter
        if (filters.category && filters.category !== 'All Categories') {
            query = window.query(query, window.where("category", "==", filters.category));
        }

        // Status filter
        if (filters.status && filters.status !== 'All') {
            const now = new Date();
            switch (filters.status) {
                case 'Upcoming':
                    query = window.query(query, window.where("date", ">", now.toISOString()));
                    break;
                case 'Past':
                    query = window.query(query, window.where("date", "<=", now.toISOString()));
                    break;
                case 'Cancelled':
                    query = window.query(query, window.where("status", "==", "cancelled"));
                    break;
            }
        }

        // Price filter
        if (filters.price && filters.price !== 'All') {
            if (filters.price === 'Free') {
                query = window.query(query, window.where("isFree", "==", true));
            } else {
                query = window.query(query, window.where("isFree", "==", false));
            }
        }

        // Capacity filter
        if (filters.capacity) {
            query = window.query(query, window.where("maxCapacity", "<=", filters.capacity));
        }

        return query;
    }

    applyUserFilters(query, filters) {
        // Role filter
        if (filters.role && filters.role !== 'All Roles') {
            query = window.query(query, window.where("role", "==", filters.role.toLowerCase()));
        }

        // Department filter
        if (filters.department && filters.department !== 'All Departments') {
            query = window.query(query, window.where("department", "==", filters.department));
        }

        // Year filter
        if (filters.year && filters.year !== 'All Years') {
            query = window.query(query, window.where("year", "==", filters.year));
        }

        // Status filter
        if (filters.status && filters.status !== 'All') {
            query = window.query(query, window.where("isActive", "==", filters.status === 'Active'));
        }

        return query;
    }

    applyRegistrationFilters(query, filters) {
        // Event filter
        if (filters.eventId) {
            query = window.query(query, window.where("eventId", "==", filters.eventId));
        }

        // Status filter
        if (filters.status) {
            query = window.query(query, window.where("status", "==", filters.status));
        }

        // Date range filter
        if (filters.dateRange) {
            const now = new Date();
            let startDate, endDate;

            switch (filters.dateRange) {
                case 'Last 7 Days':
                    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    break;
                case 'Last 30 Days':
                    startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                    break;
                case 'Last 3 Months':
                    startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
                    break;
                case 'Last Year':
                    startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
                    break;
            }

            if (startDate) {
                query = window.query(query, window.where("registeredAt", ">=", startDate.toISOString()));
                if (endDate) {
                    query = window.query(query, window.where("registeredAt", "<=", endDate.toISOString()));
                }
            }
        }

        return query;
    }

    matchesSearchQuery(item, query) {
        if (!query) return true;
        
        const searchText = query.toLowerCase();
        const searchableFields = this.getSearchableFields(item);
        
        return searchableFields.some(field => {
            const fieldValue = this.getNestedValue(item, field);
            if (fieldValue) {
                return fieldValue.toString().toLowerCase().includes(searchText);
            }
            return false;
        });
    }

    getSearchableFields(item) {
        if (item.title) {
            // Event fields
            return ['title', 'description', 'category', 'location', 'tags', 'createdBy'];
        } else if (item.email) {
            // User fields
            return ['displayName', 'email', 'department', 'year', 'rollNumber'];
        } else if (item.eventId) {
            // Registration fields
            return ['name', 'email', 'phone', 'department', 'year'];
        }
        return [];
    }

    getNestedValue(obj, path) {
        return path.split('.').reduce((current, key) => {
            return current && current[key] !== undefined ? current[key] : null;
        }, obj);
    }

    matchesFilters(item, filters) {
        // Location filter (client-side)
        if (filters.location && item.location) {
            if (!item.location.toLowerCase().includes(filters.location.toLowerCase())) {
                return false;
            }
        }

        // Tags filter (client-side)
        if (filters.tags && filters.tags.length > 0 && item.tags) {
            const hasMatchingTag = filters.tags.some(tag => 
                item.tags.includes(tag)
            );
            if (!hasMatchingTag) {
                return false;
            }
        }

        // Date range filter (client-side)
        if (filters.dateRange && filters.dateRange !== 'Custom' && item.date) {
            const eventDate = new Date(item.date);
            const now = new Date();
            
            switch (filters.dateRange) {
                case 'Today':
                    if (eventDate.toDateString() !== now.toDateString()) {
                        return false;
                    }
                    break;
                case 'This Week':
                    const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
                    const weekEnd = new Date(now.setDate(now.getDate() - now.getDay() + 6));
                    if (eventDate < weekStart || eventDate > weekEnd) {
                        return false;
                    }
                    break;
                case 'This Month':
                    if (eventDate.getMonth() !== now.getMonth() || 
                        eventDate.getFullYear() !== now.getFullYear()) {
                        return false;
                    }
                    break;
                case 'Next Month':
                    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
                    if (eventDate.getMonth() !== nextMonth.getMonth() || 
                        eventDate.getFullYear() !== nextMonth.getFullYear()) {
                        return false;
                    }
                    break;
            }
        }

        return true;
    }

    matchesUserFilters(user, filters) {
        // Additional client-side user filters
        if (filters.search && user.displayName) {
            if (!user.displayName.toLowerCase().includes(filters.search.toLowerCase())) {
                return false;
            }
        }

        return true;
    }

    async getEventCount(filters) {
        try {
            let query = window.collection(this.db, "events");
            query = this.applyEventFilters(query, filters);
            
            const snapshot = await window.getDocs(query);
            return snapshot.size;
        } catch (error) {
            console.error("Error getting event count:", error);
            return 0;
        }
    }

    async getUserCount(filters) {
        try {
            let query = window.collection(this.db, "users");
            query = this.applyUserFilters(query, filters);
            
            const snapshot = await window.getDocs(query);
            return snapshot.size;
        } catch (error) {
            console.error("Error getting user count:", error);
            return 0;
        }
    }

    // Advanced search features
    async facetedSearch(type, query, facets = {}) {
        try {
            const results = await this.search(type, query, facets);
            
            if (!results.success) {
                return results;
            }

            // Generate facets from results
            const facetData = this.generateFacets(results.results, type);

            return {
                ...results,
                facets: facetData
            };

        } catch (error) {
            console.error("Error in faceted search:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    generateFacets(results, type) {
        const facets = {};

        if (type === 'events') {
            // Category facet
            facets.category = {};
            results.forEach(event => {
                const category = event.category || 'Other';
                facets.category[category] = (facets.category[category] || 0) + 1;
            });

            // Location facet
            facets.location = {};
            results.forEach(event => {
                const location = event.location || 'Unknown';
                facets.location[location] = (facets.location[location] || 0) + 1;
            });

            // Price facet
            facets.price = { 'Free': 0, 'Paid': 0 };
            results.forEach(event => {
                facets.price[event.isFree ? 'Free' : 'Paid']++;
            });

        } else if (type === 'users') {
            // Department facet
            facets.department = {};
            results.forEach(user => {
                const department = user.department || 'Other';
                facets.department[department] = (facets.department[department] || 0) + 1;
            });

            // Role facet
            facets.role = {};
            results.forEach(user => {
                const role = user.role || 'Unknown';
                facets.role[role] = (facets.role[role] || 0) + 1;
            });

            // Year facet
            facets.year = {};
            results.forEach(user => {
                const year = user.year || 'Unknown';
                facets.year[year] = (facets.year[year] || 0) + 1;
            });
        }

        return facets;
    }

    async autocompleteSearch(type, query, limit = 10) {
        try {
            const searchQuery = query.toLowerCase();
            const suggestions = [];

            if (type === 'events') {
                const eventsSnapshot = await window.getDocs(
                    window.query(
                        window.collection(this.db, "events"),
                        window.limit(50)
                    )
                );

                eventsSnapshot.forEach(doc => {
                    const event = doc.data();
                    event.id = doc.id;

                    if (event.title && event.title.toLowerCase().includes(searchQuery)) {
                        suggestions.push({
                            type: 'event',
                            id: event.id,
                            title: event.title,
                            category: event.category,
                            date: event.date
                        });
                    }
                });

            } else if (type === 'users') {
                const usersSnapshot = await window.getDocs(
                    window.query(
                        window.collection(this.db, "users"),
                        window.limit(50)
                    )
                );

                usersSnapshot.forEach(doc => {
                    const user = doc.data();
                    user.id = doc.id;

                    if (user.displayName && user.displayName.toLowerCase().includes(searchQuery)) {
                        suggestions.push({
                            type: 'user',
                            id: user.id,
                            displayName: user.displayName,
                            email: user.email,
                            department: user.department
                        });
                    }
                });
            }

            return {
                success: true,
                suggestions: suggestions.slice(0, limit)
            };

        } catch (error) {
            console.error("Error in autocomplete search:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async recentSearches(userId, limit = 10) {
        try {
            const searchesSnapshot = await window.getDocs(
                window.query(
                    window.collection(this.db, "search_history"),
                    window.where("userId", "==", userId),
                    window.orderBy("searchedAt", "desc"),
                    window.limit(limit)
                )
            );

            const searches = [];
            searchesSnapshot.forEach(doc => {
                searches.push(doc.data());
            });

            return {
                success: true,
                searches: searches
            };

        } catch (error) {
            console.error("Error getting recent searches:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async saveSearch(userId, searchQuery, searchType, resultsCount) {
        try {
            const searchRecord = {
                userId: userId,
                query: searchQuery,
                type: searchType,
                resultsCount: resultsCount,
                searchedAt: new Date().toISOString()
            };

            await window.addDoc(window.collection(this.db, "search_history"), searchRecord);

            return {
                success: true
            };

        } catch (error) {
            console.error("Error saving search:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Search analytics
    async getSearchAnalytics(timeRange = '7d') {
        try {
            const now = new Date();
            let startDate;

            switch (timeRange) {
                case '24h':
                    startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
                    break;
                case '7d':
                    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    break;
                case '30d':
                    startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                    break;
                case '90d':
                    startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
                    break;
                default:
                    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            }

            const searchesSnapshot = await window.getDocs(
                window.query(
                    window.collection(this.db, "search_history"),
                    window.where("searchedAt", ">=", startDate.toISOString()),
                    window.orderBy("searchedAt", "desc")
                )
            );

            const analytics = {
                totalSearches: searchesSnapshot.size,
                topQueries: this.getTopQueries(searchesSnapshot),
                searchTypes: this.getSearchTypes(searchesSnapshot),
                dailySearches: this.getDailySearches(searchesSnapshot),
                averageResults: this.getAverageResults(searchesSnapshot)
            };

            return {
                success: true,
                analytics: analytics
            };

        } catch (error) {
            console.error("Error getting search analytics:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    getTopQueries(searches) {
        const queryCounts = {};
        
        searches.forEach(doc => {
            const search = doc.data();
            const query = search.query.toLowerCase();
            queryCounts[query] = (queryCounts[query] || 0) + 1;
        });

        return Object.entries(queryCounts)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 10)
            .map(([query, count]) => ({ query, count }));
    }

    getSearchTypes(searches) {
        const typeCounts = {};
        
        searches.forEach(doc => {
            const search = doc.data();
            const type = search.type || 'unknown';
            typeCounts[type] = (typeCounts[type] || 0) + 1;
        });

        return typeCounts;
    }

    getDailySearches(searches) {
        const dailyCounts = {};
        
        searches.forEach(doc => {
            const search = doc.data();
            const date = new Date(search.searchedAt).toISOString().slice(0, 10);
            dailyCounts[date] = (dailyCounts[date] || 0) + 1;
        });

        return dailyCounts;
    }

    getAverageResults(searches) {
        const totalResults = searches.reduce((sum, doc) => {
            return sum + (doc.data().resultsCount || 0);
        }, 0);

        return searches.length > 0 ? Math.round(totalResults / searches.length) : 0;
    }

    // Utility methods
    async search(type, query, filters = {}, sort = null, page = 1, limit = 20) {
        switch (type) {
            case 'events':
                return await this.searchEvents(query, filters, sort, page, limit);
            case 'users':
                return await this.searchUsers(query, filters, sort, page, limit);
            case 'registrations':
                return await this.searchRegistrations(query, filters, sort, page, limit);
            default:
                return {
                    success: false,
                    error: "Invalid search type"
                };
        }
    }

    getFilters(type) {
        return this.filters.get(type) || {};
    }

    getSortOptions(type) {
        return this.sortOptions.get(type) || {};
    }

    clearSearchHistory(userId) {
        try {
            const searchesSnapshot = await window.getDocs(
                window.query(
                    window.collection(this.db, "search_history"),
                    window.where("userId", "==", userId)
                )
            );

            const deletePromises = searchesSnapshot.docs.map(doc => 
                window.deleteDoc(doc.ref)
            );

            await Promise.all(deletePromises);

            return {
                success: true,
                message: "Search history cleared"
            };

        } catch (error) {
            console.error("Error clearing search history:", error);
            return {
                success: false,
                error: error.message
            };
        }
    }
}

// Create global instance
window.advancedSearchService = new AdvancedSearchService();

console.log("Advanced Search Service loaded");
