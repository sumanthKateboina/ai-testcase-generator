import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Terminal, Shield, Sparkles, Code, ArrowRight } from 'lucide-react';

const LandingPage = () => {
  const { token } = useAuthStore();

  // If user is already logged in, redirect them to dashboard
  if (token) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-[#0B0F19] text-[#F3F4F6] flex flex-col font-sans">
      {/* Decorative background glows */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Header */}
      <header className="max-w-7xl mx-auto w-full px-6 py-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <Terminal className="text-indigo-400 w-6 h-6 animate-pulse" />
          <span className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent tracking-wide">
            TestGenAI
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-sm font-medium text-gray-300 hover:text-white transition-colors">
            Login
          </Link>
          <Link to="/signup" className="text-sm font-medium bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded-lg text-white transition-all shadow-lg shadow-indigo-600/20">
            Sign Up Free
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 max-w-4xl mx-auto py-16 z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#242C3F] bg-[#161B26] text-xs font-mono text-indigo-300 mb-8 animate-bounce">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Spec-Driven Development Powered QA</span>
        </div>

        <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight mb-6 leading-tight">
          Intelligent Test Generation <br />
          <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-violet-400 bg-clip-text text-transparent">
            For Your Whole Codebase
          </span>
        </h1>

        <p className="text-lg md:text-xl text-gray-400 max-w-2xl mb-10 leading-relaxed">
          Upload your repository or connect your GitHub. TestGenAI maps your codebase, detects frameworks and API endpoints, and generates unit, integration, and end-to-end tests instantly.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 mb-16">
          <Link to="/signup" className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-8 py-4 rounded-xl transition-all shadow-xl shadow-indigo-600/30 hover:scale-105">
            <span>Get Started Immediately</span>
            <ArrowRight className="w-5 h-5" />
          </Link>
          <Link to="/login" className="flex items-center justify-center gap-2 border border-[#242C3F] bg-[#161B26] hover:bg-[#202737] text-gray-300 font-medium px-8 py-4 rounded-xl transition-all hover:scale-105">
            <span>Access Developer Workspace</span>
          </Link>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left w-full max-w-5xl mt-8">
          <div className="p-6 rounded-2xl border border-[#242C3F] bg-[#161B26]/80 backdrop-blur-md">
            <div className="p-3 bg-indigo-500/10 rounded-xl w-fit text-indigo-400 mb-4">
              <Code className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold mb-2">Workspace Analyzer</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              Scans directory hierarchies, identifying models, schemas, controller paths, and technology versions instantly.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-[#242C3F] bg-[#161B26]/80 backdrop-blur-md">
            <div className="p-3 bg-violet-500/10 rounded-xl w-fit text-violet-400 mb-4">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold mb-2">Multi-Paradigm Tests</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              Generate unit tests, route validation tests, edge-cases, and negative schemas with customized configuration.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-[#242C3F] bg-[#161B26]/80 backdrop-blur-md">
            <div className="p-3 bg-emerald-500/10 rounded-xl w-fit text-emerald-400 mb-4">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold mb-2">Memory Embeddings</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              Stores generated suites and vectors locally in MongoDB, recalling historical successes to refine future output quality.
            </p>
          </div>
        </div>
      </main>

      <footer className="border-t border-[#242C3F] py-8 text-center text-xs text-gray-500 font-mono mt-auto">
        &copy; {new Date().getFullYear()} TestGenAI. Built on Spec-Driven Development principles.
      </footer>
    </div>
  );
};

export default LandingPage;
