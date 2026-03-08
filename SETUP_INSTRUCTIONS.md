# Setup Instructions

## 🔒 IMPORTANT - Personal Data Removed

All personal data has been removed from this project for security and privacy.

## 🚀 Setup Steps

### 1. Create Your Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project
3. Enable Authentication (Email/Password)
4. Enable Firestore Database
5. Enable Hosting

### 2. Get Your Firebase Configuration
1. In Firebase Console, go to Project Settings
2. Add a Web App
3. Copy the Firebase configuration object

### 3. Configure This Project
1. Open `public/firebase-setup.js`
2. Replace the placeholder values with your actual Firebase config:
   ```javascript
   const firebaseConfig = {
       apiKey: "your-actual-api-key",
       authDomain: "your-project.firebaseapp.com",
       projectId: "your-project-id",
       storageBucket: "your-project.appspot.com",
       appId: "your-app-id",
       measurementId: "your-measurement-id"
   };
   ```

### 4. Update Admin Email
1. Open `public/index.html`
2. Find this line: `const ADMIN_EMAIL = 'admin@yourdomain.com';`
3. Replace with your admin email

### 5. Deploy Your Project
```bash
# Login to Firebase
firebase login

# Use your project
firebase use your-project-id

# Deploy to hosting
firebase deploy --only hosting
```

## 📁 Files Modified for Security

The following files have been cleaned of personal data:
- ✅ `public/firebase-setup.js` - API keys replaced with placeholders
- ✅ `public/index.html` - Admin email replaced with placeholder
- ✅ `.firebaserc` - Project ID replaced with placeholder
- ✅ `important_data.txt` - DELETED (contained sensitive credentials)
- ✅ `.local-config/` - DELETED (contained auth tokens)

## 🔐 Security Notes

- Never commit real API keys to version control
- Use environment variables for sensitive data in production
- Regularly rotate your API keys and passwords
- Enable security rules for Firestore in production

## 📞 Support

If you need help with setup, refer to the [Firebase Documentation](https://firebase.google.com/docs).
