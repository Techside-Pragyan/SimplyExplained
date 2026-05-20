'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '../../lib/api';

export default function DashboardPage() {
  const router = useRouter();
  
  // User profile states
  const [user, setUser] = useState<any>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  // Form states
  const [topic, setTopic] = useState('');
  const [subject, setSubject] = useState('Computer Science');
  const [difficulty, setDifficulty] = useState('Student Mode');
  const [style, setStyle] = useState('Analogy-based');
  const [language, setLanguage] = useState('English');
  const [generating, setGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);

  // Saved items states
  const [savedTopics, setSavedTopics] = useState<any[]>([]);
  const [savedRoadmaps, setSavedRoadmaps] = useState<any[]>([]);
  const [savedFlashcards, setSavedFlashcards] = useState<any[]>([]);
  const [savedQuizzes, setSavedQuizzes] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'generate' | 'history' | 'roadmaps' | 'flashcards' | 'quizzes'>('generate');

  // Loading quotes during AI generation
  const generationQuotes = [
    'Tuning Aegis pedagogical models...',
    'Synthesizing easy analogies...',
    'Compiling step-by-step logic grids...',
    'Formulating active recall questions...',
    'Synthesizing Mermaid diagrams...',
  ];

  useEffect(() => {
    // Fetch profile and user history
    const fetchUserData = async () => {
      try {
        const profile = await api.getMe();
        setUser(profile);
        
        // Fetch historical lists
        const topics = await api.getTopics();
        setSavedTopics(topics);

        const roadmaps = await api.getRoadmaps();
        setSavedRoadmaps(roadmaps);

        const flashcards = await api.getFlashcards();
        setSavedFlashcards(flashcards);

        const quizzes = await api.getQuizzes();
        setSavedQuizzes(quizzes);
      } catch (err: any) {
        console.error('Failed to retrieve user context:', err);
        // Direct unauthorized to login
        router.push('/auth');
      } finally {
        setLoadingProfile(false);
      }
    };

    fetchUserData();
  }, [router]);

  // Rotator effect for AI generation loader
  useEffect(() => {
    let interval: any;
    if (generating) {
      interval = setInterval(() => {
        setGenerationStep((prev) => (prev + 1) % generationQuotes.length);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [generating]);

  const handleLogout = () => {
    api.logout();
    router.push('/auth');
  };

  const handleGenerateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    setGenerating(true);
    setGenerationStep(0);

    try {
      const generated = await api.generateTopic(
        topic,
        subject,
        difficulty,
        style,
        language
      );
      
      // Auto-trigger flashcard generation in the background so they are ready when they click "Flashcards"
      try {
        await api.generateFlashcards(topic, language);
      } catch (fErr) {
        console.warn('Background flashcards gen failed:', fErr);
      }

      router.push(`/topics/${generated._id || generated.id}`);
    } catch (err: any) {
      alert(err.message || 'AI Synthesis failed. Please try again.');
      setGenerating(false);
    }
  };

  if (loadingProfile) {
    return (
      <div className="flex flex-col min-h-screen items-center justify-center bg-[#040408] text-white">
        <svg className="animate-spin h-10 w-10 text-purple-500 mb-4" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span className="text-sm font-semibold tracking-wide text-zinc-400">Loading student environment...</span>
      </div>
    );
  }

  // XP Progress Calculation
  const currentXP = user?.xp || 0;
  const currentLevel = user?.level || 1;
  const xpInCurrentLevel = currentXP % 100;
  const progressPercent = Math.min(100, Math.max(0, xpInCurrentLevel));

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden font-sans pb-16">
      
      {/* Top Banner Navigation */}
      <nav className="w-full bg-[#0a0a14]/60 border-b border-white/5 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-500 to-indigo-600 flex items-center justify-center font-bold text-base text-white">
                S
              </div>
              <span className="text-base font-bold tracking-tight text-white hidden sm:inline">
                Simply<span className="text-purple-400">Explained</span>
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-orange-500/20 bg-orange-950/20 text-orange-400 text-xs font-bold shadow-sm shadow-orange-500/5">
              🔥 {user?.streak || 0} Day Streak
            </div>
            
            <button 
              onClick={handleLogout} 
              className="px-4 py-2 rounded-xl border border-white/10 hover:border-red-500/30 hover:text-red-400 text-xs font-bold text-zinc-400 transition-all"
            >
              Sign Out
            </button>
          </div>

        </div>
      </nav>

      {/* Main Container */}
      <div className="flex-1 w-full max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-4 gap-8 z-10">
        
        {/* Left Side: Student Statistics card */}
        <aside className="lg:col-span-1 flex flex-col gap-6">
          <div className="glass-panel p-6 rounded-3xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-xl pointer-events-none" />
            
            {/* User Profile */}
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-white text-lg font-black shadow-lg">
                {user?.username?.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="text-base font-bold text-white leading-tight">{user?.username}</h3>
                <span className="text-[10px] font-bold text-zinc-500">{user?.email}</span>
              </div>
            </div>

            {/* Level and XP */}
            <div className="mb-6">
              <div className="flex items-center justify-between text-xs font-extrabold text-zinc-300 mb-2">
                <span>Tier Level {currentLevel}</span>
                <span className="text-purple-400">{currentXP} XP Total</span>
              </div>
              <div className="w-full h-3 rounded-full bg-zinc-800 overflow-hidden border border-zinc-700/35">
                <div 
                  className="h-full bg-gradient-to-r from-purple-500 via-purple-600 to-indigo-600 rounded-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="text-[9px] font-bold text-zinc-500 mt-1.5 block">
                {100 - xpInCurrentLevel} XP remaining to Level up!
              </span>
            </div>

            <hr className="border-white/5 my-4" />

            {/* Badges / Achievements list */}
            <div>
              <h4 className="text-xs font-bold text-white mb-3 flex items-center gap-1.5">
                <span>🏆 Achievements</span>
                <span className="px-2 py-0.5 rounded-full bg-purple-950/40 border border-purple-500/25 text-[8px] font-extrabold text-purple-300">
                  {user?.achievements?.length || 0}
                </span>
              </h4>
              
              {user?.achievements && user.achievements.length > 0 ? (
                <div className="flex flex-col gap-3 max-h-[220px] overflow-y-auto pr-1">
                  {user.achievements.map((badge: any, index: number) => (
                    <div 
                      key={badge.id || index} 
                      className="p-2.5 rounded-xl border border-white/5 bg-white/[0.01] hover:bg-white/[0.03] transition-colors flex items-start gap-2.5"
                    >
                      <span className="text-lg">{badge.title.split(' ').pop()}</span>
                      <div className="flex-1">
                        <p className="text-[10px] font-extrabold text-white leading-tight">{badge.title}</p>
                        <p className="text-[8px] font-semibold text-zinc-500 mt-0.5">{badge.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-[10px] font-semibold text-zinc-600 leading-relaxed">
                  No achievements unlocked yet. Take a quiz or complete a roadmap stage to earn your first badge!
                </div>
              )}
            </div>

          </div>

          {/* Action Grid Navigation Tabs */}
          <div className="glass-panel p-3 rounded-2xl flex flex-col gap-1">
            <button
              onClick={() => setActiveTab('generate')}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5 ${activeTab === 'generate' ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20' : 'text-zinc-400 hover:text-white hover:bg-white/[0.02]'}`}
            >
              💡 Create Explanation
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5 ${activeTab === 'history' ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20' : 'text-zinc-400 hover:text-white hover:bg-white/[0.02]'}`}
            >
              📚 Saved Explanations
            </button>
            <button
              onClick={() => setActiveTab('roadmaps')}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5 ${activeTab === 'roadmaps' ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20' : 'text-zinc-400 hover:text-white hover:bg-white/[0.02]'}`}
            >
              🗺️ Study Roadmaps
            </button>
            <button
              onClick={() => setActiveTab('flashcards')}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5 ${activeTab === 'flashcards' ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20' : 'text-zinc-400 hover:text-white hover:bg-white/[0.02]'}`}
            >
              🃏 Active Recall Flashcards
            </button>
            <button
              onClick={() => setActiveTab('quizzes')}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5 ${activeTab === 'quizzes' ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20' : 'text-zinc-400 hover:text-white hover:bg-white/[0.02]'}`}
            >
              📝 Quiz Attempts
            </button>
          </div>
          
          <Link 
            href="/pdf"
            className="w-full text-center px-4 py-3 rounded-2xl border border-emerald-500/20 bg-emerald-950/10 text-emerald-400 hover:bg-emerald-950/20 transition-all font-bold text-xs shadow-sm flex items-center justify-center gap-2"
          >
            📄 PDF Textbook Summarizer
          </Link>
        </aside>

        {/* Right Side: Main Workspace area */}
        <section className="lg:col-span-3">
          
          {/* TAB 1: AI TOPIC GENERATOR FORM */}
          {activeTab === 'generate' && (
            <div className="glass-panel p-8 md:p-10 rounded-3xl relative h-full">
              {generating ? (
                <div className="h-full flex flex-col items-center justify-center py-20 text-center">
                  <div className="w-16 h-16 rounded-full border-4 border-purple-500/10 border-t-purple-500 animate-spin mb-6" />
                  <h3 className="text-xl font-bold text-white mb-2">Synthesizing Explanation</h3>
                  <p className="text-zinc-400 text-sm max-w-sm mb-6 leading-relaxed">
                    SimplyExplained is loading Gemini AI modules to break down your topic. This takes about 5 to 10 seconds!
                  </p>
                  
                  {/* Step Loader Text */}
                  <div className="px-4 py-2.5 rounded-xl border border-purple-500/15 bg-purple-950/25 text-purple-300 text-xs font-bold flex items-center gap-2">
                    <span className="flex h-2 w-2 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
                    </span>
                    {generationQuotes[generationStep]}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleGenerateTopic} className="flex flex-col h-full justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-white mb-2">What concept would you like to master?</h2>
                    <p className="text-zinc-400 text-xs mb-8">
                      Enter any academic concept, algorithm, code library, historical event, or mathematical formula.
                    </p>

                    <div className="flex flex-col gap-6">
                      {/* Topic Input */}
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-bold text-zinc-300">Topic Goal</label>
                        <input
                          type="text"
                          placeholder="e.g., Photosynthesis, Neural Networks, Binary Search trees, Cold War..."
                          value={topic}
                          onChange={(e) => setTopic(e.target.value)}
                          className="px-5 py-4 rounded-xl border border-white/5 bg-black/40 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500/40 focus:bg-black/60 transition-colors w-full"
                          required
                          disabled={generating}
                        />
                      </div>

                      {/* Dropdown Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        
                        <div className="flex flex-col gap-2">
                          <label className="text-xs font-bold text-zinc-300">Subject Area</label>
                          <select
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            className="px-4 py-3.5 rounded-xl border border-white/5 bg-black/40 text-sm text-white focus:outline-none focus:border-purple-500/40 focus:bg-black/60 transition-colors"
                            disabled={generating}
                          >
                            <option value="Computer Science">Computer Science</option>
                            <option value="Physics">Physics</option>
                            <option value="Biology">Biology</option>
                            <option value="Chemistry">Chemistry</option>
                            <option value="Mathematics">Mathematics</option>
                            <option value="History">History</option>
                            <option value="Other">Other Subjects</option>
                          </select>
                        </div>

                        <div className="flex flex-col gap-2">
                          <label className="text-xs font-bold text-zinc-300">Learning Level / Audience</label>
                          <select
                            value={difficulty}
                            onChange={(e) => setDifficulty(e.target.value)}
                            className="px-4 py-3.5 rounded-xl border border-white/5 bg-black/40 text-sm text-white focus:outline-none focus:border-purple-500/40 focus:bg-black/60 transition-colors"
                            disabled={generating}
                          >
                            <option value="Kid Mode">Kid Mode (Simple metaphors)</option>
                            <option value="Beginner Mode">Beginner Mode (Conversational, easy)</option>
                            <option value="Student Mode">Student Mode (Core academic standards)</option>
                            <option value="Exam Prep Mode">Exam Prep Mode (Tricks & sample questions)</option>
                            <option value="Advanced Mode">Advanced Mode (Technical formulas, proofs)</option>
                          </select>
                        </div>

                        <div className="flex flex-col gap-2">
                          <label className="text-xs font-bold text-zinc-300">Teaching / Explanation Style</label>
                          <select
                            value={style}
                            onChange={(e) => setStyle(e.target.value)}
                            className="px-4 py-3.5 rounded-xl border border-white/5 bg-black/40 text-sm text-white focus:outline-none focus:border-purple-500/40 focus:bg-black/60 transition-colors"
                            disabled={generating}
                          >
                            <option value="Analogy-based">Analogy-based (Uses metaphors)</option>
                            <option value="Story-based">Story-based (Compelling narrative)</option>
                            <option value="Bullet-point">Bullet-point (Fact-dense, quick summary)</option>
                            <option value="Detailed">Detailed (Comprehensive, exhaustive)</option>
                            <option value="Visual">Visual (Diagram and process structure focused)</option>
                          </select>
                        </div>

                        <div className="flex flex-col gap-2">
                          <label className="text-xs font-bold text-zinc-300">Target Language</label>
                          <select
                            value={language}
                            onChange={(e) => setLanguage(e.target.value)}
                            className="px-4 py-3.5 rounded-xl border border-white/5 bg-black/40 text-sm text-white focus:outline-none focus:border-purple-500/40 focus:bg-black/60 transition-colors"
                            disabled={generating}
                          >
                            <option value="English">English</option>
                            <option value="Spanish">Spanish</option>
                            <option value="French">French</option>
                            <option value="German">German</option>
                            <option value="Hindi">Hindi</option>
                          </select>
                        </div>

                      </div>
                    </div>
                  </div>

                  {/* Submission Button */}
                  <button
                    type="submit"
                    disabled={generating || !topic.trim()}
                    className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-bold text-sm hover:shadow-lg hover:shadow-purple-500/20 active:scale-[0.99] transition-all disabled:opacity-50 mt-10"
                  >
                    Synthesize Explanation with Gemini
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TAB 2: HISTORY OF EXPLANATIONS */}
          {activeTab === 'history' && (
            <div className="glass-panel p-8 rounded-3xl h-full min-h-[400px]">
              <h2 className="text-xl font-bold text-white mb-2">Saved Academic Explanations</h2>
              <p className="text-zinc-400 text-xs mb-6">Review your previously generated concepts below.</p>

              {savedTopics.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {savedTopics.map((item: any) => (
                    <Link
                      href={`/topics/${item._id || item.id}`}
                      key={item._id || item.id}
                      className="p-5 rounded-2xl border border-white/5 bg-white/[0.01] hover:bg-white/[0.03] hover:border-purple-500/30 transition-all flex flex-col justify-between group"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="px-2 py-0.5 rounded-full border border-purple-500/25 bg-purple-950/20 text-purple-300 text-[8px] font-extrabold">
                            {item.subject}
                          </span>
                          <span className="text-[10px] text-zinc-500 font-semibold">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-white group-hover:text-purple-300 transition-colors mb-2">
                          {item.topic}
                        </h3>
                        <p className="text-zinc-500 text-[10px] leading-relaxed line-clamp-2">
                          {item.analogy}
                        </p>
                      </div>
                      
                      <div className="flex items-center justify-between mt-4">
                        <span className="text-[9px] font-bold text-zinc-400">
                          🎯 {item.difficulty}
                        </span>
                        <span className="text-[10px] text-purple-400 font-extrabold group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                          Study Explanator &rarr;
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <span className="text-3xl mb-4">📚</span>
                  <p className="text-sm font-bold text-white mb-1">Your library is currently empty</p>
                  <p className="text-xs text-zinc-500 max-w-xs leading-relaxed mb-6">
                    Enter a concept in the "Create Explanation" tab to generate your first AI learning materials!
                  </p>
                  <button
                    onClick={() => setActiveTab('generate')}
                    className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all"
                  >
                    Generate Now
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: STUDY ROADMAPS */}
          {activeTab === 'roadmaps' && (
            <div className="glass-panel p-8 rounded-3xl h-full min-h-[400px]">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-white mb-2">Career & Skill Roadmaps</h2>
                  <p className="text-zinc-400 text-xs">Access generated multi-stage academic master paths.</p>
                </div>
                <Link
                  href="/roadmap"
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-sm"
                >
                  Create New Roadmap
                </Link>
              </div>

              {savedRoadmaps.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {savedRoadmaps.map((map: any) => {
                    const completedNodes = map.nodes?.filter((n: any) => n.status === 'completed')?.length || 0;
                    const totalNodes = map.nodes?.length || 6;
                    const percent = Math.floor((completedNodes / totalNodes) * 100);

                    return (
                      <Link
                        href={`/roadmap?id=${map._id || map.id}`}
                        key={map._id || map.id}
                        className="p-5 rounded-2xl border border-white/5 bg-white/[0.01] hover:bg-white/[0.03] hover:border-purple-500/30 transition-all group"
                      >
                        <h3 className="text-base font-bold text-white group-hover:text-purple-300 transition-colors mb-3">
                          {map.topic}
                        </h3>
                        <div className="flex items-center justify-between text-[10px] font-bold text-zinc-400 mb-2">
                          <span>Progress Tracker</span>
                          <span>{completedNodes}/{totalNodes} Stages ({percent}%)</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden mb-4">
                          <div 
                            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-300"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-purple-400 font-extrabold flex justify-end gap-1">
                          Navigate Path &rarr;
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <span className="text-3xl mb-4">🗺️</span>
                  <p className="text-sm font-bold text-white mb-1">No roadmaps generated yet</p>
                  <p className="text-xs text-zinc-500 max-w-xs leading-relaxed mb-6">
                    Synthesize structured, step-by-step career milestones to master complex subjects.
                  </p>
                  <Link
                    href="/roadmap"
                    className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all"
                  >
                    Build Career Roadmap
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: ACTIVE RECALL FLASHCARDS */}
          {activeTab === 'flashcards' && (
            <div className="glass-panel p-8 rounded-3xl h-full min-h-[400px]">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-white mb-2">Active Recall Study Decks</h2>
                  <p className="text-zinc-400 text-xs">Practice quick retention cards to double memory indices.</p>
                </div>
                <Link
                  href="/flashcards"
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-sm"
                >
                  Flashcard Box
                </Link>
              </div>

              {savedFlashcards.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {savedFlashcards.map((deck: any) => (
                    <Link
                      href={`/flashcards?topic=${encodeURIComponent(deck.topic)}`}
                      key={deck._id || deck.id}
                      className="p-5 rounded-2xl border border-white/5 bg-white/[0.01] hover:bg-white/[0.03] hover:border-purple-500/30 transition-all group flex flex-col justify-between"
                    >
                      <div>
                        <h3 className="text-base font-bold text-white group-hover:text-purple-300 transition-colors mb-2">
                          {deck.topic}
                        </h3>
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-950/40 border border-indigo-500/20 text-[9px] font-bold text-indigo-300">
                          🎴 {deck.cards?.length || 0} Flashcards
                        </span>
                      </div>
                      <span className="text-[10px] text-purple-400 font-extrabold flex justify-end gap-1 mt-4">
                        Review Deck &rarr;
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <span className="text-3xl mb-4">🎴</span>
                  <p className="text-sm font-bold text-white mb-1">No flashcard study decks found</p>
                  <p className="text-xs text-zinc-500 max-w-xs leading-relaxed mb-6">
                    Generating a topic explanation automatically builds matching recall cards here! Let's get started.
                  </p>
                  <button
                    onClick={() => setActiveTab('generate')}
                    className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all"
                  >
                    Create Topic
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: QUIZZES HISTORY */}
          {activeTab === 'quizzes' && (
            <div className="glass-panel p-8 rounded-3xl h-full min-h-[400px]">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-white mb-2">Comprehension Quiz History</h2>
                  <p className="text-zinc-400 text-xs">Review past quiz scores and active recall grades.</p>
                </div>
              </div>

              {savedQuizzes.length > 0 ? (
                <div className="flex flex-col gap-4">
                  {savedQuizzes.map((quiz: any) => {
                    const pct = Math.floor((quiz.score / quiz.totalQuestions) * 100);
                    return (
                      <div
                        key={quiz._id || quiz.id}
                        className="p-4 rounded-xl border border-white/5 bg-white/[0.01] flex items-center justify-between"
                      >
                        <div>
                          <span className="text-[9px] font-bold text-zinc-500 block mb-1">
                            {new Date(quiz.createdAt).toLocaleDateString()} at {new Date(quiz.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <h4 className="text-sm font-bold text-white">{quiz.topic}</h4>
                          <p className="text-[10px] text-zinc-400 mt-1">Difficulty: {quiz.difficulty}</p>
                        </div>
                        
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <span className="text-sm font-black text-white">{quiz.score}/{quiz.totalQuestions}</span>
                            <span className={`block text-[9px] font-bold mt-0.5 ${pct >= 80 ? 'text-emerald-400' : pct >= 60 ? 'text-orange-400' : 'text-red-400'}`}>
                              Score: {pct}%
                            </span>
                          </div>
                          
                          <Link
                            href={`/quiz?topic=${encodeURIComponent(quiz.topic)}&subject=${encodeURIComponent(quiz.subject)}&difficulty=${encodeURIComponent(quiz.difficulty)}`}
                            className="px-3 py-1.5 rounded-lg border border-purple-500/25 bg-purple-950/20 text-purple-400 hover:text-white hover:bg-purple-600 transition-all text-[10px] font-bold"
                          >
                            Retake
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <span className="text-3xl mb-4">📝</span>
                  <p className="text-sm font-bold text-white mb-1">No quiz history recorded</p>
                  <p className="text-xs text-zinc-500 max-w-xs leading-relaxed mb-6">
                    Practice comprehension quizzes to secure your memory and earn large amounts of study XP!
                  </p>
                  <button
                    onClick={() => setActiveTab('generate')}
                    className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all"
                  >
                    Synthesize Topic & Take Quiz
                  </button>
                </div>
              )}
            </div>
          )}

        </section>

      </div>
    </div>
  );
}
