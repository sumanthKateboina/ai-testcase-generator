const axios = require('axios');
const AdmZip = require('adm-zip');
const fs = require('fs');
const FormData = require('form-data');

const BASE_URL = 'http://localhost:5000/api';

async function runDemo() {
  console.log('--- STARTING TESTGENAI END-TO-END DEMO SIMULATION ---');

  // 1. Create a mock codebase zip file
  console.log('\n1. Creating a mock Node/Express project ZIP archive...');
  const zip = new AdmZip();

  const packageJson = JSON.stringify({
    name: 'demo-express-service',
    dependencies: {
      express: '^4.18.2',
      mongoose: '^7.0.3'
    }
  }, null, 2);

  const userController = `const User = require('./models/User');

const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User profile not found' });
    }
    return res.json({
      id: user._id,
      name: user.name,
      email: user.email
    });
  } catch (error) {
    return res.status(500).json({ message: 'Internal server error occurred' });
  }
};

module.exports = {
  getUserProfile
};`;

  const userModel = `const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }
});

module.exports = mongoose.model('User', UserSchema);`;

  zip.addFile('package.json', Buffer.from(packageJson, 'utf8'));
  zip.addFile('src/userController.js', Buffer.from(userController, 'utf8'));
  zip.addFile('src/models/User.js', Buffer.from(userModel, 'utf8'));
  
  const zipBuffer = zip.toBuffer();
  fs.writeFileSync('mock_project.zip', zipBuffer);
  console.log('✔ Packed mock_project.zip successfully.');

  try {
    // 2. User Sign Up
    console.log('\n2. Registering demo user account (POST /api/auth/signup)...');
    let token = '';
    try {
      const signUpRes = await axios.post(`${BASE_URL}/auth/signup`, {
        name: 'Demo Engineer',
        email: 'demo@testgenai.local',
        password: 'password123'
      });
      token = signUpRes.data.token;
      console.log('✔ Sign Up Successful. Received session token.');
    } catch (err) {
      if (err.response?.data?.message === 'User already exists') {
        console.log('ℹ User already exists, attempting Login instead...');
        const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
          email: 'demo@testgenai.local',
          password: 'password123'
        });
        token = loginRes.data.token;
        console.log('✔ Login Successful. Received session token.');
      } else {
        throw err;
      }
    }

    const headers = { Authorization: `Bearer ${token}` };

    // 3. Upload Zip Archive
    console.log('\n3. Uploading ZIP archive to project workspace (POST /api/repositories/upload)...');
    const form = new FormData();
    form.append('projectName', 'Demo Express Project');
    form.append('file', fs.createReadStream('mock_project.zip'));

    const uploadRes = await axios.post(`${BASE_URL}/repositories/upload`, form, {
      headers: {
        ...headers,
        ...form.getHeaders()
      }
    });

    const project = uploadRes.data;
    console.log(`✔ Upload Completed successfully.`);
    console.log(`- Project Name: ${project.projectName}`);
    console.log(`- Detected Tech Stack: ${project.detectedTechnologies.join(', ')}`);
    console.log(`- Architecture Scan: ${project.repositorySummary.architectureSummary}`);
    console.log(`- Folder Structure Scanned:`, Object.keys(project.repositorySummary.folderStructure));

    // 4. Generate Test cases for userController.js
    console.log('\n4. Requesting AI unit tests generation for "src/userController.js" (POST /api/generate/tests)...');
    const genRes = await axios.post(`${BASE_URL}/generate/tests`, {
      projectId: project._id,
      filePath: 'src/userController.js',
      generationType: 'unit',
      instructions: 'Use mock Mongoose model methods. Verify 404 when user is missing.'
    }, { headers });

    console.log('✔ AI Generation Finished. Stored in Mongoose database.');
    console.log('\n=== GENERATED TEST SUITE ===');
    console.log(genRes.data.generatedContent);
    console.log('============================');

    // 5. Send chat question about the generated test
    console.log('\n5. Interacting with AI Chat Assistant regarding project context (POST /api/chat)...');
    const chatRes = await axios.post(`${BASE_URL}/chat`, {
      projectId: project._id,
      userMessage: 'Explain the mock assertions you wrote in the test suite.'
    }, { headers });

    console.log('\n=== ASSISTANT RESPONSE ===');
    console.log(chatRes.data.assistantMessage);
    console.log('==========================');

    console.log('\n✔ Demo run completed successfully! Check your browser dashboard at http://localhost:5173 to view the generated results.');

  } catch (error) {
    console.error('❌ Demo simulation error:', error.response?.data || error.message);
  } finally {
    // Cleanup temporary zip file
    if (fs.existsSync('mock_project.zip')) {
      fs.unlinkSync('mock_project.zip');
    }
  }
}

runDemo();
