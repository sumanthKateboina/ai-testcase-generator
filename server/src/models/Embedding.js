const mongoose = require('mongoose');

const EmbeddingSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
  },
  embedding: {
    type: [Number], // Stored as array of floats
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  metadata: {
    filePath: String,
    fileType: String,
    dataType: {
      type: String,
      enum: ['source_code', 'test_case'],
      default: 'source_code',
    },
    language: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Embedding', EmbeddingSchema);
