// The core Express server setup, CORS configuration, and route mounting

const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors()); // Allow requests from your React frontend
app.use(express.json()); // Parse incoming JSON payloads 
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies

// Serve static files from the 'uploads' directory
// This allows the frontend to access images via URLs like http://localhost:5000/uploads/profiles/image.jpg
app.use('/uploads', express.static('uploads'));

// We removed the local Pool creation from here because it is now handled cleanly in config/db.js
// It will be initialized automatically when routes import it.

// Basic route to test the server
app.get('/', (req, res) => {
  res.send('Twitter Clone API is running!');
});

// --- Route Imports ---
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const postRoutes = require('./routes/posts');
const followRoutes = require('./routes/follows');
const feedRoutes = require('./routes/feed');
const likeRoutes = require('./routes/likes');
const commentRoutes = require('./routes/comments');

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/follows', followRoutes);
app.use('/api/feed', feedRoutes);
app.use('/api/likes', likeRoutes);
app.use('/api/comments', commentRoutes);

// Start the server
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
}); 