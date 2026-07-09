const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const {
  sendMessageToChat,
  getChatHistory,
} = require('../controllers/chatController');

router.use(protect); // Secure endpoints

router.post('/', sendMessageToChat);
router.get('/:projectId', getChatHistory);

module.exports = router;
