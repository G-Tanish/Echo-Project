// Protects specific API endpoints by validating JSON Web Tokens (JWT).

const jwt = require('jsonwebtoken');

// This middleware function protects specific routes. 
// It ensures the user has a valid JWT token before letting them proceed.
const verifyToken = (req, res, next) => {
    // Check if the Authorization header is present in the request
    const authHeader = req.header('Authorization');
    
    if (!authHeader) {
        return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    try {
        // Tokens are usually sent as "Bearer <token>". We split the string to get just the token.
        const token = authHeader.split(' ')[1];
        
        // Verify the token using our secret key
        // Note: You must add JWT_SECRET to your .env file!
        const verified = jwt.verify(token, process.env.JWT_SECRET);
        
        // Add the verified user payload (which contains their ID) to the request object
        req.user = verified; 
        
        // Proceed to the actual route handler
        next();
    } catch (err) {
        res.status(400).json({ error: 'Invalid token.' });
    }
};

module.exports = verifyToken;