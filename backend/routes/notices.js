const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { requireAuth, requireStaff } = require('../middleware/auth');

const filePath = path.join(__dirname, '../data/notices.json');

function readNotices() {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}
function writeNotices(notices) {
  fs.writeFileSync(filePath, JSON.stringify(notices, null, 2));
}

// GET all notices — public
router.get('/', (req, res) => {
  try {
    res.json(readNotices());
  } catch (err) {
    res.status(500).json({ error: 'Failed to read notices' });
  }
});

// ADD a notice — staff only
router.post('/', requireAuth, requireStaff, (req, res) => {
  const { tag, message } = req.body;
  try {
    const notices = readNotices();
    const newNotice = { id: Date.now(), tag, message };
    notices.push(newNotice);
    writeNotices(notices);
    res.status(201).json(newNotice);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add notice' });
  }
});

// EDIT a notice — staff only
router.put('/:id', requireAuth, requireStaff, (req, res) => {
  const { id } = req.params;
  const { tag, message } = req.body;
  try {
    const notices = readNotices();
    const idx = notices.findIndex(n => n.id === Number(id));
    if (idx === -1) return res.status(404).json({ error: 'Notice not found' });
    notices[idx] = { id: Number(id), tag, message };
    writeNotices(notices);
    res.json(notices[idx]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update notice' });
  }
});

// DELETE a notice — staff only
router.delete('/:id', requireAuth, requireStaff, (req, res) => {
  const { id } = req.params;
  try {
    let notices = readNotices();
    notices = notices.filter(n => n.id !== Number(id));
    writeNotices(notices);
    res.json({ message: 'Notice deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete notice' });
  }
});

module.exports = router;