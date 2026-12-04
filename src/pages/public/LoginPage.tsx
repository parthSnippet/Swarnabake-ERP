import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { ROLE_PERMISSIONS } from '../../constants/permissions';
import { useErp } from '../../contexts/ErpContext';
import { Modal } from '../../components/common/Modal';

export const LoginPage: React.FC = () => {
  const { state, login, quickDemoLogin } = useErp();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('owner@swarnabake.in');
  const [password, setPassword] = useState('demo123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!identifier.trim()) {
      setErrorMsg('Email or username is required.');
      return;
    }
    if (!password.trim() || password.length < 4) {
      setErrorMsg('Please enter a valid demo password (demo123).');
      return;
    }
    const res = login(identifier, password);
    if (!res.ok || !res.user) {
      setErrorMsg(res.error ?? 'Authentication failed.');
      return;
    }
    navigate(ROLE_PERMISSIONS[res.user.role].defaultRoute);
  };

  const handleDemoSelect = (userId: string) => {
    const user = quickDemoLogin(userId);
    if (user) {
      navigate(ROLE_PERMISSIONS[user.role].defaultRoute);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.includes('@')) {
      toast.error('Enter a valid email address.');
      return;
    }
    toast.info(`Simulated Password Reset: In production, a reset token would be dispatched to ${resetEmail}. Demo password remains "demo123".`);
    setForgotOpen(false);
    setResetEmail('');
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 h-14 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to SwarnaBake Public Site</span>
        </Link>
        <span className="font-display font-bold text-sm text-slate-900">SwarnaBake ERP · Interactive Demo</span>
      </header>

      <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Credential Login Form */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
          <div className="mb-6">
            <h1 className="font-display text-2xl font-bold text-slate-900">Sign in to ERP Portal</h1>
            <p className="text-xs text-slate-600 mt-1.5">
              Simulated authentication environment. Select any of the 12 RBAC roles on the right or enter demo credentials below.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-[#CF222E]">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email or Username <span className="text-[#CF222E]">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="owner@swarnabake.in"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F6FEB]/25 focus:border-[#1F6FEB]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password <span className="text-[#CF222E]">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="demo123"
                  className="w-full pl-9 pr-10 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F6FEB]/25 focus:border-[#1F6FEB]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-[#1F6FEB]"
                />
                <span>Remember demo session</span>
              </label>
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="font-medium text-[#1F6FEB] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0] transition-colors"
            >
              Sign In to Workspace
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200 text-xs text-slate-500 space-y-1">
            <p className="font-semibold text-slate-700">Demo Security Disclosure</p>
            <p>
              All 12 accounts share demo password <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-800">demo123</code>. Role permissions and facility isolation are simulated in React state for demonstration; production enforces auth and RBAC server-side.
            </p>
          </div>
        </div>

        {/* Right: 12 Demo Accounts Quick Selector */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">12-Role Demo Account Matrix</h2>
              <p className="text-xs text-slate-500 mt-0.5">Click any role card for instant one-click login into that persona’s authorized workspace.</p>
            </div>
            <span className="text-xs font-mono text-slate-500">Pwd: demo123</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {state.users.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => handleDemoSelect(u.id)}
                className="text-left p-3.5 rounded-lg border border-slate-200 hover:border-[#1F6FEB] hover:bg-blue-50/30 transition-colors group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-[#1F6FEB] truncate">
                    {u.roleTitle}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 shrink-0">{u.facilityScope}</span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{u.name}</p>
                <p className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">{u.email}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Forgot Password (Demo Simulation)"
        subtitle="Demonstrates password recovery UX without sending external emails."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Registered Demo Email</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="owner@swarnabake.in"
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1F6FEB]/25"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1F6FEB] rounded-lg"
            >
              Simulate Reset Link
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
