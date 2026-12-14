// Handles profile viewing, editing, image uploads, and search.

const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

// @route   GET /api/users/:username
// @desc    Get user profile by username (Public)
router.get('/:username', async (req, res) => {
    try {
        const { username } = req.params;

        const userQuery = `
            SELECT id, username, display_name, bio, profile_image_url, created_at
            FROM users
            WHERE username = $1
        `;
        const userResult = await pool.query(userQuery, [username]);

        if (userResult.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const user = userResult.rows[0];

        // Get follower count
        const followersQuery = `SELECT COUNT(*) FROM follows WHERE following_id = $1`;
        const followersResult = await pool.query(followersQuery, [user.id]);
        user.followers_count = parseInt(followersResult.rows[0].count);

        // Get following count
        const followingQuery = `SELECT COUNT(*) FROM follows WHERE follower_id = $1`;
        const followingResult = await pool.query(followingQuery, [user.id]);
        user.following_count = parseInt(followingResult.rows[0].count);

        res.json(user);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/users/search/query
// @desc    Search users by username or display name (Public)
router.get('/search/query', async (req, res) => {
    try {
        const { q } = req.query;
        if (!q) {
             return res.status(400).json({ error: 'Search query is required' });
        }

        const searchQuery = `
            SELECT id, username, display_name, bio, profile_image_url
            FROM users
            WHERE username ILIKE $1 OR display_name ILIKE $1
            LIMIT 20
        `;
        // Use wildcards for partial matching
        const values = [`%${q}%`];
        
        const result = await pool.query(searchQuery, values);
        res.json(result.rows);

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   PUT /api/users/profile
// @desc    Update user bio and display name (Protected)
router.put('/profile', verifyToken, async (req, res) => {
    try {
        const { display_name, bio } = req.body;
        const userId = req.user.id; // From the verifyToken middleware

        const updateQuery = `
            UPDATE users
            SET display_name = COALESCE($1, display_name),
                bio = COALESCE($2, bio)
            WHERE id = $3
            RETURNING id, username, display_name, bio, profile_image_url
        `;
        
        const values = [display_name, bio, userId];
        const result = await pool.query(updateQuery, values);

        res.json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   POST /api/users/profile/image
// @desc    Upload or update profile picture (Protected)
// We use the 'upload.single' middleware from multer, looking for a field named 'image'
router.post('/profile/image', verifyToken, upload.single('image'), async (req, res) => {
    try {
        const userId = req.user.id;
        
        if (!req.file) {
            return res.status(400).json({ error: 'Please upload an image file.' });
        }

        // Construct the URL to save in the database
        // req.file.path will look like "uploads/profiles/image-1234.jpg"
        // In a real production app, this would be an S3 bucket URL
        const imageUrl = `/${req.file.path.replace(/\\/g, '/')}`; // Ensure forward slashes for URLs

        const updateQuery = `
            UPDATE users
            SET profile_image_url = $1
            WHERE id = $2
            RETURNING id, username, profile_image_url
        `;
        
        const result = await pool.query(updateQuery, [imageUrl, userId]);

        res.json(result.rows[0]);
    } catch (err) {
         console.error(err.message);
         res.status(500).send('Server Error');
    }
});

module.exports = router;