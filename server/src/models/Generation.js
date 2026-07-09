const mongoose = require('mongoose');

const GenerationSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
  },
  generationType: {
    type: String,
    enum: ['unit', 'integration', 'api', 'edge-case', 'validation', 'negative'],
    required: true,
  },
  generatedContent: {
    type: String,
    required: true,
  },
  qualityScore: {
    type: Number,
    min: 0,
    max: 5,
    default: 0,
  },
  feedback: {
    liked: {
      type: Boolean,
      default: null,
    },
    comments: {
      type: String,
      default: '',
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Generation', GenerationSchema);
