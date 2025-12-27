# Sagar Group - Educational Community Platform

A modern, real-time educational community platform built for connecting students, sharing knowledge, and fostering collaboration.

## ✨ Features

- **User Authentication**: Secure signup/login with JWT tokens and password reset functionality
- **Real-time Updates**: Socket.io integration for live notifications, comments, and likes
- **Post Management**: Create, edit, and delete posts with media attachments
- **Interactive Engagement**: Like, comment, and share posts with real-time updates
- **Event Management**: Create and manage educational events
- **User Profiles**: Customize profiles with profile pictures and bio
- **Admin Panel**: Comprehensive admin dashboard for platform management
- **Responsive Design**: Modern, beautiful UI that works on all devices
- **Content Moderation**: AI-powered content filtering and moderation tools

## 🚀 Tech Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **Socket.io** for real-time communication
- **JWT** for authentication
- **Nodemailer** for email notifications
- **Multer** for file uploads
- **Natural** for content analysis

### Frontend
- **Vanilla JavaScript** (ES6+)
- **HTML5** & **CSS3**
- **Socket.io Client** for real-time features

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or Atlas)
- Gmail account (for email functionality)

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/sagar-common-platform.git
   cd sagar-common-platform
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   
   Create a `.env` file in the root directory (use `.env.example` as reference):
   ```env
   # Server Configuration
   PORT=5000
   NODE_ENV=development
   
   # Database
   MONGODB_URI=your_mongodb_connection_string
   
   # JWT Secret
   JWT_SECRET=your_jwt_secret_key
   
   # Email Configuration (Gmail)
   EMAIL_USER=your_email@gmail.com
   EMAIL_APP_PASSWORD=your_gmail_app_password
   EMAIL_FROM=your_email@gmail.com
   
   # Frontend URL (for password reset links)
   FRONTEND_URL=http://localhost:5000
   ```

4. **Start MongoDB** (if running locally)
   ```bash
   mongod
   ```

5. **Run the application**
   ```bash
   npm start
   ```
   
   For development with auto-restart:
   ```bash
   npm run dev
   ```

6. **Access the application**
   
   Open your browser and navigate to `http://localhost:5000`

## 📧 Email Setup

To enable password reset functionality, you need to configure Gmail App Password. See [EMAIL_SETUP_INSTRUCTIONS.md](./EMAIL_SETUP_INSTRUCTIONS.md) for detailed instructions.

## 🗂️ Project Structure

```
sagar-common-platform/
├── models/              # Mongoose models
│   ├── User.js
│   ├── Post.js
│   ├── Event.js
│   └── Comment.js
├── routes/              # Express routes
│   ├── auth.js
│   ├── posts.js
│   ├── events.js
│   └── users.js
├── js/                  # Frontend JavaScript modules
│   ├── utils/
│   ├── api/
│   └── ui/
├── uploads/             # User uploaded files
├── index.html           # Main application page
├── reset-password.html  # Password reset page
├── script.js            # Main client-side script
├── style.css            # Main stylesheet
├── server.js            # Express server setup
├── config.js            # Server configuration
├── .env                 # Environment variables (not in git)
├── .env.example         # Environment template
└── package.json         # Project dependencies
```

## 🔐 Security Features

- Password hashing with bcryptjs
- JWT token authentication
- Rate limiting on sensitive endpoints
- Input sanitization
- Content moderation
- Secure file upload handling

## 🎯 Key Functionalities

### For Users
- Create and manage posts with text and media
- Engage with posts through likes and comments
- Real-time notifications for interactions
- Profile customization
- Event discovery and participation
- Password reset via email

### For Admins
- User management (view, edit, delete users)
- Content moderation
- Post management
- Event oversight
- Platform analytics
- Bulk operations

## 🌐 Deployment

### Deploying to Heroku

1. Create a new Heroku app
2. Add MongoDB Atlas as your database
3. Set environment variables in Heroku dashboard
4. Push code to Heroku
   ```bash
   git push heroku main
   ```

### Deploying to Vercel/Netlify

This is a full-stack application with a Node.js backend, so traditional frontend-only platforms won't work. Consider:
- **Backend**: Deploy to Heroku, Railway, or Render
- **Frontend**: Can be served by the Express server or separately

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License.

## 👥 Authors

- **Your Name** - *Initial work*

## 🙏 Acknowledgments

- Built for SISTec Hackathon
- Inspired by modern social learning platforms
- Thanks to all contributors

## 📞 Support

For support, email your-email@example.com or create an issue in the repository.

---

Made with ❤️ for the educational community
