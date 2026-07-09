import { create } from 'zustand';
import api from '../api';

export const useProjectStore = create((set, get) => ({
  projects: [],
  currentProject: null,
  generations: [],
  loading: false,
  error: null,

  fetchProjects: async () => {
    set({ loading: true, error: null });
    try {
      const response = await api.get('/projects');
      set({ projects: response.data, loading: false });
    } catch (error) {
      set({ error: error.response?.data?.message || 'Failed to fetch projects', loading: false });
    }
  },

  fetchProjectDetails: async (id) => {
    set({ loading: true, error: null });
    try {
      const response = await api.get(`/projects/${id}`);
      set({
        currentProject: response.data.project,
        generations: response.data.generations,
        loading: false
      });
      return response.data.project;
    } catch (error) {
      set({ error: error.response?.data?.message || 'Failed to fetch project details', loading: false });
      return null;
    }
  },

  createProject: async (projectName, repositoryUrl = '') => {
    set({ loading: true, error: null });
    try {
      const response = await api.post('/projects', { projectName, repositoryUrl });
      set((state) => ({
        projects: [response.data, ...state.projects],
        loading: false
      }));
      return response.data;
    } catch (error) {
      set({ error: error.response?.data?.message || 'Failed to create project', loading: false });
      return null;
    }
  },

  uploadRepoZip: async (projectName, file) => {
    set({ loading: true, error: null });
    try {
      const formData = new FormData();
      formData.append('projectName', projectName);
      formData.append('file', file);

      const response = await api.post('/repositories/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      set((state) => ({
        projects: [response.data, ...state.projects],
        loading: false
      }));
      return response.data;
    } catch (error) {
      set({ error: error.response?.data?.message || 'Failed to upload repository', loading: false });
      return null;
    }
  },

  importGithub: async (projectName, repositoryUrl) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post('/repositories/github', { projectName, repositoryUrl });
      set((state) => ({
        projects: [response.data, ...state.projects],
        loading: false
      }));
      return response.data;
    } catch (error) {
      set({ error: error.response?.data?.message || 'Failed to import from GitHub', loading: false });
      return null;
    }
  },

  deleteProject: async (id) => {
    set({ loading: true, error: null });
    try {
      await api.delete(`/projects/${id}`);
      set((state) => ({
        projects: state.projects.filter((p) => p._id !== id),
        currentProject: state.currentProject?._id === id ? null : state.currentProject,
        loading: false
      }));
      return true;
    } catch (error) {
      set({ error: error.response?.data?.message || 'Failed to delete project', loading: false });
      return false;
    }
  },

  // Locally update feedback/quality score of a generation
  updateLocalGenerationFeedback: (generationId, liked, comments) => {
    set((state) => ({
      generations: state.generations.map((g) =>
        g._id === generationId ? { ...g, feedback: { liked, comments } } : g
      )
    }));
  },

  addLocalGeneration: (generation) => {
    set((state) => ({
      generations: [generation, ...state.generations]
    }));
  }
}));
