import express from 'express';
import Institution from '../models/Institution.js';

const router = express.Router();

// GET All Institutions
router.get('/', async (req, res) => {
    try {
        const institutions = await Institution.find();
        // Convert to object format if frontend expects object, or array. 
        // The original frontend expected an object key-value or array. 
        // Let's return a simple array of strings or objects. 
        // Existing code: Object.keys(allInstitutions). 
        // If I return array [{ name: 'SISTec' }], frontend needs adjustment.
        // Let's return array of names to make it easy, or array of objects.
        // Returning standard JSON array of objects is best practice.
        res.status(200).json(institutions);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch institutions' });
    }
});

// CREATE Institution
router.post('/', async (req, res) => {
    try {
        const { name } = req.body;
        if (!name) return res.status(400).json({ message: 'Name is required' });

        const existing = await Institution.findOne({ name });
        if (existing) return res.status(400).json({ message: 'Institute already exists' });

        const inst = new Institution({ name });
        await inst.save();
        res.status(201).json(inst);
    } catch (error) {
        console.error('Create Institution Error:', error);
        res.status(500).json({ message: 'Failed to create institution' });
    }
});

// DELETE Institution
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await Institution.findByIdAndDelete(id);
        res.status(200).json({ message: 'Deleted' });
    } catch (error) {
        console.error('Delete Institution Error:', error);
        res.status(500).json({ message: 'Failed to delete' });
    }
});

// SEED Institutions (Helper to init DB)
router.post('/seed', async (req, res) => {
    const initialInstitutions = [
        "SISTec-R(Ratibad)",
        "SISTec-E(Ratibad)",
        "SISTec (Gandhi Nagar)",
        "SPS (Saket Nagar)",
        "SPS (Gandhi Nagar)",
        "SPS (Rohit Nagar)",
        "SPS (Ratibad)",
        "SPS (Katara Extension)",
        "SPS (Dwarka Dham)",
        "SIPTec (Pharmacy)"
    ];

    try {
        await Institution.deleteMany({});
        const docs = initialInstitutions.map(name => ({ name }));
        await Institution.insertMany(docs);
        res.status(201).json({ message: "Seeded institutions" });
    } catch (error) {
        res.status(500).json({ message: "Error seeding" });
    }
});

export default router;
