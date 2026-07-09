import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { LogOut, Terminal, Layers, LayoutDashboard } from 'lucide-react';

const AppLayout = ({ children }) => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-[#F3F4F6] flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-[#242C3F] bg-[#161B26] px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <Terminal className="text-indigo-400 w-6 h-6 animate-pulse" />
          <Link to="/" className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent tracking-wide">
            TestGenAI
          </Link>
          <span className="text-xs bg-[#242C3F] px-2 py-0.5 rounded text-indigo-300 font-mono">v1.0.0</span>
        </div>

        <nav className="flex items-center gap-6">
          <Link to="/dashboard" className="flex items-center gap-2 text-sm text-gray-300 hover:text-indigo-400 transition-colors">
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </Link>
          <div className="h-4 w-[1px] bg-[#242C3F]"></div>
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-end">
              <span className="text-sm font-medium text-gray-200">{user?.name || 'Developer'}</span>
              <span className="text-xs text-gray-400 font-mono">{user?.email}</span>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#242C3F] bg-[#1F293D] hover:bg-[#2B3954] hover:text-red-400 transition-all text-sm"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </nav>
      </header>

      {/* Main Workspace Container */}
      <main className="flex-1 flex flex-col w-full max-w-7xl mx-auto p-6">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#242C3F] py-4 bg-[#161B26] text-center text-xs text-gray-500 font-mono">
        &copy; {new Date().getFullYear()} TestGenAI. Spec-Driven AI Quality Assurance Tool.
      </footer>
    </div>
  );
};

export default AppLayout;
