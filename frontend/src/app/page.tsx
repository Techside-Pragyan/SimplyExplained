'use strict';

import Link from 'next/link';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden font-sans">
      {/* Decorative Blur Backgrounds */}
      <div className="absolute top-[-10%] left-[-10%] w-[45%] h-[45%] rounded-full bg-purple-900/10 blur-[120px] pointer-events-none animate-pulse-glow" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[45%] h-[45%] rounded-full bg-emerald-950/10 blur-[120px] pointer-events-none" />

      {/* Header / Navigation */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-500 to-indigo-600 flex items-center justify-center font-bold text-lg text-white shadow-lg shadow-purple-500/20">
            S
          </div>
          <span className="text-xl font-bold tracking-tight text-white">
            Simply<span className="text-purple-400">Explained</span>
          </span>
        </div>

        <div className="flex items-center gap-4">
          <Link 
            href="/auth" 
            className="px-6 py-2.5 rounded-xl border border-white/10 text-zinc-300 font-medium text-sm hover:border-purple-500/30 hover:text-white transition-all duration-300"
          >
            Log In
          </Link>
          <Link 
            href="/auth?signup=true" 
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-medium text-sm hover:shadow-lg hover:shadow-purple-500/20 transition-all duration-300 transform hover:scale-[1.02]"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 flex flex-col items-center justify-center text-center py-20 md:py-32 z-10">
        {/* Sleek Alert Tag */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-purple-500/20 bg-purple-950/20 text-purple-300 text-xs font-semibold mb-8 animate-float">
          ✨ Supercharged with Gemini AI
        </div>

        {/* Hero Title */}
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-white mb-6 leading-tight">
          Master Complex Concepts <br />
          <span className="text-gradient-purple font-black">In Plain English.</span>
        </h1>

        {/* Hero Subtitle */}
        <p className="max-w-2xl text-lg md:text-xl text-zinc-400 font-medium mb-12 leading-relaxed">
          SimplyExplained breaks down textbooks, math, and code into easy analogies, interactive timelines, conceptual roadmaps, and custom AI-tutor chats designed for students.
        </p>

        {/* Call to Action Button */}
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center mb-24">
          <Link 
            href="/auth?signup=true" 
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-purple-500 via-purple-600 to-indigo-600 text-white font-bold text-base shadow-xl shadow-purple-500/20 hover:scale-[1.03] active:scale-[0.98] transition-all duration-200"
          >
            Start Learning for Free
          </Link>
          <Link 
            href="#features" 
            className="w-full sm:w-auto px-8 py-4 rounded-2xl border border-white/10 bg-white/[0.02] text-zinc-300 font-semibold text-base hover:bg-white/[0.05] hover:text-white transition-all duration-200"
          >
            Explore Features
          </Link>
        </div>

        {/* Visual Feature Grids */}
        <div id="features" className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full py-10 text-left">
          
          {/* Card 1 */}
          <div className="glass-panel glass-panel-hover p-8 rounded-3xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-xl group-hover:bg-purple-500/10 transition-colors" />
            <div className="w-12 h-12 rounded-2xl bg-purple-950/40 border border-purple-500/20 flex items-center justify-center text-purple-400 text-xl font-bold mb-6">
              💡
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Custom Explanations</h3>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Synthesize topics into 5 levels from Kid Mode to Advanced, with storytelling styles, analogies, and dynamic diagrams.
            </p>
          </div>

          {/* Card 2 */}
          <div className="glass-panel glass-panel-hover p-8 rounded-3xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl group-hover:bg-emerald-500/10 transition-colors" />
            <div className="w-12 h-12 rounded-2xl bg-emerald-950/40 border border-emerald-500/20 flex items-center justify-center text-emerald-400 text-xl font-bold mb-6">
              🤖
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Aegis Interactive Tutor</h3>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Chat directly with Aegis, a supportive AI teacher who clarifies confusion, provides helpful study hints, and motivates your progress.
            </p>
          </div>

          {/* Card 3 */}
          <div className="glass-panel glass-panel-hover p-8 rounded-3xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl group-hover:bg-indigo-500/10 transition-colors" />
            <div className="w-12 h-12 rounded-2xl bg-indigo-950/40 border border-indigo-500/20 flex items-center justify-center text-indigo-400 text-xl font-bold mb-6">
              🏆
            </div>
            <h3 className="text-xl font-bold text-white mb-3">Gamified Study Metrics</h3>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Practice active recall flashcards and take custom quizzes to score study XP, raise your academic level, and unlock cool digital badges.
            </p>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-white/5 py-8 mt-20 z-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between text-zinc-500 text-xs font-semibold">
          <span>&copy; {new Date().getFullYear()} SimplyExplained. Designed for Next-Gen Learners.</span>
          <div className="flex gap-6 mt-4 sm:mt-0">
            <span className="hover:text-zinc-400 transition-colors cursor-pointer">Terms of Service</span>
            <span className="hover:text-zinc-400 transition-colors cursor-pointer">Privacy Policy</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
