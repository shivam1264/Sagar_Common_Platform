import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['Student', 'Faculty', 'Administrator'], required: true },
    institution: { type: String, default: '' },
    photoUrl: { type: String, default: '' },
    interests: [{ type: String }],
    createdAt: { type: Date, default: Date.now }
});

// Indexes for performance
userSchema.index({ email: 1 }); // Unique index already created
userSchema.index({ institution: 1, role: 1 }); // Compound index for filtering users by institution and role
userSchema.index({ role: 1 }); // Index for role-based queries

export default mongoose.model('User', userSchema);
