# College Event Management System - Complete Setup Guide

## ✅ Completed Components

### 1. **Email Notification System (Cloud Functions)**
   - **File**: `functions/index.js`
   - **Features**:
     - `sendEventReminder`: Scheduled function runs every 1 hour
     - `sendEventReminderManual`: HTTP function for manual testing
     - `testEmail`: Test email configuration
   - **Dependencies Installed**: firebase-admin, firebase-functions, nodemailer

### 2. **Frontend Integration**
   - **File**: `CollegeEventManagmentSystem.html`
   - **File**: `CollegeEventManagmentSystem.js`
   - **Firebase Setup**:
     - Project ID: `college-event-managmet`
     - Authentication enabled
     - Firestore database configured
     - All required SDK imports included

### 3. **Event Management Features**
   - Fetch and display upcoming events
   - Display past/expired events
   - Event registration system
   - Event filtering and search
   - Admin panel with edit/delete capabilities
   - Dark mode toggle

---

## 🔧 Configuration Required

### Step 1: Update Firebase Credentials (if using different project)

Edit `functions/index.js` and update firebaseConfig if needed:
```javascript
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};
```

### Step 2: Configure Email Credentials

Edit `functions/.env.local`:
```
GMAIL_USER=your-email@gmail.com
GMAIL_PASSWORD=your-16-char-app-password
```

**To get Gmail App Password:**
1. Enable 2-Factor Authentication on Google Account
2. Go to: https://myaccount.google.com/apppasswords
3. Select "Mail" and "Windows Computer"
4. Copy the generated 16-character password

### Step 3: Update Firebase Project ID

Edit `.firebaserc`:
```json
{
  "projects": {
    "default": "your-firebase-project-id"
  }
}
```

### Step 4: Set Up Firestore Collections

Create these collections in Firestore Console:

**`events` collection:**
```json
{
  "title": "Event Name",
  "description": "Event Description",
  "date": "2026-01-20T15:00:00Z",
  "location": "Event Location",
  "category": "Technical|Cultural|Sports|Educational|Social|Corporate|Placement",
  "image": "image-url",
  "capacity": 100
}
```

**`registrations` collection:**
```json
{
  "eventId": "event-doc-id",
  "email": "student@example.com",
  "name": "Student Name",
  "registrationDate": "2026-01-20T10:00:00Z",
  "eventTitle": "Event Name"
}
```

---

## 🚀 Deployment Steps

### 1. Install Firebase CLI (if not already installed)
```bash
npm install -g firebase-tools
```

### 2. Login to Firebase
```bash
firebase login
```

### 3. Deploy Cloud Functions
```bash
firebase deploy --only functions
```

### 4. Deploy Firestore Rules (Optional)
```bash
firebase deploy --only firestore
```

### 5. Test Functions
```bash
firebase functions:log
```

---

## 📧 How Email Reminders Work

### Automated Schedule:
- **Trigger**: Every 1 hour automatically
- **Check**: Looks for events starting within the next hour
- **Send**: Email reminders to all registered students
- **Format**: HTML formatted email with event details

### Email Content:
```
Subject: ⏰ Reminder: [Event Title] is starting in 1 hour!

Body:
- Event Title
- Event Description
- Date & Time
- Location
- Professional greeting
```

### Manual Trigger (Testing):
```bash
curl -X POST "https://us-central1-YOUR-PROJECT-ID.cloudfunctions.net/sendEventReminderManual"
```

---

## 🧪 Testing Guide

### Test Email Configuration:
```bash
curl -X POST "https://us-central1-YOUR-PROJECT-ID.cloudfunctions.net/testEmail" \
  -H "Content-Type: application/json" \
  -d '{"testEmail":"your-email@gmail.com"}'
```

### View Function Logs:
```bash
firebase functions:log --follow
```

### Local Testing with Emulator:
```bash
firebase emulators:start --only functions
```

---

## 📁 Project Structure

```
College_Event_Managment_System/
├── CollegeEventManagmentSystem.html    # Main HTML file with Firebase config
├── CollegeEventManagmentSystem.js      # Helper functions for events
├── functions/
│   ├── index.js                        # Cloud Functions code
│   ├── package.json                    # Functions dependencies
│   ├── .env.local                      # Email credentials (keep secret)
│   └── node_modules/                   # Installed dependencies
├── firebase.json                       # Firebase configuration
├── .firebaserc                         # Firebase project ID
└── SETUP_INSTRUCTIONS.md               # This file
```

---

## 🔐 Security Best Practices

1. **Environment Variables**: Store sensitive data in `.env.local`
   ```bash
   echo ".env.local" >> functions/.gitignore
   ```

2. **Firebase Rules**: Set up Firestore security rules:
   ```javascript
   match /events/{document=**} {
     allow read: if true;
     allow create, update, delete: if request.auth != null;
   }
   
   match /registrations/{document=**} {
     allow read, create: if true;
     allow update, delete: if request.auth != null;
   }
   ```

3. **API Keys**: Use environment variables instead of hardcoding
4. **Authentication**: Implement proper user roles (admin vs student)

---

## 🐛 Troubleshooting

### Issue: "Cloud Functions not deploying"
- **Fix**: Run `firebase login` again and check project ID in `.firebaserc`

### Issue: "Email not sending"
- **Fix**: Verify Gmail app password is correct (not regular password)
- **Fix**: Check 2FA is enabled on Google Account
- **Fix**: View logs with `firebase functions:log`

### Issue: "Events not appearing"
- **Fix**: Verify Firestore collections exist with correct names
- **Fix**: Check Firebase SDK is initialized properly
- **Fix**: Open browser console for JavaScript errors

### Issue: "Database connection error"
- **Fix**: Ensure Firestore database is created
- **Fix**: Check Firebase security rules allow reads
- **Fix**: Verify project ID matches in configuration

---

## 📞 Support

For issues with:
- **Firebase**: https://firebase.google.com/support
- **Email**: Gmail App Passwords Help
- **Code**: Check browser console for errors

---

## 📋 Checklist Before Going Live

- [ ] Updated Firebase project ID in `.firebaserc`
- [ ] Updated Firebase config in HTML file
- [ ] Gmail credentials set in `functions/.env.local`
- [ ] Created Firestore collections with correct schema
- [ ] Set up Firestore security rules
- [ ] Tested email sending with test function
- [ ] Deployed Cloud Functions successfully
- [ ] Verified automatic reminders work (wait 1 hour or trigger manually)
- [ ] Tested event registration flow
- [ ] Set up admin authentication
- [ ] Backed up environment configuration

---

Generated: January 20, 2026
Version: 1.0.0
