// Firebase Configuration and Setup - TEMPLATE
// Replace with your own Firebase config

function initializeFirebaseApp() {
    return new Promise((resolve) => {
        const checkFirebase = () => {
            if (
                typeof firebase !== 'undefined' &&
                typeof firebase.initializeApp !== 'undefined'
            ) {
                const firebaseConfig = {
                    // TODO: Replace with your Firebase configuration
                    apiKey: "YOUR_API_KEY_HERE",
                    authDomain: "your-project.firebaseapp.com",
                    projectId: "your-project-id",
                    storageBucket: "your-project.appspot.com",
                    appId: "YOUR_APP_ID_HERE",
                    measurementId: "YOUR_MEASUREMENT_ID_HERE"
                };

                // Initialize only if not already initialized
                if (!firebase.apps.length) {
                    firebase.initializeApp(firebaseConfig);
                }
                
                const app = firebase.app();
                const auth = firebase.auth();
                const db = firebase.firestore();
                const analytics = firebase.analytics ? firebase.analytics() : null;

                console.log("Firebase initialized successfully (Template Mode)");
                resolve();
            } else {
                setTimeout(checkFirebase, 100);
            }
        };
        checkFirebase();
    });
}

// Auth helpers
window.collection = (ref, path) => db.collection(path);
window.doc = (ref, path, id) => {
    if (id) return db.collection(path).doc(id);
    if (path) return db.doc(path);
    return ref.doc();
};

window.getDocs = (query) => query.get();
window.getDoc = (ref) => ref.get();
window.addDoc = (ref, data) => ref.add(data);
window.updateDoc = (ref, data) => ref.update(data);
window.setDoc = (ref, data) => ref.set(data);
window.deleteDoc = (ref) => ref.delete();

window.where = (field, op, val) => ({ type: 'where', field, op, val });
window.orderBy = (field, dir) => ({ type: 'orderBy', field, dir });
window.limit = (num) => ({ type: 'limit', num });
window.query = (ref, ...constraints) => {
    let q = ref;
    constraints.forEach(c => {
        if (c.type === 'where') q = q.where(c.field, c.op, c.val);
        if (c.type === 'orderBy') q = q.orderBy(c.field, c.dir);
        if (c.type === 'limit') q = q.limit(c.num);
    });
    return q;
};

window.signInWithEmailAndPassword = (authRef, email, password) => auth.signInWithEmailAndPassword(email, password);
window.signOut = (authRef) => auth.signOut();
window.onAuthStateChanged = (authRef, callback) => auth.onAuthStateChanged(callback);

initializeFirebaseApp();
