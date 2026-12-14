// Handles creating tweets, attaching images, fetching user posts, and deleting posts.

const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

// @route   POST /api/posts
// @desc    Create a new post with optional image and follower-only privacy
router.post('/', verifyToken, upload.single('image'), async (req, res) => {
  try {
    // Extract the new is_follower_only field from the request body
    const { content, is_follower_only } = req.body;
    const userId = req.user.id;

    if (!content) {
      return res.status(400).json({ error: 'Post content is required' });
    }

    let imageUrl = null;
    if (req.file) {
      imageUrl = `/${req.file.path.replace(/\\/g, '/')}`; 
    }

    // FormData sends booleans as strings, so we convert it back to a strict boolean
    const isFollowerOnly = is_follower_only === 'true';

    // Insert the post with the privacy setting
    const insertQuery = `
      INSERT INTO posts (user_id, content, image_url, is_follower_only)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `;
    
    const result = await pool.query(insertQuery, [userId, content, imageUrl, isFollowerOnly]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/posts/:id
// @desc    Get a specific post by ID with author details (Public)
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const postQuery = `
            SELECT 
                p.id, p.content, p.image_url, p.created_at,
                u.id AS author_id, u.username, u.display_name, u.profile_image_url
            FROM posts p
            JOIN users u ON p.user_id = u.id
            WHERE p.id = $1
        `;
        const result = await pool.query(postQuery, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Post not found' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/posts/user/:username
// @desc    Get all posts made by a specific user (Protected for privacy checks)
router.get('/user/:username', verifyToken, async (req, res) => {
  try {
    const { username } = req.params;
    const requesterId = req.user.id; 

    // Added likes_count and is_liked subqueries to match the feed query
    const userPostsQuery = `
      SELECT 
        p.id, p.content, p.image_url, p.created_at, p.is_follower_only,
        u.username, u.display_name, u.profile_image_url,
        (SELECT COUNT(*) FROM likes WHERE post_id = p.id) AS likes_count,
        EXISTS(SELECT 1 FROM likes WHERE post_id = p.id AND user_id = $2) AS is_liked
      FROM posts p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN follows f ON p.user_id = f.following_id AND f.follower_id = $2
      WHERE u.username = $1 
        AND (p.is_follower_only = FALSE OR f.follower_id = $2 OR p.user_id = $2)
      ORDER BY p.created_at DESC
    `;
    const result = await pool.query(userPostsQuery, [username, requesterId]);
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   DELETE /api/posts/:id
// @desc    Delete a post by ID (Protected - only owner can delete)
router.delete('/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id; // Logged in user

        // 1. Check if the post exists and belongs to the user
        const checkPostQuery = `SELECT * FROM posts WHERE id = $1`;
        const checkResult = await pool.query(checkPostQuery, [id]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({ error: 'Post not found' });
        }

        if (checkResult.rows[0].user_id !== userId) {
            return res.status(403).json({ error: 'Unauthorized to delete this post' });
        }

        // 2. Delete the post
        const deleteQuery = `DELETE FROM posts WHERE id = $1`;
        await pool.query(deleteQuery, [id]);

        // Note: Because we used "ON DELETE CASCADE" in your SQL schema,
        // any likes or comments associated with this post will automatically be deleted by PostgreSQL!

        res.json({ message: 'Post deleted successfully' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;