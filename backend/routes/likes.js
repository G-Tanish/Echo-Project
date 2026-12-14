// Handles the POST request that toggles a like on or off depending on whether the record already exists.

const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');

// @route   POST /api/likes/:postId
// @desc    Toggle a like on a post (Protected)
router.post('/:postId', verifyToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.id;

    // Check if the like already exists
    const checkQuery = 'SELECT * FROM likes WHERE user_id = $1 AND post_id = $2';
    const checkResult = await pool.query(checkQuery, [userId, postId]);

    if (checkResult.rows.length > 0) {
      // User already liked it, so remove the like (Unlike)
      await pool.query('DELETE FROM likes WHERE user_id = $1 AND post_id = $2', [userId, postId]);
      res.json({ liked: false });
    } else {
      // User hasn't liked it, so insert the like
      await pool.query('INSERT INTO likes (user_id, post_id) VALUES ($1, $2)', [userId, postId]);
      res.json({ liked: true });
    }
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;