const Embedding = require('../models/Embedding');
const { vectorize, cosineSimilarity } = require('../embeddings/vectorizer');

/**
 * Generates and stores a new embedding in MongoDB
 */
const saveEmbedding = async (projectId, content, metadata) => {
  try {
    const vector = vectorize(content);
    const emb = await Embedding.create({
      projectId,
      embedding: vector,
      content,
      metadata,
    });
    return emb;
  } catch (error) {
    console.error('Error saving embedding:', error.message);
    throw error;
  }
};

/**
 * Performs semantic similarity search on project embeddings
 */
const searchSimilarEmbeddings = async (projectId, queryText, dataType = 'source_code', limit = 3) => {
  try {
    const queryVector = vectorize(queryText);

    // Fetch all embeddings for this project and dataType
    const candidates = await Embedding.find({
      projectId,
      'metadata.dataType': dataType,
    });

    if (candidates.length === 0) {
      return [];
    }

    // Map candidates to their similarity scores
    const scored = candidates.map(cand => {
      const score = cosineSimilarity(queryVector, cand.embedding);
      return {
        content: cand.content,
        metadata: cand.metadata,
        score,
      };
    });

    // Sort by score descending and return top matches
    scored.sort((a, b) => b.score - a.score);

    return scored.slice(0, limit);
  } catch (error) {
    console.error('Error searching embeddings:', error.message);
    return [];
  }
};

module.exports = {
  saveEmbedding,
  searchSimilarEmbeddings,
};
