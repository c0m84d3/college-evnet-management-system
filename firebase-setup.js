// Firebase Configuration and Setup
// Working setup with all functions

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyBYy2xHI7efvzaYR0B21Osdt0wMn4Z0xGM",
    authDomain: "college-event-management-e52ce.firebaseapp.com",
    projectId: "college-event-management-e52ce",
    storageBucket: "college-event-management-e52ce.firebasestorage.app",
    messagingSenderId: "747726963969",
    appId: "1:747726963969:web:f4a5955860f7a2f2438700",
    measurementId: "G-ZQ4K17LCW5"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Get Firebase services
const auth = firebase.auth();
const db = firebase.firestore();
const analytics = firebase.analytics();

// Make Firebase available globally
window.firebase = { 
    app: firebase.app(), 
    auth, 
    db, 
    analytics 
};

// Make Firebase functions globally available - FIXED
window.getFirestore = () => db;
window.collection = (db, path) => db.collection(path);
window.getDocs = (query) => query.get();
window.addDoc = (collectionRef, data) => collectionRef.add(data);
window.updateDoc = (docRef, data) => docRef.update(data);
window.deleteDoc = (docRef) => docRef.delete();
window.doc = (db, path) => db.doc(path);
window.query = (collectionRef, ...constraints) => {
    let query = collectionRef;
    constraints.forEach(constraint => {
        query = query.where(constraint.field, constraint.operator, constraint.value);
    });
    return query;
};
window.where = (field, op, val) => ({ field, operator: op, value: val });

// Auth functions - FIXED
window.signInWithEmailAndPassword = (auth, email, password) =>
    auth.signInWithEmailAndPassword(email, password);
window.signOut = (auth) => auth.signOut();
window.onAuthStateChanged = (auth, callback) =>
    auth.onAuthStateChanged(callback);

console.log("Firebase initialized successfully", { auth, db, analytics });
