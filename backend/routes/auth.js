const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// @route   POST /api/auth/register
// @desc    Store pending user and email OTP
router.post('/register', async (req, res) => {
  try {
    const { email, username, display_name, password } = req.body;
    
    // Check if user already exists in main table
    const existingUser = await pool.query('SELECT * FROM users WHERE email = $1 OR username = $2', [email, username]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'Email or username already in use.' });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);
    
    const otpCode = generateOTP();
    const expiresAt = new Date(Date.now() + 15 * 60000);

    // Upsert into temporary verifications table
    await pool.query(
      `INSERT INTO otp_verifications (email, username, display_name, password_hash, otp_code, expires_at) 
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO UPDATE SET 
       username = $2, display_name = $3, password_hash = $4, otp_code = $5, expires_at = $6`,
      [email, username, display_name, password_hash, otpCode, expiresAt]
    );

    const mailOptions = {
      from: `"Echo Campus" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Verify your Echo Account',
      html: `<h2>Welcome to Echo!</h2><p>Your verification code is: <b>${otpCode}</b></p><p>Expires in 15 minutes.</p>`
    };
    await transporter.sendMail(mailOptions);
    
    res.status(200).json({ message: 'OTP sent. Please check your email.', email });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server Error during registration.' });
  }
});

// @route   POST /api/auth/verify-otp
// @desc    Validate OTP and finalize account creation
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp_code } = req.body;
    const pendingUser = await pool.query(
      'SELECT * FROM otp_verifications WHERE email = $1 AND otp_code = $2 AND expires_at > NOW()',
      [email, otp_code]
    );

    if (pendingUser.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired verification code.' });
    }

    const user = pendingUser.rows[0];
    
    // Move user to main table
    await pool.query(
      'INSERT INTO users (email, username, display_name, password_hash) VALUES ($1, $2, $3, $4)',
      [user.email, user.username, user.display_name, user.password_hash]
    );
    
    // Clean up
    await pool.query('DELETE FROM otp_verifications WHERE email = $1', [email]);

    res.status(201).json({ message: 'Account verified successfully. You can now log in.' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   POST /api/auth/login
// @desc    Login user and generate JWT token
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (user.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const validPassword = await bcrypt.compare(password, user.rows[0].password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = jwt.sign({ id: user.rows[0].id }, process.env.JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: { id: user.rows[0].id, username: user.rows[0].username } });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    Send OTP for password reset
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    
    if (user.rows.length === 0) {
      return res.status(404).json({ error: 'No account found with that email.' });
    }

    const otpCode = generateOTP();
    const expiresAt = new Date(Date.now() + 15 * 60000);

    await pool.query(
      `INSERT INTO password_resets (email, otp_code, expires_at) VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET otp_code = $2, expires_at = $3`,
      [email, otpCode, expiresAt]
    );

    const mailOptions = {
      from: `"Echo Campus" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Reset your Echo Password',
      html: `<p>Your password reset code is: <b>${otpCode}</b></p><p>Expires in 15 minutes.</p>`
    };
    await transporter.sendMail(mailOptions);

    res.json({ message: 'Password reset code sent to email.' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   POST /api/auth/reset-password
// @desc    Validate OTP and set new password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp_code, new_password } = req.body;

    const resetRecord = await pool.query(
      'SELECT * FROM password_resets WHERE email = $1 AND otp_code = $2 AND expires_at > NOW()',
      [email, otp_code]
    );

    if (resetRecord.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired reset code.' });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(new_password, salt);

    await pool.query('UPDATE users SET password_hash = $1 WHERE email = $2', [password_hash, email]);
    await pool.query('DELETE FROM password_resets WHERE email = $1', [email]);

    res.json({ message: 'Password updated successfully. You can now log in.' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server Error' });
  }
});

module.exports = router;