const Project = require('../models/Project');
const { parseZipRepository } = require('../parsing/repoParser');
const { saveEmbedding } = require('../services/embeddingService');
const axios = require('axios');

// @desc    Upload repository as ZIP
// @route   POST /api/repositories/upload
// @access  Private
const uploadRepository = async (req, res) => {
  const { projectName } = req.body;

  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a ZIP file' });
    }

    if (!projectName) {
      return res.status(400).json({ message: 'Project name is required' });
    }

    // 1. Parse ZIP in memory
    const parsedRepo = parseZipRepository(req.file.buffer);

    // 2. Create Project document
    const project = await Project.create({
      userId: req.user._id,
      projectName,
      repositoryUrl: '',
      detectedTechnologies: parsedRepo.detectedTechnologies,
      repositorySummary: {
        folderStructure: parsedRepo.folderStructure,
        routes: parsedRepo.routes,
        models: parsedRepo.models,
        architectureSummary: parsedRepo.architectureSummary
      }
    });

    // 3. Save all files in Embedding collection as source_code data type
    for (const file of parsedRepo.files) {
      // Don't save files that are too huge to avoid overloading database
      if (file.content.length > 100000) continue; 
      
      await saveEmbedding(project._id, file.content, {
        filePath: file.path,
        fileType: file.extension,
        dataType: 'source_code',
        language: file.extension,
      });
    }

    res.status(201).json(project);
  } catch (error) {
    console.error('ZIP upload error:', error.message);
    res.status(500).json({ message: 'Error parsing and saving repository' });
  }
};

// @desc    Import public GitHub repository
// @route   POST /api/repositories/github
// @access  Private
const importGithubRepository = async (req, res) => {
  const { projectName, repositoryUrl } = req.body;

  try {
    if (!projectName || !repositoryUrl) {
      return res.status(400).json({ message: 'Project name and Repository URL are required' });
    }

    // Parse GitHub owner and repo name from URL
    // e.g. https://github.com/expressjs/express
    const githubRegex = /github\.com\/([^\/]+)\/([^\/\s\?#]+)/;
    const match = repositoryUrl.match(githubRegex);
    if (!match) {
      return res.status(400).json({ message: 'Invalid GitHub repository URL. Must be a public repo link.' });
    }

    const owner = match[1];
    const repo = match[2].replace('.git', '');

    console.log(`Downloading zipball for public GitHub repo: ${owner}/${repo}`);

    // Download repository as zipball from GitHub
    const downloadUrl = `https://api.github.com/repos/${owner}/${repo}/zipball`;
    
    let zipResponse;
    try {
      zipResponse = await axios.get(downloadUrl, {
        responseType: 'arraybuffer',
        headers: {
          'User-Agent': 'TestGenAI-App'
        }
      });
    } catch (apiError) {
      console.error('GitHub zipball API fetch error:', apiError.message);
      return res.status(400).json({ message: 'Failed to download GitHub repository. Make sure the repository is public and exists.' });
    }

    const zipBuffer = Buffer.from(zipResponse.data);

    // 1. Parse ZIP in memory
    const parsedRepo = parseZipRepository(zipBuffer);

    // 2. Create Project
    const project = await Project.create({
      userId: req.user._id,
      projectName,
      repositoryUrl,
      detectedTechnologies: parsedRepo.detectedTechnologies,
      repositorySummary: {
        folderStructure: parsedRepo.folderStructure,
        routes: parsedRepo.routes,
        models: parsedRepo.models,
        architectureSummary: parsedRepo.architectureSummary
      }
    });

    // 3. Save files
    for (const file of parsedRepo.files) {
      if (file.content.length > 100000) continue;
      await saveEmbedding(project._id, file.content, {
        filePath: file.path,
        fileType: file.extension,
        dataType: 'source_code',
        language: file.extension,
      });
    }

    res.status(201).json(project);
  } catch (error) {
    console.error('GitHub import error:', error.message);
    res.status(500).json({ message: 'Error importing and analyzing GitHub repository' });
  }
};

module.exports = {
  uploadRepository,
  importGithubRepository,
};
