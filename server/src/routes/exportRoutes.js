const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const {
  exportMarkdown,
  exportJson,
  exportPdf,
} = require('../controllers/exportController');

router.use(protect); // Secure routes

router.get('/markdown/:projectId', exportMarkdown);
router.get('/json/:projectId', exportJson);
router.get('/pdf/:projectId', exportPdf);

module.exports = router;
