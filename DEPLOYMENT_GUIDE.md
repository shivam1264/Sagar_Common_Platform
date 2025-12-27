# 🚀 Deployment Guide - Render

This guide will help you deploy the Sagar Common Platform to Render.

## Prerequisites

- [x] GitHub repository is set up and code is pushed
- [ ] MongoDB Atlas account (for cloud database)
- [ ] Gmail App Password (for email functionality)
- [ ] Render account

---

## Step 1: Set Up MongoDB Atlas (Free Database)

Before deploying to Render, you need a cloud database:

### 1.1 Create MongoDB Atlas Account
1. Go to [https://www.mongodb.com/cloud/atlas/register](https://www.mongodb.com/cloud/atlas/register)
2. Sign up for a **free account**
3. Create a new **M0 (Free)** cluster

### 1.2 Configure Database Access
1. Click **"Database Access"** in the left sidebar
2. Click **"Add New Database User"**
   - Username: `sagar_admin`
   - Password: Generate a secure password (save it!)
   - User Privileges: **"Read and write to any database"**
3. Click **"Add User"**

### 1.3 Configure Network Access
1. Click **"Network Access"** in the left sidebar
2. Click **"Add IP Address"**
3. Click **"Allow Access from Anywhere"** (0.0.0.0/0)
   - This is needed for Render to connect
4. Click **"Confirm"**

### 1.4 Get Connection String
1. Click **"Database"** in the left sidebar
2. Click **"Connect"** on your cluster
3. Select **"Connect your application"**
4. Copy the connection string (it looks like):
   ```
   mongodb+srv://sagar_admin:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
5. **Replace `<password>`** with your database user password
6. **Add database name** before the `?`:
   ```
   mongodb+srv://sagar_admin:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/sagar_platform?retryWrites=true&w=majority
   ```
7. **Save this connection string** - you'll need it for Render!

---

## Step 2: Deploy to Render

### 2.1 Create Render Account
1. Go to [https://render.com](https://render.com)
2. Click **"Get Started for Free"**
3. Sign up with your **GitHub account** (recommended)

### 2.2 Create New Web Service
1. From your Render Dashboard, click **"New +"**
2. Select **"Web Service"**
3. Connect your GitHub repository:
   - Click **"Connect GitHub"**
   - Authorize Render
   - Select repository: **`shivam1264/Sagar_Common_Platform`**

### 2.3 Configure Web Service
Fill in the deployment settings:

| Field | Value |
|-------|-------|
| **Name** | `sagar-platform` (or your preferred name) |
| **Region** | Choose closest to you (e.g., Singapore, Oregon) |
| **Branch** | `main` |
| **Root Directory** | *Leave empty* |
| **Runtime** | **Node** |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Instance Type** | **Free** |

### 2.4 Add Environment Variables

Click **"Add Environment Variable"** for each of these:

#### Required Variables:

| Key | Value | Notes |
|-----|-------|-------|
| `NODE_ENV` | `production` | |
| `PORT` | `10000` | Render default port |
| `MONGODB_URI` | `mongodb+srv://...` | Paste your MongoDB Atlas connection string from Step 1.4 |
| `JWT_SECRET` | `your_random_secret_here` | Generate a random string (min 32 chars) |
| `FRONTEND_URL` | `https://sagar-platform.onrender.com` | Replace with your actual Render URL |

#### Optional (Email):

| Key | Value | Notes |
|-----|-------|-------|
| `EMAIL_USER` | `your-email@gmail.com` | Your Gmail address |
| `EMAIL_PASS` | `abcd efgh ijkl mnop` | Your Gmail App Password (16 chars) |

> **Tip for JWT_SECRET**: Generate a secure random string:
> ```bash
> node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
> ```

### 2.5 Deploy!
1. Click **"Create Web Service"**
2. Render will start building and deploying your app
3. Wait 3-5 minutes for deployment to complete
4. You'll see deployment logs in real-time

---

## Step 3: Verify Deployment

### 3.1 Check Deployment Status
- **Green "Live"** badge = Successfully deployed! ✅
- **Red "Failed"** badge = Check logs for errors ❌

### 3.2 Access Your Application
Your app will be available at:
```
https://sagar-platform.onrender.com
```
(Replace `sagar-platform` with your actual service name)

### 3.3 Test Key Features
1. **Homepage loads** - ✅
2. **User signup** - ✅
3. **User login** - ✅
4. **Create a post** - ✅
5. **Real-time notifications** (Socket.io) - ✅

---

## Step 4: Update Frontend URL

After deployment, update the `FRONTEND_URL` environment variable:

1. Go to your Render dashboard
2. Click on your web service
3. Go to **"Environment"** tab
4. Update `FRONTEND_URL` to your actual Render URL:
   ```
   https://your-actual-app-name.onrender.com
   ```
5. Click **"Save Changes"**
6. Your service will automatically redeploy

---

## 🎯 Common Issues & Solutions

### Issue 1: App crashes on startup
**Solution**: Check environment variables are set correctly
- Go to Render Dashboard → Environment tab
- Verify `MONGODB_URI`, `JWT_SECRET`, and `PORT` are set

### Issue 2: Cannot connect to database
**Solution**: Check MongoDB Atlas network access
- MongoDB Atlas → Network Access
- Ensure `0.0.0.0/0` is allowed
- Verify connection string has correct password

### Issue 3: App shows "Service Unavailable"
**Solution**: App might be starting (cold start on free tier)
- Free tier instances sleep after 15 minutes of inactivity
- First request takes 30-60 seconds to wake up
- Subsequent requests are fast

### Issue 4: Real-time features (Socket.io) not working
**Solution**: Check WebSocket compatibility
- Render supports WebSockets by default
- Ensure frontend is connecting to correct URL
- Check browser console for connection errors

### Issue 5: Email not sending
**Solution**: Verify Gmail App Password
- Ensure 2FA is enabled on Gmail
- Generate new App Password
- Update `EMAIL_PASS` in Render environment variables

---

## 🔄 Updating Your Deployment

After making code changes:

1. **Commit and push to GitHub:**
   ```bash
   git add .
   git commit -m "Your update message"
   git push
   ```

2. **Auto-deploy** (if enabled) or **Manual deploy:**
   - Go to Render Dashboard
   - Click **"Manual Deploy" → "Deploy latest commit"**

---

## 📊 Monitoring Your App

### View Logs
1. Render Dashboard → Your service
2. Click **"Logs"** tab
3. View real-time application logs

### Check Metrics
1. Click **"Metrics"** tab
2. View CPU, memory, and bandwidth usage

---

## 💰 Free Tier Limitations

Render's free tier includes:
- ✅ 750 hours/month (enough for 1 app running 24/7)
- ✅ Automatic HTTPS/SSL
- ✅ WebSocket support
- ⚠️ Spins down after 15 min inactivity (cold starts)
- ⚠️ Limited to 512 MB RAM

**To prevent sleep**:
- Upgrade to paid plan ($7/month)
- Use external uptime monitoring service

---

## 🎉 Deployment Complete!

Your Sagar Common Platform is now:
- ✅ Live on the internet
- ✅ Accessible from anywhere
- ✅ Auto-deployed on GitHub push
- ✅ Running on free tier

**Share your app:**
```
https://your-app-name.onrender.com
```

---

## 📞 Need Help?

- **Render Docs**: [https://render.com/docs](https://render.com/docs)
- **MongoDB Atlas Docs**: [https://docs.atlas.mongodb.com](https://docs.atlas.mongodb.com)
- **Project Issues**: Create an issue on GitHub

---

## 🔐 Security Checklist

Before going public:
- [ ] Changed default JWT_SECRET
- [ ] MongoDB user has strong password
- [ ] Network access properly configured
- [ ] Email credentials are App Password (not regular password)
- [ ] Environment variables are set (not hardcoded)
- [ ] `.env` file is in `.gitignore`

---

Made with ❤️ for the Sagar platform community
