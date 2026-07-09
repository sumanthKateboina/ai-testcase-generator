import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '../store/projectStore';
import { 
  FolderGit, 
  UploadCloud, 
  Trash2, 
  Plus, 
  Loader2, 
  AlertTriangle,
  FolderOpen,
  Layers,
  FileCode2,
  GitBranch
} from 'lucide-react';

const DashboardPage = () => {
  const { projects, fetchProjects, uploadRepoZip, importGithub, deleteProject, loading, error } = useProjectStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [file, setFile] = useState(null);
  const [importType, setImportType] = useState('zip'); // 'zip' or 'github'
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  
  const navigate = useNavigate();

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleOpenModal = (type) => {
    setImportType(type);
    setSubmitError('');
    setProjectName('');
    setRepoUrl('');
    setFile(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!projectName.trim()) {
      setSubmitError('Project name is required');
      return;
    }

    setSubmitting(true);
    setSubmitError('');

    let result = null;

    if (importType === 'zip') {
      if (!file) {
        setSubmitError('Please select a ZIP file to upload');
        setSubmitting(false);
        return;
      }
      result = await uploadRepoZip(projectName, file);
    } else if (importType === 'github') {
      if (!repoUrl.trim()) {
        setSubmitError('GitHub Repository URL is required');
        setSubmitting(false);
        return;
      }
      result = await importGithub(projectName, repoUrl);
    }

    setSubmitting(false);

    if (result) {
      setModalOpen(false);
      navigate(`/workspace/${result._id}`);
    } else {
      setSubmitError(useProjectStore.getState().error || 'Action failed. Please try again.');
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation(); // Avoid triggering navigation
    if (window.confirm('Are you sure you want to delete this project and all its generated tests?')) {
      await deleteProject(id);
    }
  };

  return (
    <div className="flex-1 flex flex-col space-y-6">
      {/* Welcome & Stats Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#242C3F] pb-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Developer Workspace</h1>
          <p className="text-gray-400 text-sm mt-1">Manage repositories, scan structure, and generate high-fidelity test suites.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => handleOpenModal('zip')}
            className="flex items-center gap-2 bg-[#1F293D] hover:bg-[#2B3954] border border-[#242C3F] text-gray-200 px-4 py-2.5 rounded-xl transition-all text-sm font-medium"
          >
            <UploadCloud className="w-4 h-4 text-indigo-400" />
            <span>Upload ZIP</span>
          </button>
          <button
            onClick={() => handleOpenModal('github')}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl transition-all text-sm font-medium shadow-lg shadow-indigo-600/15"
          >
            <Plus className="w-4 h-4" />
            <span>Connect GitHub</span>
          </button>
        </div>
      </div>

      {/* Main Content Areas */}
      {loading && projects.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-20 space-y-3">
          <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
          <span className="text-sm text-gray-400 font-mono">Loading repositories...</span>
        </div>
      ) : error ? (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
          <div>
            <h4 className="font-semibold text-sm">Fetch Error</h4>
            <p className="text-xs mt-0.5 opacity-90">{error}</p>
          </div>
        </div>
      ) : projects.length === 0 ? (
        /* Empty State */
        <div className="flex-1 border border-dashed border-[#242C3F] bg-[#161B26]/30 rounded-2xl flex flex-col items-center justify-center p-12 text-center">
          <div className="p-4 bg-indigo-500/10 rounded-2xl text-indigo-400 mb-4">
            <FolderGit className="w-10 h-10" />
          </div>
          <h3 className="text-lg font-bold text-gray-200">No projects added yet</h3>
          <p className="text-sm text-gray-400 max-w-sm mt-1 mb-6">
            Upload your ZIP file or link your public GitHub repository to analyze your code and start generating tests.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => handleOpenModal('zip')}
              className="flex items-center justify-center gap-2 bg-[#1F293D] border border-[#242C3F] text-gray-200 px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-[#2A3750]"
            >
              <UploadCloud className="w-4 h-4 text-indigo-400" />
              <span>Upload ZIP Archive</span>
            </button>
            <button
              onClick={() => handleOpenModal('github')}
              className="flex items-center justify-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 shadow-md shadow-indigo-600/15"
            >
              <GitBranch className="w-4 h-4" />
              <span>Import GitHub Link</span>
            </button>
          </div>
        </div>
      ) : (
        /* Grid of Projects */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <div
              key={project._id}
              onClick={() => navigate(`/workspace/${project._id}`)}
              className="group border border-[#242C3F] bg-[#161B26] hover:border-indigo-500/40 rounded-2xl p-6 transition-all hover:scale-[1.01] hover:shadow-xl cursor-pointer flex flex-col justify-between min-h-[190px]"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="p-3 bg-[#1F293D] rounded-xl text-indigo-400 group-hover:bg-indigo-500/10 group-hover:text-indigo-300 transition-colors">
                    <FolderOpen className="w-5 h-5" />
                  </div>
                  <button
                    onClick={(e) => handleDelete(e, project._id)}
                    className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                    title="Delete Project"
                  >
                    <Trash2 className="w-4.5 h-4.5" />
                  </button>
                </div>

                <h3 className="text-lg font-bold mt-4 leading-snug group-hover:text-indigo-300 transition-colors">
                  {project.projectName}
                </h3>
                
                {project.repositoryUrl && (
                  <p className="text-xs font-mono text-gray-500 mt-1 truncate flex items-center gap-1.5">
                    <GitBranch className="w-3.5 h-3.5" />
                    <span>{project.repositoryUrl.replace('https://github.com/', '')}</span>
                  </p>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-[#242C3F] flex items-center justify-between text-xs text-gray-400">
                <span className="font-mono">{new Date(project.createdAt).toLocaleDateString()}</span>
                {project.detectedTechnologies && project.detectedTechnologies.length > 0 && (
                  <div className="flex gap-1.5 max-w-[60%] overflow-hidden truncate">
                    {project.detectedTechnologies.slice(0, 2).map((tech) => (
                      <span key={tech} className="bg-[#242C3F] text-gray-300 px-2 py-0.5 rounded font-mono text-[10px]">
                        {tech}
                      </span>
                    ))}
                    {project.detectedTechnologies.length > 2 && (
                      <span className="text-[10px] text-gray-500 font-mono">+{project.detectedTechnologies.length - 2}</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload/Connect Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-[#161B26] border border-[#242C3F] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[#242C3F] flex items-center justify-between">
              <h3 className="text-lg font-bold flex items-center gap-2">
                {importType === 'zip' ? (
                  <>
                    <UploadCloud className="w-5 h-5 text-indigo-400" />
                    <span>Upload ZIP Codebase</span>
                  </>
                ) : (
                  <>
                    <GitBranch className="w-5 h-5 text-indigo-400" />
                    <span>Import GitHub Repository</span>
                  </>
                )}
              </h3>
              <button 
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-white font-mono text-sm"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {submitError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-lg text-sm flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span className="text-xs">{submitError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-mono text-gray-400 uppercase tracking-wider mb-2">Project Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. My Express API"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full bg-[#1F293D] border border-[#242C3F] rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              {importType === 'zip' ? (
                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase tracking-wider mb-2">Select ZIP Archive</label>
                  <div className="border border-dashed border-[#242C3F] bg-[#1F293D]/50 hover:bg-[#1F293D] transition-colors rounded-xl p-6 text-center cursor-pointer relative">
                    <input
                      type="file"
                      required
                      accept=".zip"
                      onChange={handleFileChange}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <UploadCloud className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-300">
                      {file ? file.name : 'Click to select a ZIP file'}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">Maximum size: 15MB</p>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase tracking-wider mb-2">GitHub Repository URL</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                      <GitBranch className="w-5 h-5" />
                    </span>
                    <input
                      type="url"
                      required
                      placeholder="https://github.com/username/repository"
                      value={repoUrl}
                      onChange={(e) => setRepoUrl(e.target.value)}
                      className="w-full bg-[#1F293D] border border-[#242C3F] rounded-xl py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1.5">Note: Only public repositories are supported for cloning.</p>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-[#242C3F]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-[#242C3F] hover:bg-[#1F293D] rounded-xl text-sm font-medium text-gray-300 transition-colors"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-colors shadow-lg shadow-indigo-600/10 flex items-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processing Codebase...</span>
                    </>
                  ) : (
                    <span>Create Workspace</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
