import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, Heart, Shield, Zap } from 'lucide-react';

const testAccounts = [
  { role: 'Super Admin', username: 'admin', color: 'bg-purple-100 text-purple-700 border-purple-200' },
  { role: 'Hospital Admin', username: 'hospadmin', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  { role: 'Doctor', username: 'dr.sarah', color: 'bg-teal-100 text-teal-700 border-teal-200' },
  { role: 'Nurse', username: 'nurse.clara', color: 'bg-green-100 text-green-700 border-green-200' },
  { role: 'Receptionist', username: 'receptionist.maya', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  { role: 'Pharmacist', username: 'pharma.elena', color: 'bg-orange-100 text-orange-700 border-orange-200' },
  { role: 'Lab Tech', username: 'lab.alex', color: 'bg-pink-100 text-pink-700 border-pink-200' },
  { role: 'Radiology Tech', username: 'rad.kevin', color: 'bg-cyan-100 text-cyan-700 border-cyan-200' },
  { role: 'Accountant', username: 'acct.sophia', color: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState(import.meta.env.DEV ? 'admin' : '');
  const [password, setPassword] = useState(import.meta.env.DEV ? 'vitanex123' : '');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(username, password);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Invalid username or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (uname: string) => {
    setUsername(uname);
    setPassword('vitanex123');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-900 via-navy-800 to-teal-900 flex items-center justify-center p-4"
      style={{ background: 'linear-gradient(135deg, #0B132B 0%, #1C2951 50%, #0f4c5c 100%)' }}>
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-0 rounded-3xl overflow-hidden shadow-2xl">
        {/* Left Panel - Branding */}
        <div className="relative p-10 flex flex-col justify-between"
          style={{ background: 'linear-gradient(160deg, #0EA5E9 0%, #14B8A6 100%)' }}>
          <div className="absolute inset-0 opacity-10"
            style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, white 1px, transparent 1px), radial-gradient(circle at 80% 80%, white 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
          <div className="relative">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
                <Heart className="w-7 h-7 text-white fill-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">VitaNex HMS</h1>
                <p className="text-blue-100 text-sm">Smarter Care. Connected Health.</p>
              </div>
            </div>
            <h2 className="text-3xl font-bold text-white mb-4 leading-tight">
              Modern Hospital<br />Management System
            </h2>
            <p className="text-blue-100 text-base leading-relaxed mb-8">
              A full-featured hospital management demonstration covering patients, appointments, billing, laboratory, pharmacy, and hospital operations. Manage patients, appointments, billing, lab, pharmacy, and more — all in one place.
            </p>
            <div className="space-y-3">
              {[
                { icon: Shield, text: 'Role-based access control with 9 staff roles' },
                { icon: Zap, text: 'Real-time dashboard with live hospital statistics' },
                { icon: Heart, text: 'Complete patient lifecycle management' },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-blue-50 text-sm">{text}</span>
                </div>
              ))}
            </div>
          </div>
          {import.meta.env.DEV && <div className="relative mt-8">
            <p className="text-blue-200 text-xs mb-3 font-medium uppercase tracking-wider">Quick Access — Development Demo Accounts</p>
            <div className="grid grid-cols-2 gap-2">
              {testAccounts.map(account => (
                <button
                  key={account.username}
                  onClick={() => quickLogin(account.username)}
                  className="text-left px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 transition-all border border-white/20 group"
                >
                  <div className="text-white/60 text-xs">{account.role}</div>
                  <div className="text-white text-xs font-mono font-medium truncate">{account.username}</div>
                </button>
              ))}
            </div>
            <p className="text-blue-200/70 text-xs mt-2">Development accounts use the seeded demo password.</p>
          </div>}
        </div>

        {/* Right Panel - Login Form */}
        <div className="bg-white dark:bg-gray-900 p-10 flex flex-col justify-center">
          <div className="max-w-sm mx-auto w-full">
            <div className="mb-8">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Welcome back</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm">Sign in to your VitaNex account</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
                  placeholder="Enter your username"
                  required
                  autoComplete="username"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full px-4 py-3 pr-12 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                  <p className="text-red-700 dark:text-red-400 text-sm">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl font-semibold text-white transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                style={{ background: loading ? '#94a3b8' : 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Signing in...
                  </>
                ) : 'Sign In to VitaNex HMS'}
              </button>
            </form>

            <div className="mt-6 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
              <p className="text-amber-800 dark:text-amber-300 text-xs font-medium mb-1">Demo System</p>
              <p className="text-amber-700 dark:text-amber-400 text-xs">
                {import.meta.env.DEV ? 'Local development includes seeded demo accounts. Use the role shortcuts on the left to fill development credentials.' : 'Hosted demonstration environment. Sign in with the administrator credentials supplied by the deployment owner. Additional staff accounts must be created by an administrator.'}
              </p>
            </div>

            <p className="text-center text-gray-400 dark:text-gray-600 text-xs mt-6">
              VitaNex HMS v1.0 &bull; © 2026 VitaNex Health Technologies
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
