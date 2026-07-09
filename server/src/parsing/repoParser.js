const AdmZip = require('adm-zip');

/**
 * Parses a ZIP repository in memory, analyzing structure and contents
 * @param {Buffer} zipBuffer - Buffer of the uploaded ZIP file
 * @returns {Object} Analysis results
 */
const parseZipRepository = (zipBuffer) => {
  const zip = new AdmZip(zipBuffer);
  const zipEntries = zip.getEntries();

  const files = [];
  const folderStructure = {};
  const detectedTechnologies = new Set();
  const routes = [];
  const models = [];

  // Helper to insert a path into the folder tree
  const addToTree = (tree, pathParts) => {
    let current = tree;
    for (let i = 0; i < pathParts.length; i++) {
      const part = pathParts[i];
      if (!part) continue;
      
      const isLast = i === pathParts.length - 1;
      if (!current[part]) {
        current[part] = isLast ? null : {};
      }
      current = current[part];
    }
  };

  // Traversal loop
  for (const entry of zipEntries) {
    if (entry.isDirectory) continue;

    const path = entry.entryName;
    
    // Ignore heavy or system directories
    if (
      path.includes('node_modules/') ||
      path.includes('.git/') ||
      path.includes('.next/') ||
      path.includes('dist/') ||
      path.includes('build/') ||
      path.includes('.env') ||
      path.includes('.DS_Store')
    ) {
      continue;
    }

    const pathParts = path.split('/');
    addToTree(folderStructure, pathParts);

    // Read text content for code files
    const extension = path.split('.').pop().toLowerCase();
    const isTextFile = ['js', 'jsx', 'ts', 'tsx', 'json', 'py', 'java', 'cpp', 'c', 'cs', 'go', 'rs', 'html', 'css', 'md', 'yml', 'yaml'].includes(extension);

    if (isTextFile) {
      try {
        const content = entry.getData().toString('utf8');
        files.push({ path, content, extension });

        // Standard checks
        if (path.endsWith('package.json')) {
          try {
            const pkg = JSON.parse(content);
            const deps = { ...pkg.dependencies, ...pkg.devDependencies };
            
            if (deps.react) detectedTechnologies.add('React');
            if (deps.express) detectedTechnologies.add('Express.js');
            if (deps.mongoose || deps.mongodb) detectedTechnologies.add('MongoDB');
            if (deps.typescript) detectedTechnologies.add('TypeScript');
            if (deps.next) detectedTechnologies.add('Next.js');
            if (deps.tailwindcss) detectedTechnologies.add('Tailwind CSS');
            if (deps.vue) detectedTechnologies.add('Vue.js');
            if (deps.angular) detectedTechnologies.add('Angular');
            if (deps.nest) detectedTechnologies.add('NestJS');
            if (deps.jest) detectedTechnologies.add('Jest');
            if (deps.vitest) detectedTechnologies.add('Vitest');
          } catch (e) {
            console.error('Failed to parse package.json:', e.message);
          }
        }
      } catch (err) {
        console.error(`Failed to read file ${path}:`, err.message);
      }
    }
  }

  // Fallback technology detection by extensions
  files.forEach(f => {
    if (f.extension === 'ts' || f.extension === 'tsx') detectedTechnologies.add('TypeScript');
    if (f.extension === 'jsx') detectedTechnologies.add('React');
    if (f.extension === 'go') detectedTechnologies.add('Go');
    if (f.extension === 'rs') detectedTechnologies.add('Rust');
    if (f.extension === 'py') detectedTechnologies.add('Python');
    if (f.extension === 'java') detectedTechnologies.add('Java');
  });

  // Regex analysis for routes and schemas
  files.forEach(file => {
    // 1. Detect routes (simple heuristic)
    // Matches router.get('/path', ...) or app.post('/path', ...)
    const routeRegex = /(router|app)\.(get|post|put|delete|patch)\(\s*['"`]([^'"`]+)['"`]/g;
    let match;
    while ((match = routeRegex.exec(file.content)) !== null) {
      routes.push({
        method: match[2].toUpperCase(),
        path: match[3],
        file: file.path
      });
    }

    // 2. Detect MongoDB/Mongoose models
    // Matches const UserSchema = new mongoose.Schema({ ... }) or mongoose.model('User', UserSchema)
    if (file.content.includes('mongoose.Schema') || file.content.includes('mongoose.model')) {
      const modelNameRegex = /mongoose\.model\(\s*['"`]([^'"`]+)['"`]/g;
      let modelMatch = modelNameRegex.exec(file.content);
      const name = modelMatch ? modelMatch[1] : file.path.split('/').pop().split('.')[0];
      
      // Extract basic fields
      const fields = [];
      const fieldRegex = /(\w+)\s*:\s*\{\s*type/g;
      let fieldMatch;
      while ((fieldMatch = fieldRegex.exec(file.content)) !== null) {
        if (!['type', 'required', 'unique', 'default'].includes(fieldMatch[1])) {
          fields.push(fieldMatch[1]);
        }
      }
      
      // Secondary field detection: simple key-value fields like name: String
      const simpleFieldRegex = /(\w+)\s*:\s*(String|Number|Boolean|Date|Buffer|ObjectID|Array)/gi;
      let simpleMatch;
      while ((simpleMatch = simpleFieldRegex.exec(file.content)) !== null) {
        if (!fields.includes(simpleMatch[1])) {
          fields.push(simpleMatch[1]);
        }
      }

      models.push({
        name,
        file: file.path,
        fields: fields.length > 0 ? fields : ['id', 'createdAt']
      });
    }
  });

  // Compose technology list
  const techList = Array.from(detectedTechnologies);
  if (techList.length === 0) {
    techList.push('JavaScript'); // Default fallback
  }

  // Compose Architecture summary
  let architectureSummary = `Codebase consists of ${files.length} active source files. `;
  if (techList.includes('React')) {
    architectureSummary += 'Detected client-side React.js SPA framework. ';
  }
  if (techList.includes('Express.js')) {
    architectureSummary += `Detected Node/Express server setup exposing ${routes.length} HTTP endpoint routes. `;
  }
  if (techList.includes('MongoDB')) {
    architectureSummary += `Detected MongoDB integration with ${models.length} registered collections schemas. `;
  }

  return {
    detectedTechnologies: techList,
    folderStructure,
    files,
    routes: routes.slice(0, 100), // Cap size
    models: models.slice(0, 50),
    architectureSummary
  };
};

module.exports = {
  parseZipRepository,
};
