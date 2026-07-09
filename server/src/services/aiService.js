const { getGroqClient } = require('../ai/groqClient');
const Project = require('../models/Project');
const Generation = require('../models/Generation');
const { searchSimilarEmbeddings, saveEmbedding } = require('./embeddingService');

/**
 * Builds system and user prompts and calls Groq to generate tests
 */
const generateTestCases = async (projectId, filePath, fileContent, generationType, instructions = '') => {
  try {
    const project = await Project.findById(projectId);
    if (!project) throw new Error('Project not found');

    const client = getGroqClient();

    // 1. Fetch relevant historical embeddings for context enhancement
    // We search for similar test cases to maintain formatting or patterns (few-shot context)
    const similarTests = await searchSimilarEmbeddings(projectId, fileContent, 'test_case', 2);
    let historicalContext = '';
    if (similarTests && similarTests.length > 0) {
      historicalContext = similarTests.map((t, idx) => 
        `### Reference Test Suite ${idx + 1}:\n${t.content}\n`
      ).join('\n');
    }

    // 2. Determine target framework
    const tech = project.detectedTechnologies || [];
    let framework = 'Jest';
    if (tech.includes('React')) {
      framework = tech.includes('Vitest') ? 'Vitest & React Testing Library' : 'Jest & React Testing Library';
    } else if (tech.includes('Go')) {
      framework = 'testing package (Go standard library)';
    } else if (tech.includes('Python')) {
      framework = 'pytest';
    }

    // 3. Assemble prompt
    const systemPrompt = `You are a professional, senior software QA engineering agent.
Your goal is to write high-fidelity, production-grade test cases for the provided code snippet.
Follow all user guidelines, follow standard coding practices, use appropriate assertions, and handle edge cases.
Always output the test suite inside a single markdown code block containing complete, executable code. Do not output placeholders.
Target framework: ${framework}`;

    let userPrompt = `Generate a ${generationType.toUpperCase()} test suite for the file "${filePath}".

### Source Code:
\`\`\`
${fileContent}
\`\`\`
`;

    if (historicalContext) {
      userPrompt += `\n### Reference historical tests to align style and conventions:\n${historicalContext}\n`;
    }

    if (instructions) {
      userPrompt += `\n### Custom Guidelines and Instructions:\n${instructions}\n`;
    }

    userPrompt += `\nWrite the complete test code now. Include import statements, mocks, setup/teardown if required, and clean assertions.`;

    console.log(`Calling Groq API for test generation. Model: llama-3.3-70b-versatile, file: ${filePath}`);

    // 4. Invoke LLM
    const completion = await client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.1, // low temperature for precise code generation
    });

    const generatedContent = completion.choices[0].message.content;

    // 5. Save generation in DB
    const generation = await Generation.create({
      projectId,
      generationType,
      generatedContent,
    });

    // 6. Vectorize and save the newly generated test suite as a historical reference embedding
    await saveEmbedding(projectId, generatedContent, {
      filePath: filePath + '.test',
      fileType: 'test_case',
      dataType: 'test_case',
      language: filePath.split('.').pop(),
    });

    return generation;
  } catch (error) {
    console.error('Error in AI test generation:', error.message);
    throw error;
  }
};

/**
 * Regenerates test cases based on previous content and feedback guidelines
 */
const regenerateTestCases = async (projectId, generationId, feedback = '') => {
  try {
    const generation = await Generation.findById(generationId);
    if (!generation) throw new Error('Generation not found');

    const client = getGroqClient();

    const systemPrompt = `You are a professional software QA engineering agent.
You need to refine and regenerate an existing test suite based on user feedback.
Preserve the correct structure and focus on addressing the comments exactly.
Always output the entire updated test suite in a single markdown code block.`;

    const userPrompt = `### Original Generated Code:
${generation.generatedContent}

### Required Modifications / Feedback:
${feedback || 'Please review code and optimize assertions, handling edge cases.'}

Regenerate the complete, modified test suite.`;

    console.log(`Calling Groq API for test regeneration. ID: ${generationId}`);

    const completion = await client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.2,
    });

    const regeneratedContent = completion.choices[0].message.content;

    // Update generation
    generation.generatedContent = regeneratedContent;
    await generation.save();

    return generation;
  } catch (error) {
    console.error('Error in AI test regeneration:', error.message);
    throw error;
  }
};

module.exports = {
  generateTestCases,
  regenerateTestCases,
};
