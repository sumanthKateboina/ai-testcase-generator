# AI-Powered Test-Case Generator

An AI-driven developer workbench that scans code repositories, maps technology architectures, detects endpoint routes and database models, and generates high-fidelity, customized test suites (unit, integration, API, edge-cases, validation, and negative testing) with memory context retrieval.

---

## Features

- 👤 **Full Authentication Suite**: Hashed password user registration and secure JWT sessions.
- 📁 **In-Memory ZIP Uploader**: Process codebase files in-memory without polluting local disk storage.
- 🔗 **GitHub Repository Imports**: Input a public GitHub URL to fetch, unpack, and scan codebases automatically.
- 🔍 **Architecture & Code Parser**: Discovers frameworks (React, Express, NestJS, Go, Python), maps routes, and detects database models.
- 🧠 **Local dense embeddings (Offline)**: Uses an offline JavaScript-based TF-IDF and feature-hashing vectorizer (128-dimensions) to compute similarities, storing and recalling historical tests for few-shot prompt refinement.
- ⚙️ **Multi-Paradigm Generator**: Choose test types (Unit, Integration, API, negative failure), supply custom instructions, and run Groq's high-speed inference pipeline.
- 📝 **Live Code Editor**: Review code immediately inside a syntax-styled editing canvas and save direct modifications.
- 💬 **Workspace-Aware AI Chat**: Ask follow-up queries ("explain this test case", "suggest edge assertions") leveraging active files and history context.
- 📤 **Exports Center**: Download your test cases as structured Markdown, JSON, or beautifully formatted PDF documents.

---

## Tech Stack

### Frontend
- **Framework**: React.js with Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router v6
- **State Management**: Zustand
- **API client**: Axios with automatic JWT Bearer token headers

### Backend
- **Server**: Node.js & Express
- **Database**: MongoDB with Mongoose Schemas
- **AI Orchestration**: Groq API using OpenAI-compatible SDK (`llama-3.3-70b-versatile` model)
- **Exports**: `pdfkit` for custom canvas rendering, standard JSON and Markdown download streaming

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org) (v18+ recommended)
- [MongoDB](https://www.mongodb.com/try/download/community) running locally (standard port `27017`)

---

### Installation & Setup

1. **Clone/Open the workspace** in VS Code.
2. **Configure Backend Environment**:
   Open `server/.env` and paste your Groq API Key:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/testcase_generator
   JWT_SECRET=default_testcase_generator_jwt_secret_key_12345
   GROQ_API_KEY=your_groq_api_key_here
   ```

3. **Install Server Packages & Start Backend**:
   ```bash
   cd server
   npm run dev
   ```
   *(Backend runs on `http://localhost:5000`)*

4. **Install Client Packages & Start Frontend**:
   Open a separate terminal:
   ```bash
   cd client
   npm install
   npm run dev
   ```
   *(Frontend runs on `http://localhost:5173`)*

5. Open your browser to `http://localhost:5173`. Register a user, log in, create a project (by uploading a ZIP codebase or connecting a GitHub link), and start generating test cases!
