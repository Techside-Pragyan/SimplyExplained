'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '../../lib/api';

export default function AuthPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Check if URL parameters request sign-up first
    if (searchParams.get('signup') === 'true') {
      setIsSignUp(true);
    }
  }, [searchParams]);

  // Clear errors when toggling modes
  const toggleMode = () => {
    setIsSignUp(!isSignUp);
    setError('');
    setUsername('');
    setEmail('');
    setPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!email || !password || (isSignUp && !username)) {
      setError('Please fill in all fields.');
      setLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        await api.register(username, email, password);
      } else {
        await api.login(email, password);
      }
      
      // Redirect to main student dashboard
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden items-center justify-center font-sans py-12 px-6">
      {/* Decorative Glow */}
      <div className="absolute top-[30%] left-[50%] translate-x-[-50%] translate-y-[-50%] w-[350px] h-[350px] rounded-full bg-purple-600/10 blur-[100px] pointer-events-none" />

      {/* Main Card */}
      <div className="w-full max-w-md glass-panel p-8 md:p-10 rounded-3xl z-10">
        
        {/* App Logo */}
        <div className="flex items-center gap-3 justify-center mb-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-500 to-indigo-600 flex items-center justify-center font-bold text-base text-white shadow-md">
              S
            </div>
            <span className="text-lg font-bold tracking-tight text-white">
              Simply<span className="text-purple-400">Explained</span>
            </span>
          </Link>
        </div>

        {/* Title */}
        <h2 className="text-2xl font-bold text-center text-white mb-2">
          {isSignUp ? 'Create your Account' : 'Welcome Back Student'}
        </h2>
        <p className="text-xs font-semibold text-zinc-400 text-center mb-8">
          {isSignUp ? 'Enter your details below to launch your workspace' : 'Log in to continue your personalized learning path'}
        </p>

        {/* Error Notification */}
        {error && (
          <div className="p-4 mb-6 rounded-xl border border-red-500/20 bg-red-950/20 text-red-400 text-xs font-semibold text-center leading-relaxed">
            ⚠️ {error}
          </div>
        )}

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {isSignUp && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-zinc-300">Username</label>
              <input
                type="text"
                placeholder="e.g. EinsteinStudent"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="px-4 py-3 rounded-xl border border-white/5 bg-black/40 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500/40 focus:bg-black/60 transition-colors"
                required
              />
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-zinc-300">Email Address</label>
            <input
              type="email"
              placeholder="you@school.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="px-4 py-3 rounded-xl border border-white/5 bg-black/40 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500/40 focus:bg-black/60 transition-colors"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-zinc-300">Password</label>
              {!isSignUp && (
                <span className="text-[10px] font-bold text-purple-400 hover:underline cursor-pointer">
                  Forgot Password?
                </span>
              )}
            </div>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="px-4 py-3 rounded-xl border border-white/5 bg-black/40 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500/40 focus:bg-black/60 transition-colors"
              required
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-bold text-sm hover:shadow-lg hover:shadow-purple-500/20 active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none mt-4"
          >
            {loading ? (
              <span className="inline-flex items-center gap-2 justify-center">
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing...
              </span>
            ) : isSignUp ? (
              'Create Student Account'
            ) : (
              'Log In to Workspace'
            )}
          </button>
        </form>

        {/* Toggle Switch */}
        <div className="mt-8 text-center text-xs font-semibold text-zinc-400">
          {isSignUp ? 'Already have an account? ' : "Don't have an account yet? "}
          <button
            onClick={toggleMode}
            className="text-purple-400 font-bold hover:underline"
          >
            {isSignUp ? 'Log In' : 'Sign Up for Free'}
          </button>
        </div>

      </div>
    </div>
  );
}
