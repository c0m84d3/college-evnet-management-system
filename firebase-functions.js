// Firebase Functions Helper
// This script makes Firebase functions globally available

// Load Firebase functions from the already loaded Firebase SDK
window.getFirestore = firebase.firestore;
window.collection = firebase.firestore.collection;
window.getDocs = firebase.firestore.getDocs;
window.addDoc = firebase.firestore.addDoc;
window.updateDoc = firebase.firestore.updateDoc;
window.deleteDoc = firebase.firestore.deleteDoc;
window.doc = firebase.firestore.doc;
window.query = firebase.firestore.query;
window.where = firebase.firestore.where;

// Auth functions
window.signInWithEmailAndPassword = firebase.auth().signInWithEmailAndPassword;
window.signOut = firebase.auth().signOut;
window.onAuthStateChanged = firebase.auth().onAuthStateChanged;

console.log("Firebase functions made global");
