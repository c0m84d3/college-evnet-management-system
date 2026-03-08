// Sample data script for Firebase Firestore
// Run this in browser console when Firebase is initialized

const sampleEvents = [
    {
        title: "Annual Tech Fest 2026",
        description: "Join us for the biggest technical festival of the year with workshops, competitions, and guest lectures.",
        date: "2026-03-25",
        time: "09:00",
        location: "Main Auditorium",
        category: "Technical",
        image: "https://images.unsplash.com/photo-1540575467063-0a2a9e9c6b2c?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80"
    },
    {
        title: "Cultural Night - Spring Celebration",
        description: "Celebrate spring with music, dance, and drama performances by talented students.",
        date: "2026-03-28",
        time: "18:00",
        location: "Open Air Theatre",
        category: "Cultural",
        image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80"
    },
    {
        title: "Cricket Tournament Finals",
        description: "Watch the exciting finals of the inter-department cricket tournament.",
        date: "2026-03-30",
        time: "14:00",
        location: "College Cricket Ground",
        category: "Sports",
        image: "https://images.unsplash.com/photo-1531415074968-036ba1b57574?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80"
    },
    {
        title: "Guest Lecture: AI & Future",
        description: "Industry experts discuss the future of Artificial Intelligence and career opportunities.",
        date: "2026-04-02",
        time: "11:00",
        location: "Conference Hall",
        category: "Educational",
        image: "https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80"
    },
    {
        title: "Placement Drive 2026",
        description: "Top companies visiting for campus recruitment. Register now for placement opportunities.",
        date: "2026-04-05",
        time: "10:00",
        location: "Placement Cell",
        category: "Placement",
        image: "https://images.unsplash.com/photo-1515184929132-1978d9c8e3f0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80"
    }
];

// Function to add sample events
async function addSampleEvents() {
    try {
        const { db } = window.firebase;
        
        for (const event of sampleEvents) {
            await addDoc(collection(db, "events"), event);
            console.log(`Added event: ${event.title}`);
        }
        
        showToast("Sample events added successfully!", "success");
        fetchEvents(); // Refresh the events display
    } catch (error) {
        console.error("Error adding sample events:", error);
        showToast("Error adding sample events", "danger");
    }
}

// Auto-run when page loads
setTimeout(() => {
    if (window.firebase && window.firebase.db) {
        console.log("Firebase ready. You can run addSampleEvents() in console to add sample data.");
    }
}, 2000);
