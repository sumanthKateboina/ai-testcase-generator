const mongoose = require('mongoose');

const ProjectSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  projectName: {
    type: String,
    required: true,
    trim: true,
  },
  repositoryUrl: {
    type: String,
    trim: true,
    default: '',
  },
  repositorySummary: {
    folderStructure: {
      type: mongoose.Schema.Types.Mixed, // Stores the parsed folder tree
      default: {},
    },
    routes: [
      {
        method: String,
        path: String,
        file: String,
      },
    ],
    models: [
      {
        name: String,
        file: String,
        fields: [String],
      },
    ],
    architectureSummary: {
      type: String,
      default: '',
    },
  },
  detectedTechnologies: {
    type: [String],
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Project', ProjectSchema);
