const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const upload = require('../middlewares/uploadMiddleware');
const {
  uploadRepository,
  importGithubRepository,
} = require('../controllers/repositoryController');

router.use(protect); // Secure endpoints

// ZIP file upload route
router.post('/upload', upload.single('file'), uploadRepository);

// GitHub repository import route
router.post('/github', importGithubRepository);

module.exports = router;
