// handle the GET and POST requests for comments.

const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const verifyToken = require('../middleware/authMiddleware');

// @route   GET /api/comments/:postId
// @desc    Get all comments for a specific post (Public/Protected depending on feed visibility)
router.get('/:postId', async (req, res) => {
  try {
    const { postId } = req.params;
    const query = `
      SELECT c.id, c.content, c.created_at, 
             u.username, u.display_name, u.profile_image_url
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.post_id = $1
      ORDER BY c.created_at ASC;
    `;
    const result = await pool.query(query, [postId]);
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/comments/:postId
// @desc    Add a comment to a post (Protected)
router.post('/:postId', verifyToken, async (req, res) => {
  try {
    const { postId } = req.params;
    const { content } = req.body;
    const userId = req.user.id;

    if (!content.trim()) {
      return res.status(400).json({ error: 'Comment cannot be empty' });
    }

    // Insert the new comment
    const insertQuery = `
      INSERT INTO comments (post_id, user_id, content) 
      VALUES ($1, $2, $3) RETURNING id;
    `;
    const insertResult = await pool.query(insertQuery, [postId, userId, content]);
    const newCommentId = insertResult.rows[0].id;

    // Fetch the newly created comment with the user's profile data to return to the frontend
    const fetchQuery = `
      SELECT c.id, c.content, c.created_at, 
             u.username, u.display_name, u.profile_image_url
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.id = $1;
    `;
    const newComment = await pool.query(fetchQuery, [newCommentId]);
    
    res.status(201).json(newComment.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;