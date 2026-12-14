// Executes the complex JOIN query to generate a customized chronological timeline.

const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');

// @route   GET /api/feed
// @desc    Get global timeline, enforcing follower-only privacy rules
router.get('/', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id; 

    // The updated SQL logic checks three conditions for visibility:
    // 1. The post is completely public (is_follower_only = FALSE)
    // 2. The post is private, but the logged-in user follows the author
    // 3. The post belongs to the logged-in user
    const feedQuery = `
      SELECT 
        p.id, p.content, p.image_url, p.created_at, p.is_follower_only,
        u.id AS author_id, u.username, u.display_name, u.profile_image_url,
        (SELECT COUNT(*) FROM likes WHERE post_id = p.id) AS likes_count,
        EXISTS(SELECT 1 FROM likes WHERE post_id = p.id AND user_id = $1) AS is_liked
      FROM posts p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN follows f ON p.user_id = f.following_id AND f.follower_id = $1
      WHERE p.is_follower_only = FALSE OR f.follower_id = $1 OR p.user_id = $1
      ORDER BY p.created_at DESC 
      LIMIT 50; 
    `;
    
    const result = await pool.query(feedQuery, [userId]);
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;