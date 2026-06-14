import keywordTracking from '../models/keywordTracking.js';
import { trackKeyword } from '../services/keywordTracking.js'; // ✅ fixed path

// Add a keyword to track
export const addKeyword = async (req, res) => {
    try {
        const { keyword, url } = req.body;

        if (!keyword || !url) {
            return res.status(400).json({ success: false, message: 'Keyword and URL are required' });
        }

        let domain;
        try {
            const urlObj = new URL(url.startsWith('http') ? url : `http://${url}`);
            domain = urlObj.hostname;
        } catch (error) {
            return res.status(400).json({ success: false, message: 'Invalid URL format' });
        }

        const existing = await keywordTracking.findOne({ userId: req.user._id, keyword: keyword.toLowerCase().trim(), domain });
        if (existing) {
            return res.status(400).json({ success: false, message: 'Already tracking this keyword for this domain' });
        }

        const tracking = await keywordTracking.create({
            userId: req.user._id,
            keyword: keyword.toLowerCase().trim(),
            url: url.startsWith('http') ? url : `http://${url}`,
            domain,
            status: 'checking',
        });

        res.status(201).json({ success: true, message: 'Keyword added for tracking', data: tracking });

        trackKeyword(tracking).catch(console.error);

    } catch (error) {
        console.error('Add keyword error:', error.message);
        if (error.code === 11000) return res.status(400).json({ success: false, message: 'Already tracking this keyword for this domain' });
        res.status(500).json({ success: false, message: 'Error adding keyword' });
    }
};

// Get all tracked keywords for the user
export const getKeywords = async (req, res) => {
    try {
        const keywords = await keywordTracking.find({ userId: req.user._id }).sort({ createdAt: -1 }).select('-rankHistory');
        res.json({ success: true, keywords });
    } catch(error) {
        console.error('Get keywords error:', error.message);
        res.status(500).json({ success: false, message: 'Error fetching keywords' });
    }
};

// Get single keyword tracking details
export const getKeyword = async (req, res) => {
    try {
        const tracking = await keywordTracking.findOne({ _id: req.params.id, userId: req.user._id });
        if (!tracking) return res.status(404).json({ success: false, message: 'Keyword tracking not found' });
        res.json({ success: true, data: tracking });
    } catch(error) {
        console.error('Get keyword error:', error.message);
        res.status(500).json({ success: false, message: 'Error fetching keyword' });
    }
};

// Manually refresh a keyword's ranking
export const refreshKeyword = async (req, res) => {
    try {
        const tracking = await keywordTracking.findOne({ _id: req.params.id, userId: req.user._id });
        if (!tracking) return res.status(404).json({ success: false, message: 'Keyword tracking not found' });
        tracking.status = 'checking';
        await tracking.save();
        res.json({ success: true, message: 'Keyword refresh started' });

        trackKeyword(tracking).catch(console.error);

    } catch(error) {
        console.error('Refresh keyword error:', error.message);
        res.status(500).json({ success: false, message: 'Error refreshing keyword' });
    }
};

// Delete a tracked keyword
export const deleteKeyword = async (req, res) => {
    try {
        const tracking = await keywordTracking.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
        if (!tracking) return res.status(404).json({ success: false, message: 'Keyword tracking not found' });
        res.json({ success: true, message: 'Keyword tracking deleted' });
    } catch(error) {
        console.error('Delete keyword error:', error.message);
        res.status(500).json({ success: false, message: 'Error deleting keyword' });
    }
};

// Toggle tracking active/inactive
export const toggleKeyword = async (req, res) => {
    try {
        const tracking = await keywordTracking.findOne({ _id: req.params.id, userId: req.user._id });
        if (!tracking) return res.status(404).json({ success: false, message: 'Keyword tracking not found' });
        tracking.active = !tracking.active;
        await tracking.save();
        res.json({ success: true, data: tracking });
    } catch(error) {
        console.error('Toggle keyword error:', error.message);
        res.status(500).json({ success: false, message: 'Error toggling keyword' });
    }
};