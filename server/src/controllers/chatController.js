const Chat = require('../models/Chat');
const Project = require('../models/Project');
const { searchSimilarEmbeddings } = require('../services/embeddingService');
const { getGroqClient } = require('../ai/groqClient');

// @desc    Send a message to the context-aware AI assistant
// @route   POST /api/chat
// @access  Private
const sendMessageToChat = async (req, res) => {
  const { projectId, userMessage } = req.body;

  try {
    if (!projectId || !userMessage) {
      return res.status(400).json({ message: 'Project ID and message are required.' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    // 1. Fetch relevant codebase context from embeddings
    const similarFiles = await searchSimilarEmbeddings(projectId, userMessage, 'source_code', 2);
    const similarTests = await searchSimilarEmbeddings(projectId, userMessage, 'test_case', 1);

    let context = 'No direct matches found in codebase. ';
    if (similarFiles.length > 0 || similarTests.length > 0) {
      context = 'Here is the relevant codebase context:\n';
      similarFiles.forEach((file, idx) => {
        context += `\n### File: ${file.metadata.filePath || 'Unknown'}\n\`\`\`\n${file.content}\n\`\`\`\n`;
      });
      similarTests.forEach((test, idx) => {
        context += `\n### Previous Generated Test Case:\n\`\`\`\n${test.content}\n\`\`\`\n`;
      });
    }

    // 2. Fetch past chat logs for conversation memory
    const history = await Chat.find({ projectId }).sort({ createdAt: -1 }).limit(6);
    
    // Reverse to chronological order
    const formattedHistory = history.reverse().map(msg => [
      { role: 'user', content: msg.userMessage },
      { role: 'assistant', content: msg.assistantMessage }
    ]).flat();

    // 3. Assemble Groq prompts
    const systemPrompt = `You are TestGenAI's developer chat assistant.
You help software developers analyze, write, and improve test suites.
You have direct read access to the project's codebase, structural overview, and previous test cases.
Answer the developer's request accurately, reference their specific files, write code if asked, and point out coverage gaps.
Maintain an authoritative, helpful, and concise developer tone.

### Project Details:
- Name: ${project.projectName}
- Stack: ${project.detectedTechnologies.join(', ')}
- Summary: ${project.repositorySummary.architectureSummary}

### Context:
${context}`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...formattedHistory,
      { role: 'user', content: userMessage }
    ];

    console.log(`Sending prompt to chat assistant. Project: ${project.projectName}`);

    // 4. Request Groq Completion
    const client = getGroqClient();
    const completion = await client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages,
      temperature: 0.3,
    });

    const assistantMessage = completion.choices[0].message.content;

    // 5. Save chat in database
    const newChat = await Chat.create({
      projectId,
      userMessage,
      assistantMessage,
    });

    res.status(201).json(newChat);
  } catch (error) {
    console.error('Chat error:', error.message);
    res.status(500).json({ message: error.message || 'Error processing assistant chat response' });
  }
};

// @desc    Get chat logs for a project
// @route   GET /api/chat/:projectId
// @access  Private
const getChatHistory = async (req, res) => {
  try {
    const history = await Chat.find({ projectId: req.params.projectId }).sort({ createdAt: 1 });
    res.json(history);
  } catch (error) {
    console.error('Chat history fetch error:', error.message);
    res.status(500).json({ message: 'Error retrieving chat history' });
  }
};

module.exports = {
  sendMessageToChat,
  getChatHistory,
};
