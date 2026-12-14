// Handles the social graph (following/unfollowing other users).

const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');

// @route   POST /api/follows/:userId
// @desc    Follow a user (Protected)
router.post('/:userId', verifyToken, async (req, res) => {
    try {
        const followerId = req.user.id; // The logged-in user
        const followingId = req.params.userId; // The user they want to follow

        // Prevent users from following themselves
        if (followerId.toString() === followingId.toString()) {
            return res.status(400).json({ error: 'You cannot follow yourself' });
        }

        // Check if the user to follow actually exists
        const userCheck = await pool.query('SELECT id FROM users WHERE id = $1', [followingId]);
        if (userCheck.rows.length === 0) {
            return res.status(404).json({ error: 'User to follow not found' });
        }

        // Insert into the follows table
        // We use ON CONFLICT DO NOTHING to prevent errors if they are already following
        const followQuery = `
            INSERT INTO follows (follower_id, following_id)
            VALUES ($1, $2)
            ON CONFLICT (follower_id, following_id) DO NOTHING
            RETURNING *;
        `;
        const result = await pool.query(followQuery, [followerId, followingId]);

        if (result.rows.length === 0) {
            return res.status(400).json({ message: 'You are already following this user' });
        }

        res.status(201).json({ message: 'User followed successfully' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   DELETE /api/follows/:userId
// @desc    Unfollow a user (Protected)
router.delete('/:userId', verifyToken, async (req, res) => {
    try {
        const followerId = req.user.id;
        const followingId = req.params.userId;

        const deleteQuery = `
            DELETE FROM follows
            WHERE follower_id = $1 AND following_id = $2
            RETURNING *;
        `;
        const result = await pool.query(deleteQuery, [followerId, followingId]);

        if (result.rows.length === 0) {
            return res.status(400).json({ error: 'You are not following this user' });
        }

        res.json({ message: 'User unfollowed successfully' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/follows/:userId/followers
// @desc    Get all users following a specific user (Public)
router.get('/:userId/followers', async (req, res) => {
    try {
        const { userId } = req.params;

        const followersQuery = `
            SELECT u.id, u.username, u.display_name, u.profile_image_url, u.bio
            FROM users u
            JOIN follows f ON u.id = f.follower_id
            WHERE f.following_id = $1
            ORDER BY f.created_at DESC
        `;
        const result = await pool.query(followersQuery, [userId]);

        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/follows/:userId/following
// @desc    Get all users a specific user is following (Public)
router.get('/:userId/following', async (req, res) => {
    try {
        const { userId } = req.params;

        const followingQuery = `
            SELECT u.id, u.username, u.display_name, u.profile_image_url, u.bio
            FROM users u
            JOIN follows f ON u.id = f.following_id
            WHERE f.follower_id = $1
            ORDER BY f.created_at DESC
        `;
        const result = await pool.query(followingQuery, [userId]);

        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
