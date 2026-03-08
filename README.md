# College Event Management System

A comprehensive web application for managing college events with user registration, admin dashboard, and real-time notifications.

## 🚀 Features

- **Event Management**: Create, edit, and manage college events
- **User Registration**: Students can register for events
- **Admin Dashboard**: Complete admin control panel
- **Real-time Countdown**: Live countdown timers for upcoming events
- **Responsive Design**: Mobile-friendly interface
- **Data Export**: Export event and registration data

## 🛠️ Technology Stack

- **Frontend**: HTML5, CSS3, Bootstrap 5, JavaScript
- **Backend**: Firebase Cloud Functions
- **Database**: Firebase Firestore
- **Authentication**: Firebase Auth
- **Hosting**: Firebase Hosting

## 📋 Setup Instructions

### Prerequisites
- Node.js installed
- Firebase account
- Firebase CLI installed

### Setup Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd College-Event-Management-System
   ```

2. **Install Firebase CLI**
   ```bash
   npm install -g firebase-tools
   ```

3. **Login to Firebase**
   ```bash
   firebase login
   ```

4. **Create Firebase Project**
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Create a new project
   - Enable Authentication (Email/Password)
   - Enable Firestore Database
   - Enable Hosting

5. **Configure Project**
   ```bash
   firebase use your-project-id
   ```

6. **Update Configuration**
   - Open `public/firebase-setup.js`
   - Replace placeholder values with your Firebase config
   - Update admin email in `public/index.html`

7. **Deploy**
   ```bash
   firebase deploy --only hosting
   ```

## 📁 Project Structure

```
├── public/                 # Frontend files
│   ├── index.html         # Main application
│   ├── firebase-setup.js  # Firebase configuration
│   ├── auth/              # Authentication modules
│   ├── services/          # Service modules
│   └── styles/            # CSS files
├── functions/             # Cloud functions
├── tests/                 # Test files
└── docs/                  # Documentation
```

## 🔐 Security Notes

- Never commit real API keys to version control
- Use environment variables for sensitive data
- Enable Firebase security rules in production
- Regularly update dependencies

## 📞 Support

For setup issues, refer to the [Firebase Documentation](https://firebase.google.com/docs).

## 📄 License

This project is for educational purposes. Use responsibly and respect user privacy.

---

**⚠️ Important**: This project has been cleaned of all personal data. Always remove sensitive information before sharing or uploading to version control.
