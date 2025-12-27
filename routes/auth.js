import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import nodemailer from 'nodemailer';
import multer from 'multer';
import path from 'path';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey_change_this';

// SIGNUP
router.post('/signup', async (req, res) => {
    try {
        const { name, email, password, role, institution, interests } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ message: 'User already exists' });

        const hashedPassword = await bcrypt.hash(password, 12);

        const newUser = new User({
            name,
            email,
            password: hashedPassword,
            role,
            institution,
            interests,
            photoUrl: ''
        });

        await newUser.save();

        const token = jwt.sign({ id: newUser._id, role: newUser.role }, JWT_SECRET, { expiresIn: '1h' });

        // Return user info sans password
        const userPayload = { ...newUser._doc };
        delete userPayload.password;

        res.status(201).json({ token, user: userPayload });
    } catch (error) {
        console.error('Signup Error:', error);
        res.status(500).json({ message: 'Something went wrong' });
    }
});

// LOGIN
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const existingUser = await User.findOne({ email });
        if (!existingUser) return res.status(404).json({ message: 'User not found' });

        const isPasswordCorrect = await bcrypt.compare(password, existingUser.password);
        if (!isPasswordCorrect) return res.status(400).json({ message: 'Invalid credentials' });

        const token = jwt.sign({ id: existingUser._id, role: existingUser.role }, JWT_SECRET, { expiresIn: '1h' });

        const userPayload = { ...existingUser._doc };
        delete userPayload.password;

        res.status(200).json({ token, user: userPayload });
    } catch (error) {
        console.error('Login Error:', error);
        res.status(500).json({ message: 'Something went wrong' });
    }
});

// GET ME (Fetch current user logic)
router.get('/me', async (req, res) => {
    // Basic middleware check can be improved
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: "Unauthenticated" });

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');
        if (!user) return res.status(404).json({ message: "User not found" });
        res.status(200).json({ user });
    } catch (error) {
        res.status(401).json({ message: "Invalid Token" });
    }
});

// GET ALL USERS (Admin only ideally, but open for demo or check role in middleware)
router.get('/users', async (req, res) => {
    try {
        const users = await User.find().select('-password');
        res.status(200).json(users);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch users" });
    }
});

// FORGOT PASSWORD
router.post('/forgot-password', async (req, res) => {
    const { email } = req.body;
    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: "No account found with this email address" });
        }

        // Generate a reset token (valid for 15 mins)
        const resetToken = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '15m' });

        // Check if email is configured
        const emailConfigured = process.env.EMAIL_USER &&
            process.env.EMAIL_PASS &&
            process.env.EMAIL_USER !== 'your-email@gmail.com';

        if (!emailConfigured) {
            // Return the reset token and link directly to the user
            const resetLink = `http://localhost:5000/reset-password.html?token=${resetToken}`;
            console.log('\n========== PASSWORD RESET REQUEST ==========');
            console.log(`Email: ${email}`);
            console.log(`Reset Link: ${resetLink}`);
            console.log(`Token: ${resetToken}`);
            console.log('============================================\n');

            return res.status(200).json({
                message: "Email not configured. Reset link generated (check console or use the link below)",
                resetToken: resetToken,
                resetLink: resetLink,
                showLink: true // Flag to tell frontend to display the link
            });
        }

        // Email is configured - send email
        console.log('📧 Attempting to send email...');

        const transporter = nodemailer.createTransport({
            service: process.env.EMAIL_SERVICE || 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        const resetLink = `http://localhost:5000/reset-password.html?token=${resetToken}`;

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'Sagar Platform Password Reset',
            html: `
                <h2>Password Reset Request</h2>
                <p>You requested a password reset for your Sagar Platform account.</p>
                <p>Click the link below to reset your password:</p>
                <a href="${resetLink}" style="display: inline-block; padding: 10px 20px; background-color: #6366f1; color: white; text-decoration: none; border-radius: 5px;">Reset Password</a>
                <p>This link will expire in 15 minutes.</p>
                <p>If you did not request this, please ignore this email.</p>
            `
        };

        await transporter.sendMail(mailOptions);
        res.status(200).json({ message: "Password reset link sent to your email" });

    } catch (error) {
        console.error('\n❌ ========== FORGOT PASSWORD ERROR ==========');
        console.error('Error name:', error.name);
        console.error('Error message:', error.message);
        console.error('Error code:', error.code);
        console.error('Full error:', error);
        console.error('============================================\n');
        res.status(500).json({ message: "Failed to process password reset request" });
    }
});

// RESET PASSWORD (Handle token and update password)
router.post('/reset-password', async (req, res) => {
    const { token, newPassword } = req.body;
    console.log('\n========== RESET PASSWORD REQUEST ==========');

    try {
        // Verify token
        const decoded = jwt.verify(token, JWT_SECRET);
        console.log('✅ Token verified for user ID:', decoded.id);

        // Find user
        const user = await User.findById(decoded.id);
        if (!user) {
            console.log('❌ User not found');
            return res.status(404).json({ message: 'User not found' });
        }

        console.log('✅ User found:', user.email);

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, 12);

        // Update password
        user.password = hashedPassword;
        await user.save();

        console.log('✅ Password updated successfully');
        console.log('============================================\n');

        res.status(200).json({ message: 'Password reset successful' });

    } catch (error) {
        console.error('❌ Reset Password Error:');
        if (error.name === 'TokenExpiredError') {
            console.error('Token expired');
            res.status(400).json({ message: 'Reset link has expired. Please request a new one.' });
        } else if (error.name === 'JsonWebTokenError') {
            console.error('Invalid token');
            res.status(400).json({ message: 'Invalid reset link' });
        } else {
            console.error('Error:', error);
            res.status(500).json({ message: 'Failed to reset password' });
        }
        console.log('============================================\n');
    }
});

// Multer Setup
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// UPDATE PROFILE
router.put('/profile/:id', upload.single('photo'), async (req, res) => {
    try {
        const { name, designation, department, bio, password, interests } = req.body;
        const update = { name, designation, department, bio };

        // Handle interests (expecting comma-separated string or array)
        if (interests) {
            update.interests = Array.isArray(interests)
                ? interests
                : interests.split(',').map(i => i.trim()).filter(i => i);
        }

        if (req.file) {
            update.photoUrl = `/uploads/${req.file.filename}`;
        }

        if (password && password.trim() !== '') {
            update.password = await bcrypt.hash(password, 12);
        }

        const user = await User.findByIdAndUpdate(req.params.id, update, { new: true }).select('-password');
        if (!user) return res.status(404).json({ message: 'User not found' });

        res.status(200).json({ user });
    } catch (error) {
        console.error('Update Profile Error:', error);
        res.status(500).json({ message: 'Error updating profile' });
    }
});

// DELETE USER
router.delete('/users/:id', async (req, res) => {
    try {
        const deletedUser = await User.findByIdAndDelete(req.params.id);
        if (!deletedUser) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error("Delete User Error:", error);
        res.status(500).json({ message: "Failed to delete user" });
    }
});

export default router;
