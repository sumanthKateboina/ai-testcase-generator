const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const {
  generateTests,
  regenerateTests,
  submitFeedback,
} = require('../controllers/generateController');

router.use(protect); // Secure routes

router.post('/tests', generateTests);
router.post('/regenerate', regenerateTests);
router.post('/feedback', submitFeedback);

module.exports = router;
