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

initializeFirebaseApp();
