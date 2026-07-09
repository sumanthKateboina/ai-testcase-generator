const Project = require('../models/Project');
const Generation = require('../models/Generation');

// @desc    Create a new project
// @route   POST /api/projects
// @access  Private
const createProject = async (req, res) => {
  const { projectName, repositoryUrl } = req.body;

  try {
    if (!projectName) {
      return res.status(400).json({ message: 'Project name is required' });
    }

    const project = await Project.create({
      userId: req.user._id,
      projectName,
      repositoryUrl: repositoryUrl || '',
      detectedTechnologies: [],
      repositorySummary: {
        folderStructure: {},
        routes: [],
        models: [],
        architectureSummary: 'No analysis ran yet. Please upload a repository ZIP file.'
      }
    });

    res.status(201).json(project);
  } catch (error) {
    console.error('Create project error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all user projects
// @route   GET /api/projects
// @access  Private
const getProjects = async (req, res) => {
  try {
    const projects = await Project.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(projects);
  } catch (error) {
    console.error('Get projects error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get project details by ID
// @route   GET /api/projects/:id
// @access  Private
const getProjectById = async (req, res) => {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Get generations associated with this project
    const generations = await Generation.find({ projectId: project._id }).sort({ createdAt: -1 });

    res.json({
      project,
      generations,
    });
  } catch (error) {
    console.error('Get project details error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete a project
// @route   DELETE /api/projects/:id
// @access  Private
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Delete project and all associated generations
    await Project.deleteOne({ _id: project._id });
    await Generation.deleteMany({ projectId: project._id });

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Delete project error:', error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  deleteProject,
};
