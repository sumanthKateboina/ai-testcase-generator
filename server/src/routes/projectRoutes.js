const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const {
  createProject,
  getProjects,
  getProjectById,
  deleteProject,
} = require('../controllers/projectController');

router.use(protect); // Secure all project endpoints

router.route('/')
  .post(createProject)
  .get(getProjects);

router.route('/:id')
  .get(getProjectById)
  .delete(deleteProject);

module.exports = router;
