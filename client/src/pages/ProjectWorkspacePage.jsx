import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api';
import { useProjectStore } from '../store/projectStore';
import {
  FolderOpen,
  FileCode2,
  Terminal,
  Activity,
  Cpu,
  Layers,
  Play,
  RotateCw,
  Copy,
  ThumbsUp,
  ThumbsDown,
  Download,
  Send,
  Loader2,
  Check,
  Code,
  FileJson,
  FileText,
  FileCode,
  ArrowLeft,
  Settings,
  HelpCircle
} from 'lucide-react';

// Recursive File Tree Node
const FileTree = ({ node, currentPath = '', onSelectFile, selectedFile }) => {
  if (!node) return null;
  
  return (
    <div className="pl-3 space-y-0.5 border-l border-[#242C3F]/50 ml-1">
      {Object.entries(node).map(([name, value]) => {
        const fullPath = currentPath ? `${currentPath}/${name}` : name;
        const isFile = value === null;
        
        return (
          <div key={fullPath}>
            {isFile ? (
              <button
                onClick={() => onSelectFile(fullPath)}
                className={`w-full text-left py-1.5 px-2.5 rounded font-mono text-[11px] flex items-center gap-2 truncate transition-all ${
                  selectedFile === fullPath
                    ? 'bg-indigo-500/10 text-indigo-300 font-semibold border border-indigo-500/20'
                    : 'text-gray-400 hover:bg-[#1F293D]/50 hover:text-white'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5 shrink-0 text-gray-500" />
                <span className="truncate">{name}</span>
              </button>
            ) : (
              <FolderNode 
                name={name} 
                node={value} 
                currentPath={fullPath} 
                onSelectFile={onSelectFile} 
                selectedFile={selectedFile} 
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

const FolderNode = ({ name, node, currentPath, onSelectFile, selectedFile }) => {
  const [open, setOpen] = useState(true);
  
  return (
    <div className="space-y-0.5">
      <button
        onClick={() => setOpen(!open)}
        className="w-full text-left py-1.5 px-2 rounded text-[11px] flex items-center gap-1.5 hover:bg-[#1F293D]/30 text-gray-300 font-semibold truncate transition-colors"
      >
        <span className="text-gray-500 font-mono text-[9px] w-2.5">{open ? '▼' : '▶'}</span>
        <FolderOpen className="w-3.5 h-3.5 text-indigo-400/80 shrink-0" />
        <span className="truncate">{name}</span>
      </button>
      {open && (
        <FileTree
          node={node}
          currentPath={currentPath}
          onSelectFile={onSelectFile}
          selectedFile={selectedFile}
        />
      )}
    </div>
  );
};

const ProjectWorkspacePage = () => {
  const { projectId } = useParams();
  const { fetchProjectDetails, currentProject, generations, addLocalGeneration, updateLocalGenerationFeedback } = useProjectStore();

  // Selected file to test
  const [selectedFile, setSelectedFile] = useState(null);
  
  // Generation States
  const [genType, setGenType] = useState('unit');
  const [instructions, setInstructions] = useState('');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  
  // Active test case view
  const [activeGeneration, setActiveGeneration] = useState(null);
  const [editableCode, setEditableCode] = useState('');
  const [savingCode, setSavingCode] = useState(false);
  const [copied, setCopied] = useState(false);
  
  // Regeneration state
  const [regenFeedback, setRegenFeedback] = useState('');
  const [regenerating, setRegenerating] = useState(false);
  
  // UI Tabs (Left panel: 'files' vs 'architecture')
  const [leftTab, setLeftTab] = useState('files');
  
  // Chat States
  const [chatMessages, setChatMessages] = useState([]);
  const [userMsg, setUserMsg] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const chatBottomRef = useRef(null);

  // Load project details
  useEffect(() => {
    const loadDetails = async () => {
      const proj = await fetchProjectDetails(projectId);
      if (proj && proj.repositorySummary?.folderStructure) {
        // Automatically select the first file in the files list if exists
        const keys = Object.keys(proj.repositorySummary.folderStructure);
        if (keys.length > 0 && typeof proj.repositorySummary.folderStructure[keys[0]] === 'string') {
          setSelectedFile(keys[0]);
        }
      }
    };
    loadDetails();
    loadChatHistory();
  }, [projectId]);

  // Sync active generation when selection or history updates
  useEffect(() => {
    if (generations && generations.length > 0) {
      // Set the latest generation as the active one by default
      if (!activeGeneration) {
        handleSetActiveGen(generations[0]);
      }
    } else {
      setActiveGeneration(null);
      setEditableCode('');
    }
  }, [generations]);

  // Load chat logs
  const loadChatHistory = async () => {
    try {
      const res = await api.get(`/chat/${projectId}`);
      setChatMessages(res.data);
      scrollToBottom();
    } catch (e) {
      console.error('Failed to load chat history:', e.message);
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSetActiveGen = (gen) => {
    setActiveGeneration(gen);
    setEditableCode(gen.generatedContent);
  };

  // Run Test Suite Generation
  const handleGenerate = async () => {
    if (!selectedFile) return;
    setGenerating(true);
    setGenError('');
    
    try {
      const res = await api.post('/generate/tests', {
        projectId,
        filePath: selectedFile,
        generationType: genType,
        instructions
      });
      
      addLocalGeneration(res.data);
      handleSetActiveGen(res.data);
      setInstructions(''); // clear
    } catch (error) {
      console.error(error);
      setGenError(error.response?.data?.message || 'Error generating test cases. Please ensure GROQ_API_KEY is configured.');
    } finally {
      setGenerating(false);
    }
  };

  // Run Test Suite Regeneration
  const handleRegenerate = async () => {
    if (!activeGeneration) return;
    setRegenerating(true);
    setGenError('');

    try {
      const res = await api.post('/generate/regenerate', {
        projectId,
        generationId: activeGeneration._id,
        feedback: regenFeedback
      });

      // Update local state
      setActiveGeneration(res.data);
      setEditableCode(res.data.generatedContent);
      setRegenFeedback('');
      
      // Update generation in store
      fetchProjectDetails(projectId);
    } catch (error) {
      console.error(error);
      setGenError(error.response?.data?.message || 'Error regenerating test cases.');
    } finally {
      setRegenerating(false);
    }
  };

  // Submit Feedback Rating
  const handleFeedback = async (liked) => {
    if (!activeGeneration) return;
    try {
      const res = await api.post('/generate/feedback', {
        generationId: activeGeneration._id,
        liked
      });
      updateLocalGenerationFeedback(activeGeneration._id, liked, activeGeneration.feedback?.comments || '');
      setActiveGeneration(res.data.generation);
    } catch (e) {
      console.error(e.message);
    }
  };

  // Save manual modifications made to code block
  const handleSaveCodeModifications = async () => {
    if (!activeGeneration) return;
    setSavingCode(true);
    try {
      // We can reuse the regeneration route with a special indicator or save directly
      // In this design, let's allow editing locally. To save, we will just post the updated content
      // We'll update the generated content inside the database
      const res = await api.post('/generate/regenerate', {
        projectId,
        generationId: activeGeneration._id,
        feedback: `REPLACE the entire test code with the following manually edited version:\n\n${editableCode}`
      });
      setActiveGeneration(res.data);
      setEditableCode(res.data.generatedContent);
      alert('Modifications saved successfully.');
    } catch (e) {
      console.error(e.message);
      alert('Failed to save modifications.');
    } finally {
      setSavingCode(false);
    }
  };

  // Clipboard Copier
  const handleCopy = () => {
    let raw = editableCode;
    // Strip markdown formatting if present
    raw = raw.replace(/```[a-zA-Z0-9]*\n/g, '').replace(/```/g, '');
    navigator.clipboard.writeText(raw);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Chat send
  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!userMsg.trim() || sendingChat) return;

    const message = userMsg;
    setUserMsg('');
    
    // Add user bubble locally first
    setChatMessages(prev => [...prev, { userMessage: message, assistantMessage: '', loading: true }]);
    scrollToBottom();

    try {
      const res = await api.post('/chat', {
        projectId,
        userMessage: message
      });

      // Update the bubble with server response
      setChatMessages(prev => {
        const copy = [...prev];
        const last = copy[copy.length - 1];
        if (last) {
          last.assistantMessage = res.data.assistantMessage;
          last.loading = false;
        }
        return copy;
      });
      scrollToBottom();
    } catch (error) {
      console.error(error);
      setChatMessages(prev => {
        const copy = [...prev];
        const last = copy[copy.length - 1];
        if (last) {
          last.assistantMessage = 'Error: Failed to fetch response. Make sure the backend is active.';
          last.loading = false;
        }
        return copy;
      });
      scrollToBottom();
    }
  };

  // Exports URLs
  const getExportUrl = (type) => {
    const token = localStorage.getItem('token');
    return `http://localhost:5000/api/export/${type}/${projectId}?token=${token}`; 
  };

  // Custom trigger for export downloads to pass Auth token properly
  const triggerExport = async (type) => {
    try {
      const res = await api.get(`/export/${type}/${projectId}`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: res.headers['content-type'] });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      let ext = type === 'markdown' ? 'md' : type;
      link.setAttribute('download', `${currentProject?.projectName.replace(/\s+/g, '_')}_tests.${ext}`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (e) {
      console.error('Export download failed:', e);
      alert('Failed to download export file.');
    }
  };

  return (
    <div className="flex-1 flex flex-col md:grid md:grid-cols-4 gap-6 h-[calc(100vh-140px)] min-h-[500px]">
      {/* 1. LEFT PANEL: Repo Explorer & Analysis (col-span-1) */}
      <section className="bg-[#161B26] border border-[#242C3F] rounded-2xl flex flex-col overflow-hidden h-full">
        {/* Panel navigation header */}
        <div className="flex border-b border-[#242C3F] bg-[#1A202E]">
          <button
            onClick={() => setLeftTab('files')}
            className={`flex-1 py-3 text-xs font-mono font-bold tracking-wider uppercase border-b-2 transition-all ${
              leftTab === 'files' ? 'border-indigo-500 text-indigo-400 bg-[#161B26]' : 'border-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            File Tree
          </button>
          <button
            onClick={() => setLeftTab('architecture')}
            className={`flex-1 py-3 text-xs font-mono font-bold tracking-wider uppercase border-b-2 transition-all ${
              leftTab === 'architecture' ? 'border-indigo-500 text-indigo-400 bg-[#161B26]' : 'border-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            Analysis
          </button>
        </div>

        {/* Panel Body */}
        <div className="flex-1 overflow-y-auto p-4 scrollbar-thin">
          {leftTab === 'files' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-gray-500 font-mono pb-2 border-b border-[#242C3F]">
                <span>Files Explorer</span>
                <span>Select file to test</span>
              </div>
              {currentProject?.repositorySummary?.folderStructure ? (
                <FileTree
                  node={currentProject.repositorySummary.folderStructure}
                  onSelectFile={setSelectedFile}
                  selectedFile={selectedFile}
                />
              ) : (
                <span className="text-xs text-gray-500 italic block">No files scanned. Upload a ZIP repository to populate.</span>
              )}
            </div>
          ) : (
            /* Tech stack architecture details */
            <div className="space-y-5 text-sm">
              <div>
                <h4 className="text-xs font-mono uppercase text-gray-400 mb-2 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Detected Stack</span>
                </h4>
                <div className="flex flex-wrap gap-2">
                  {currentProject?.detectedTechnologies?.map(tech => (
                    <span key={tech} className="bg-[#1F293D] border border-[#242C3F] px-2.5 py-1 rounded-lg text-xs font-mono text-gray-300">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-mono uppercase text-gray-400 mb-2 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Detected API Endpoints</span>
                </h4>
                {currentProject?.repositorySummary?.routes?.length > 0 ? (
                  <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                    {currentProject.repositorySummary.routes.map((route, i) => (
                      <div key={i} className="bg-[#1F293D]/40 border border-[#242C3F] p-2 rounded-lg text-xs flex flex-col gap-0.5">
                        <div className="flex items-center justify-between">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold font-mono ${
                            route.method === 'GET' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-indigo-500/10 text-indigo-400'
                          }`}>
                            {route.method}
                          </span>
                          <span className="text-gray-400 font-mono font-bold truncate max-w-[80%]">{route.path}</span>
                        </div>
                        <span className="text-[10px] text-gray-500 font-mono truncate">{route.file}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs text-gray-500 italic">No routes identified.</span>
                )}
              </div>

              <div>
                <h4 className="text-xs font-mono uppercase text-gray-400 mb-2 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Database Schemas</span>
                </h4>
                {currentProject?.repositorySummary?.models?.length > 0 ? (
                  <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                    {currentProject.repositorySummary.models.map((model, i) => (
                      <div key={i} className="bg-[#1F293D]/40 border border-[#242C3F] p-2 rounded-lg text-xs">
                        <div className="font-semibold text-indigo-300 font-mono">{model.name}</div>
                        <p className="text-[10px] text-gray-500 truncate mb-1">{model.file}</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {model.fields.slice(0, 5).map(f => (
                            <span key={f} className="bg-[#242C3F] text-gray-400 text-[9px] px-1 py-0.5 rounded font-mono">
                              {f}
                            </span>
                          ))}
                          {model.fields.length > 5 && <span className="text-[9px] text-gray-600">+{model.fields.length - 5}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs text-gray-500 italic">No DB schemas detected.</span>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. CENTER PANEL: Configurations & Test Display Workspace (col-span-2) */}
      <section className="col-span-2 bg-[#161B26] border border-[#242C3F] rounded-2xl flex flex-col overflow-hidden h-full">
        {/* Header toolbar */}
        <div className="px-6 py-3.5 border-b border-[#242C3F] bg-[#1A202E] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link to="/dashboard" className="text-gray-400 hover:text-white transition-colors" title="Back to Dashboard">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h2 className="text-sm font-bold truncate max-w-[200px]">{currentProject?.projectName}</h2>
            {selectedFile && (
              <span className="text-xs bg-[#242C3F] text-gray-300 px-2 py-0.5 rounded font-mono truncate max-w-[150px]" title={selectedFile}>
                {selectedFile.split('/').pop()}
              </span>
            )}
          </div>

          {/* Export suite */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => triggerExport('pdf')}
              className="p-1.5 text-gray-400 hover:text-indigo-400 hover:bg-[#242C3F] rounded-lg transition-all"
              title="Export styled PDF"
              disabled={generations.length === 0}
            >
              <FileText className="w-4 h-4" />
            </button>
            <button
              onClick={() => triggerExport('markdown')}
              className="p-1.5 text-gray-400 hover:text-indigo-400 hover:bg-[#242C3F] rounded-lg transition-all"
              title="Export Markdown file"
              disabled={generations.length === 0}
            >
              <Code className="w-4 h-4" />
            </button>
            <button
              onClick={() => triggerExport('json')}
              className="p-1.5 text-gray-400 hover:text-indigo-400 hover:bg-[#242C3F] rounded-lg transition-all"
              title="Export JSON metadata"
              disabled={generations.length === 0}
            >
              <FileJson className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Panel workspace body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin">
          {genError && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3.5 rounded-xl text-xs">
              {genError}
            </div>
          )}

          {/* Generator Input Section */}
          <div className="border border-[#242C3F] bg-[#1A202E]/40 p-4 rounded-xl space-y-4">
            <h3 className="text-xs font-mono uppercase text-gray-400 flex items-center gap-1.5">
              <Settings className="w-3.5 h-3.5 text-indigo-400" />
              <span>Generation Pipeline Settings</span>
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-mono text-gray-500 uppercase tracking-wider mb-1.5">Test Paradigm Type</label>
                <select
                  value={genType}
                  onChange={(e) => setGenType(e.target.value)}
                  className="w-full bg-[#1F293D] border border-[#242C3F] rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-indigo-500 transition-colors"
                >
                  <option value="unit">Unit Testing</option>
                  <option value="integration">Integration Testing</option>
                  <option value="api">API Endpoint Testing</option>
                  <option value="edge-case">Edge-Case Coverage</option>
                  <option value="validation">Input Validation Tests</option>
                  <option value="negative">Negative Failure Tests</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-gray-500 uppercase tracking-wider mb-1.5">Active Target Code file</label>
                <div className="w-full bg-[#1F293D]/50 border border-[#242C3F] rounded-lg py-2 px-3 text-xs text-gray-400 font-mono truncate">
                  {selectedFile || 'Select a file from Left explorer'}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-gray-500 uppercase tracking-wider mb-1.5">Custom Instructions & Assertions rules (Optional)</label>
              <textarea
                rows={2}
                placeholder="e.g. Use mock database adapters; verify return headers are exactly 200 OK..."
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full bg-[#1F293D] border border-[#242C3F] rounded-lg py-2 px-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
              />
            </div>

            <button
              onClick={handleGenerate}
              disabled={generating || !selectedFile}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium py-2 rounded-lg text-xs flex items-center justify-center gap-2 transition-colors shadow-lg shadow-indigo-600/10"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Test Suite... (Groq LLM running)</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Generate Test cases for "{selectedFile?.split('/').pop() || 'Selected file'}"</span>
                </>
              )}
            </button>
          </div>

          {/* Test Code Review Editor */}
          {activeGeneration ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#242C3F] pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-gray-400">Generated Output Type:</span>
                  <span className="bg-indigo-500/10 text-indigo-300 px-2 py-0.5 rounded font-mono text-[10px] font-semibold uppercase">
                    {activeGeneration.generationType}
                  </span>
                </div>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1 text-[11px] font-mono text-gray-400 hover:text-white transition-colors"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Editable Text Code Area */}
              <div className="relative border border-[#242C3F] bg-[#111827] rounded-xl overflow-hidden font-mono text-xs">
                <textarea
                  value={editableCode}
                  onChange={(e) => setEditableCode(e.target.value)}
                  rows={20}
                  className="w-full bg-[#111827] text-gray-300 p-4 border-none outline-none focus:ring-0 resize-y font-mono text-xs leading-relaxed"
                />
                
                <div className="px-4 py-2 bg-[#1A202E] border-t border-[#242C3F] flex items-center justify-between">
                  <span className="text-[10px] text-gray-500 font-mono">Manually editable editor code. Press Save to store edits.</span>
                  <button
                    onClick={handleSaveCodeModifications}
                    disabled={savingCode}
                    className="bg-[#242C3F] hover:bg-[#323E59] text-gray-200 px-3 py-1 rounded text-[10px] font-mono font-medium transition-colors"
                  >
                    {savingCode ? 'Saving Edits...' : 'Save Modifications'}
                  </button>
                </div>
              </div>

              {/* Feedback Rating Block */}
              <div className="border border-[#242C3F] bg-[#161B26] p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-gray-300">Rate this generated test suite</h4>
                  <p className="text-[11px] text-gray-400">Help TestGenAI adjust templates and historical memory models.</p>
                </div>
                
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleFeedback(true)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                      activeGeneration.feedback?.liked === true
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 shadow-md shadow-emerald-500/5'
                        : 'border-[#242C3F] bg-[#1F293D] hover:bg-[#2A3750] text-gray-400 hover:text-white'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>Helpful</span>
                  </button>
                  <button
                    onClick={() => handleFeedback(false)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                      activeGeneration.feedback?.liked === false
                        ? 'border-red-500/30 bg-red-500/10 text-red-400 shadow-md shadow-red-500/5'
                        : 'border-[#242C3F] bg-[#1F293D] hover:bg-[#2A3750] text-gray-400 hover:text-white'
                    }`}
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                    <span>Needs adjustments</span>
                  </button>
                </div>
              </div>

              {/* Mini-Regeneration Block */}
              <div className="border border-[#242C3F] bg-[#1A202E]/30 p-4 rounded-xl space-y-3">
                <h4 className="text-xs font-mono uppercase text-gray-400 flex items-center gap-1.5">
                  <RotateCw className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Refine Generated Code Suite</span>
                </h4>
                
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Add validation test for blank fields, change assert names..."
                    value={regenFeedback}
                    onChange={(e) => setRegenFeedback(e.target.value)}
                    className="flex-1 bg-[#1F293D] border border-[#242C3F] rounded-lg py-2 px-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                  <button
                    onClick={handleRegenerate}
                    disabled={regenerating || !regenFeedback.trim()}
                    className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium px-4 py-2 rounded-lg text-xs transition-colors flex items-center gap-1.5"
                  >
                    {regenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                    <span>Apply Adjustment</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Welcome state when no tests exist */
            <div className="border border-[#242C3F] rounded-xl p-8 text-center text-gray-400 space-y-3 bg-[#161B26]/30">
              <HelpCircle className="w-8 h-8 mx-auto text-indigo-400" />
              <h4 className="font-bold text-gray-300">Workspace Active</h4>
              <p className="text-xs max-w-sm mx-auto">
                Select a code file from the Explorer tree on the Left panel, choose a paradigm type, and click **Generate** to build your first test suite.
              </p>
            </div>
          )}

          {/* Past generation list */}
          {generations && generations.length > 0 && (
            <div className="space-y-3 pt-6 border-t border-[#242C3F]">
              <h3 className="text-xs font-mono uppercase text-gray-500">Workspace Generation History</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {generations.map((gen) => (
                  <button
                    key={gen._id}
                    onClick={() => handleSetActiveGen(gen)}
                    className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all ${
                      activeGeneration?._id === gen._id
                        ? 'border-indigo-500 bg-indigo-500/5 text-indigo-300'
                        : 'border-[#242C3F] bg-[#161B26] hover:bg-[#1F293D] text-gray-400'
                    }`}
                  >
                    <span className="text-[10px] font-mono uppercase font-semibold text-indigo-400">{gen.generationType} tests</span>
                    <span className="text-[9px] text-gray-500 font-mono mt-2">{new Date(gen.createdAt).toLocaleDateString()}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. RIGHT PANEL: Interactive AI Chat assistant sidebar (col-span-1) */}
      <section className="bg-[#161B26] border border-[#242C3F] rounded-2xl flex flex-col overflow-hidden h-full">
        {/* Panel Header */}
        <div className="px-4 py-3 border-b border-[#242C3F] bg-[#1A202E] flex items-center gap-2">
          <Terminal className="text-indigo-400 w-4 h-4 animate-pulse" />
          <h2 className="text-xs font-bold font-mono uppercase tracking-wider text-gray-300">AI Chat Assistant</h2>
        </div>

        {/* Panel messages body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin flex flex-col">
          {chatMessages.length === 0 ? (
            <div className="text-center text-xs text-gray-500 py-8 my-auto space-y-1.5 px-2">
              <p className="font-semibold text-gray-400">Project-Aware AI Assistant</p>
              <p className="leading-relaxed">Ask questions regarding this codebase or the generated test suites, e.g.</p>
              <div className="bg-[#1F293D]/40 p-2 rounded-lg text-[10px] font-mono text-left space-y-1 text-gray-400">
                <div>• "Explain this generated test suite"</div>
                <div>• "Suggest extra edge cases for this file"</div>
                <div>• "Find missing assertions in my tests"</div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {chatMessages.map((msg, i) => (
                <div key={i} className="space-y-1.5 text-xs">
                  {/* User Bubble */}
                  <div className="flex flex-col items-end">
                    <span className="text-[9px] font-mono text-gray-500">Developer</span>
                    <div className="bg-indigo-600 text-white rounded-2xl rounded-tr-none px-3.5 py-2 max-w-[90%] leading-relaxed text-[11px]">
                      {msg.userMessage}
                    </div>
                  </div>

                  {/* Assistant Bubble */}
                  <div className="flex flex-col items-start">
                    <span className="text-[9px] font-mono text-gray-500">TestGenAI</span>
                    {msg.loading ? (
                      <div className="bg-[#1F293D] text-gray-300 rounded-2xl rounded-tl-none px-3.5 py-2.5 max-w-[90%] flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                        <span className="text-[10px] font-mono text-gray-400">Scanning context...</span>
                      </div>
                    ) : (
                      <div className="bg-[#1F293D] text-gray-200 rounded-2xl rounded-tl-none px-3.5 py-2.5 max-w-[90%] leading-relaxed text-[11px] whitespace-pre-line border border-[#242C3F]">
                        {msg.assistantMessage}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={chatBottomRef} />
            </div>
          )}
        </div>

        {/* Panel Form Input */}
        <form onSubmit={handleSendChat} className="p-3 border-t border-[#242C3F] bg-[#1A202E]/60 flex gap-2">
          <input
            type="text"
            required
            placeholder="Type follow-up query..."
            value={userMsg}
            onChange={(e) => setUserMsg(e.target.value)}
            className="flex-1 bg-[#1F293D] border border-[#242C3F] rounded-lg py-2 px-3 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
          <button
            type="submit"
            disabled={sendingChat || !userMsg.trim()}
            className="bg-indigo-600 hover:bg-indigo-500 text-white p-2 rounded-lg transition-colors disabled:opacity-50 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </section>
    </div>
  );
};

export default ProjectWorkspacePage;
