const { generateTestCases, regenerateTestCases } = require('../services/aiService');
const Embedding = require('../models/Embedding');
const Generation = require('../models/Generation');

// @desc    Generate test suite for a specific file
// @route   POST /api/generate/tests
// @access  Private
const generateTests = async (req, res) => {
  const { projectId, filePath, generationType, instructions } = req.body;

  try {
    if (!projectId || !filePath || !generationType) {
      return res.status(400).json({ message: 'Project ID, File Path, and Generation Type are required.' });
    }

    // 1. Fetch file content from our parsed database (stored in the Embedding collection)
    const fileSource = await Embedding.findOne({
      projectId,
      'metadata.filePath': filePath,
      'metadata.dataType': 'source_code'
    });

    if (!fileSource) {
      return res.status(404).json({ message: `Source code for file "${filePath}" not found in project context. Please re-upload or select a valid file.` });
    }

    // 2. Call AI generate
    const generation = await generateTestCases(
      projectId,
      filePath,
      fileSource.content,
      generationType,
      instructions
    );

    res.status(201).json(generation);
  } catch (error) {
    console.error('Test generation error:', error.message);
    res.status(500).json({ message: error.message || 'Error generating test cases' });
  }
};

// @desc    Regenerate test cases with feedback adjustments
// @route   POST /api/generate/regenerate
// @access  Private
const regenerateTests = async (req, res) => {
  const { projectId, generationId, feedback } = req.body;

  try {
    if (!generationId) {
      return res.status(400).json({ message: 'Generation ID is required.' });
    }

    const updatedGen = await regenerateTestCases(projectId, generationId, feedback);
    res.json(updatedGen);
  } catch (error) {
    console.error('Test regeneration error:', error.message);
    res.status(500).json({ message: error.message || 'Error regenerating test cases' });
  }
};

// @desc    Submit feedback/rating for a generated test
// @route   POST /api/generate/feedback
// @access  Private
const submitFeedback = async (req, res) => {
  const { generationId, liked, comments } = req.body;

  try {
    if (!generationId) {
      return res.status(400).json({ message: 'Generation ID is required.' });
    }

    const generation = await Generation.findById(generationId);
    if (!generation) {
      return res.status(404).json({ message: 'Generation not found' });
    }

    generation.feedback = {
      liked: liked === undefined ? null : liked,
      comments: comments || '',
    };
    
    // Assign simple mock quality score based on liked status
    if (liked === true) {
      generation.qualityScore = 5;
    } else if (liked === false) {
      generation.qualityScore = 1;
    }

    await generation.save();
    res.json({ message: 'Feedback updated successfully', generation });
  } catch (error) {
    console.error('Feedback submit error:', error.message);
    res.status(500).json({ message: 'Error submitting feedback' });
  }
};

module.exports = {
  generateTests,
  regenerateTests,
  submitFeedback,
};
