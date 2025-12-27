import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import natural from 'natural';

import Post from '../models/Post.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';

const router = express.Router();
const TfIdf = natural.TfIdf;

// Multer Setup for Image Upload
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage });

// GET Recommendations
router.get('/recommendations', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return res.status(401).json({ message: "Unauthenticated" });

        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(atob(base64));
        const userId = payload.id;

        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        const posts = await Post.find({ archived: false }).populate('authorId', 'name role photoUrl');

        const tfidf = new TfIdf();

        // 1. Create a "User Profile Document" based on their interests and info
        const userProfileText = `${(user.interests || []).join(' ')} ${(user.interests || []).join(' ')} ${(user.interests || []).join(' ')} ${user.department || ''} ${user.bio || ''} ${user.institution || ''}`;

        tfidf.addDocument(userProfileText);

        // 2. Score each post
        const scoredPosts = posts.map(post => {
            const postContent = `${post.title} ${post.content} ${post.category}`;
            let score = 0;

            tfidf.tfidfs(postContent.split(/\s+/), function (i, measure) {
                if (i === 0) score += measure;
            });

            return { post, score };
        });

        // 3. Sort and Return Top 5
        scoredPosts.sort((a, b) => b.score - a.score);

        const recommendations = scoredPosts.slice(0, 5).map(item => item.post);

        res.status(200).json(recommendations);

    } catch (error) {
        console.error("Recommendation Error:", error);
        res.status(500).json({ message: "Failed to fetch recommendations" });
    }
});

// GET All Posts
router.get('/', async (req, res) => {
    try {
        const posts = await Post.find().sort({ date: -1 }).populate('authorId', 'name role photoUrl');
        res.status(200).json(posts);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch posts' });
    }
});

// CREATE Post
router.post('/', upload.single('image'), async (req, res) => {
    try {
        const { title, content, authorId, institution, category, audience, eventDate } = req.body;

        let mediaUrl = '';
        let mediaType = '';

        if (req.file) {
            mediaUrl = `/uploads/${req.file.filename}`;
            mediaType = 'image';
        }

        const newPost = new Post({
            title,
            content,
            authorId,
            institution,
            category,
            audience,
            eventDate,
            mediaUrl,
            mediaType,
            likes: [],
            comments: []
        });

        await newPost.save();

        // Emit Socket.io event for real-time update
        const io = req.app.get('io');
        if (io) {
            const populatedPost = await Post.findById(newPost._id).populate('authorId', 'name role photoUrl');
            io.emit('post:created', populatedPost);
        }

        // --- Create Notifications ---
        // Find users to notify (everyone except author for now)
        // In a real app, filter by ignored fields or audience
        try {
            const recipients = await User.find({ _id: { $ne: authorId } }, '_id');
            const notifications = recipients.map(user => ({
                recipient: user._id,
                sender: authorId,
                type: 'new_post',
                message: `New ${category} posted: ${title}`,
                postId: newPost._id,
                read: false
            }));

            if (notifications.length > 0) {
                await Notification.insertMany(notifications);
            }
        } catch (err) {
            console.error("Error creating notifications:", err);
            // Don't fail the request if notifications fail
        }

        res.status(201).json(newPost);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error creating post' });
    }
});

// LIKE Post
router.post('/:id/like', async (req, res) => {
    try {
        const { userId } = req.body;
        const post = await Post.findById(req.params.id);

        if (!post) return res.status(404).json({ message: 'Post not found' });

        const index = post.likes.indexOf(userId);
        if (index === -1) {
            post.likes.push(userId);
        } else {
            post.likes.splice(index, 1);
        }

        await post.save();

        // Emit Socket.io event for real-time update
        const io = req.app.get('io');
        if (io) {
            io.emit('post:liked', { postId: req.params.id, likes: post.likes });
        }

        res.status(200).json(post);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// COMMENT Post
router.post('/:id/comment', async (req, res) => {
    try {
        const { userId, text } = req.body;
        const post = await Post.findById(req.params.id);

        if (!post) return res.status(404).json({ message: 'Post not found' });

        post.comments.push({ userId, text, date: new Date() });

        await post.save();

        // Emit Socket.io event for real-time update
        const io = req.app.get('io');
        if (io) {
            io.emit('post:commented', { postId: req.params.id, comments: post.comments });
        }

        res.status(200).json(post);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// DELETE Post
router.delete('/:id', async (req, res) => {
    try {
        await Post.findByIdAndDelete(req.params.id);

        // Emit Socket.io event for real-time update
        const io = req.app.get('io');
        if (io) {
            io.emit('post:deleted', { postId: req.params.id });
        }

        res.status(200).json({ message: "Post deleted" });
    } catch (error) {
        res.status(500).json({ message: "Error deleting post" });
    }
});

// UPDATE Post
router.put('/:id', upload.single('image'), async (req, res) => {
    try {
        const { title, content, institution, category, audience, eventDate } = req.body;
        const update = { title, content, institution, category, audience };
        if (eventDate) update.eventDate = eventDate;

        if (req.file) {
            update.mediaUrl = `/uploads/${req.file.filename}`;
            update.mediaType = 'image';
        }

        const post = await Post.findByIdAndUpdate(req.params.id, update, { new: true }).populate('authorId', 'name role photoUrl');
        if (!post) return res.status(404).json({ message: 'Post not found' });

        // Emit Socket.io event for real-time update
        const io = req.app.get('io');
        if (io) {
            io.emit('post:updated', post);
        }

        res.status(200).json(post);
    } catch (error) {
        console.error('Update Post Error:', error);
        res.status(500).json({ message: 'Error updating post' });
    }
});

// TOGGLE PIN
router.post('/:id/pin', async (req, res) => {
    try {
        const { pinned } = req.body;
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });
        post.pinned = typeof pinned === 'boolean' ? pinned : !post.pinned;
        await post.save();

        // Emit Socket.io event for real-time update
        const io = req.app.get('io');
        if (io) {
            io.emit('post:pinned', { postId: req.params.id, pinned: post.pinned });
        }

        res.status(200).json(post);
    } catch (error) {
        console.error('Pin Post Error:', error);
        res.status(500).json({ message: 'Error pinning post' });
    }
});

// TOGGLE ARCHIVE
router.post('/:id/archive', async (req, res) => {
    try {
        const { archived } = req.body;
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });
        post.archived = typeof archived === 'boolean' ? archived : !post.archived;
        await post.save();

        // Emit Socket.io event for real-time update
        const io = req.app.get('io');
        if (io) {
            io.emit('post:archived', { postId: req.params.id, archived: post.archived });
        }

        res.status(200).json(post);
    } catch (error) {
        console.error('Archive Post Error:', error);
        res.status(500).json({ message: 'Error archiving post' });
    }
});

export default router;
