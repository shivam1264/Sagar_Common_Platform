import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true },
    date: { type: Date, default: Date.now }
});

const postSchema = new mongoose.Schema({
    title: { type: String, required: true },
    content: { type: String, required: true },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    institution: { type: String, required: true },
    category: { type: String, required: true }, // event, announcement, etc.
    mediaUrl: { type: String },
    mediaType: { type: String }, // image, video
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // Array of user IDs who liked
    comments: [commentSchema],
    archived: { type: Boolean, default: false },
    pinned: { type: Boolean, default: false },
    audience: { type: String, default: 'everyone' }, // everyone, students_only, faculty_only
    eventDate: { type: Date },
    date: { type: Date, default: Date.now },
    createdAt: { type: Date, default: Date.now }
});

// Indexes for performance
postSchema.index({ createdAt: -1 }); // Sort by newest first
postSchema.index({ date: -1 }); // Legacy date field
postSchema.index({ category: 1, archived: 1 }); // Filter by category and archived status
postSchema.index({ institution: 1, archived: 1 }); // Filter by institution and archived status
postSchema.index({ authorId: 1 }); // Filter posts by author
postSchema.index({ pinned: -1, createdAt: -1 }); // Pinned posts first, then by date
postSchema.index({ eventDate: 1 }); // Sort events by date

export default mongoose.model('Post', postSchema);
