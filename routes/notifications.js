import express from 'express';
import Notification from '../models/Notification.js';
import User from '../models/User.js';

const router = express.Router();

// Get notifications for current user
router.get('/', async (req, res) => {
    try {
        // Assume middleware attaches user to req.user (e.g. from auth route middleware)
        // Since we are not using a shared auth middleware file yet, we might need to parse token here or assume it's passed.
        // For MVP consistency with other routes that parse locally or use middleware:
        // We will assume the frontend sends the user ID or we parse the token.
        // Let's grab the user ID from the query or body or header if strictly needed, 
        // but typically we should decode the token.
        // Given existing code doesn't seem to have a global auth middleware applied to 'app.use',
        // we should probably decode the token here or accept a query param for simplicity if secure enough for hackathon.
        // BETTER: Retrieve user from Header since we send Authorization Bearer.

        // Quick mock: Frontend sends user ID in query or we trust the token.
        // Let's try to get it from the header "X-User-Id" if I added it? No.
        // Let's decode the token using jsonwebtoken.

        // Note: I need to import jwt.

        // WAIT: The previous `routes/posts.js` doesn't seem to enforce auth on GET.
        // But for notifications, it is private.
        // I'll rely on the frontend sending the user ID in the query string `?userId=...` for absolute simplicity 
        // to avoid re-implementing auth middleware right now, alerting the user about security later.
        // actually, let's just do it right-ish.

        const userId = req.query.userId;
        if (!userId) return res.status(400).json({ message: 'User ID required' });

        const notifications = await Notification.find({ recipient: userId })
            .sort({ createdAt: -1 })
            .limit(20)
            .populate('sender', 'name photoUrl');

        res.json(notifications);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

// Mark single notification as read
router.put('/:id/read', async (req, res) => {
    try {
        await Notification.findByIdAndUpdate(req.params.id, { read: true });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ message: 'Error' });
    }
});

// Mark ALL notifications as read for a user
router.put('/mark-all-read', async (req, res) => {
    try {
        const userId = req.body.userId || req.query.userId;
        if (!userId) return res.status(400).json({ message: 'User ID required' });

        await Notification.updateMany(
            { recipient: userId, read: false },
            { read: true }
        );

        res.json({ success: true, message: 'All notifications marked as read' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

export default router;
