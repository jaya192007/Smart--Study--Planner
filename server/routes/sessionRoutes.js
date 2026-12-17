
const express = require('express');
const StudySession = require('../models/StudySession');
const jwt = require('jsonwebtoken');

const router = express.Router();

// AUTHENTICATION MIDDLEWARE
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access denied. Please login.' });
  }

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = verified.id;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};

// GET ALL SESSIONS
router.get('/', verifyToken, async (req, res) => {
  try {
    const sessions = await StudySession.find({ user: req.userId });
    res.json(sessions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ADD SESSION
router.post('/', verifyToken, async (req, res) => {
  try {
    const session = await StudySession.create({
      ...req.body,
      user: req.userId
    });

    res.status(201).json(session);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// UPDATE SESSION
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const session = await StudySession.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      req.body,
      { new: true, runValidators: true }
    );

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    res.json(session);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE SESSION
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const session = await StudySession.findOneAndDelete({
      _id: req.params.id,
      user: req.userId
    });

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    res.json({ message: 'Session deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
