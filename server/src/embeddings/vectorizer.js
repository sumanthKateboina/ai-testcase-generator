/**
 * Pure JavaScript Feature Hashing Vectorizer (Hashing Trick)
 * Outputs L2-normalized dense vectors of length D (default 128)
 */

const D = 128; // Vector dimensions

// Simple string hash function (Fowler-Noll-Vo variant or simple DJB2)
const hashString = (str) => {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i);
  }
  return Math.abs(hash);
};

/**
 * Converts a text string into an L2-normalized dense vector
 * @param {string} text - The content text to vectorize
 * @returns {Array<number>} Dense numerical vector
 */
const vectorize = (text) => {
  if (!text || typeof text !== 'string') {
    return new Array(D).fill(0);
  }

  // Tokenize: split into lowercase alphanumeric words
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 1);

  if (tokens.length === 0) {
    return new Array(D).fill(0);
  }

  const vector = new Array(D).fill(0);

  // Term frequency map
  const tf = {};
  tokens.forEach(token => {
    tf[token] = (tf[token] || 0) + 1;
  });

  // Project tokens into D-dimensional space using the hashing trick
  Object.keys(tf).forEach(token => {
    const count = tf[token];
    const weight = Math.log(1 + count); // Log-scaled term frequency weight

    // 1. Determine index
    const index = hashString(token) % D;

    // 2. Determine sign to prevent hash collision accumulation bias
    const signHash = hashString(token + '_sign') % 2;
    const sign = signHash === 0 ? -1 : 1;

    vector[index] += sign * weight;
  });

  // L2 Normalization: make vector length equal to 1
  let sumOfSquares = 0;
  for (let i = 0; i < D; i++) {
    sumOfSquares += vector[i] * vector[i];
  }

  const magnitude = Math.sqrt(sumOfSquares);

  if (magnitude === 0) {
    return new Array(D).fill(0);
  }

  // Normalize
  for (let i = 0; i < D; i++) {
    vector[i] = Number((vector[i] / magnitude).toFixed(6));
  }

  return vector;
};

/**
 * Calculates the cosine similarity between two vectors
 * @param {Array<number>} vecA 
 * @param {Array<number>} vecB 
 * @returns {number} Similarity score between -1 and 1
 */
const cosineSimilarity = (vecA, vecB) => {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  
  // Since both vectors are L2-normalized, the cosine similarity is simply their dot product
  let dotProduct = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
  }
  
  return dotProduct;
};

module.exports = {
  vectorize,
  cosineSimilarity,
};
