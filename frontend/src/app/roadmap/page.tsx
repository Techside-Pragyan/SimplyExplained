'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '../../lib/api';

export default function RoadmapPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mapId = searchParams.get('id');

  // List & selection states
  const [roadmaps, setRoadmaps] = useState<any[]>([]);
  const [activeMap, setActiveMap] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Form states
  const [newTopic, setNewTopic] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generatingStep, setGeneratingStep] = useState(0);

  // Post update indicators
  const [xpAwarded, setXpAwarded] = useState(0);
  const [levelUpMessage, setLevelUpMessage] = useState('');
  const [achievementUnlocked, setAchievementUnlocked] = useState<any>(null);

  const loaderQuotes = [
    'Analyzing academic prerequisite branches...',
    'Formulating stage-by-step master objectives...',
    'Securing chronological step boundaries...',
    'Finalizing professional milestones...',
  ];

  useEffect(() => {
    const fetchRoadmaps = async () => {
      try {
        const list = await api.getRoadmaps();
        setRoadmaps(list);

        if (mapId) {
          const match = list.find((r: any) => r._id === mapId || r.id === mapId);
          if (match) {
            setActiveMap(match);
          }
        }
      } catch (err: any) {
        console.error('Error fetching roadmaps:', err);
        router.push('/dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchRoadmaps();
  }, [mapId, router]);

  // AI loading quotes rotator
  useEffect(() => {
    let interval: any;
    if (generating) {
      interval = setInterval(() => {
        setGeneratingStep((prev) => (prev + 1) % loaderQuotes.length);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [generating]);

  const handleGenerateRoadmap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopic.trim()) return;

    setGenerating(true);
    setGeneratingStep(0);

    try {
      const generated = await api.generateRoadmap(newTopic, 'English');
      
      // Refresh roadmap data and load
      const refreshedList = await api.getRoadmaps();
      setRoadmaps(refreshedList);
      
      router.push(`/roadmap?id=${generated._id || generated.id}`);
    } catch (err: any) {
      alert(err.message || 'AI Synthesis failed.');
      setGenerating(false);
    }
  };

  const handleCompleteNode = async (nodeId: string) => {
    if (!activeMap) return;
    
    // Clear old banners
    setXpAwarded(0);
    setLevelUpMessage('');
    setAchievementUnlocked(null);

    try {
      const result = await api.updateRoadmapNode(
        activeMap._id || activeMap.id,
        nodeId,
        'completed'
      );

      // Update active map state locally
      setActiveMap(result.roadmap);
      
      if (result.xpAwarded > 0) {
        setXpAwarded(result.xpAwarded);
        
        if (result.didLevelUp) {
          setLevelUpMessage(`Reached Experience Level ${result.newLevel}! 🎉`);
        }

        if (result.achievementsUnlocked && result.achievementsUnlocked.length > 0) {
          setAchievementUnlocked(result.achievementsUnlocked[0]);
        }

        // Proactively refresh top user profiles in cache if we went to dashboard
        try {
          await api.getMe();
        } catch (meErr) {
          console.warn('Silent refresh failed:', meErr);
        }
      }

      // Hide rewards banners after 6 seconds
      setTimeout(() => {
        setXpAwarded(0);
        setLevelUpMessage('');
        setAchievementUnlocked(null);
      }, 6000);

    } catch (err: any) {
      alert('Failed to complete study milestone.');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen items-center justify-center bg-[#040408] text-white">
        <div className="w-10 h-10 rounded-full border-4 border-purple-500/10 border-t-purple-500 animate-spin mb-4" />
        <span className="text-sm font-semibold tracking-wide text-zinc-400">Loading master learning roadmap...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden font-sans pb-16 justify-center py-10 px-6">
      
      {/* Background glow backdrop */}
      <div className="absolute top-[20%] left-[50%] translate-x-[-50%] translate-y-[-50%] w-[350px] h-[350px] rounded-full bg-purple-600/5 blur-[100px] pointer-events-none" />

      {/* Dynamic Floating Rewards Banners */}
      {(xpAwarded > 0 || levelUpMessage || achievementUnlocked) && (
        <div className="fixed top-24 right-6 z-50 flex flex-col gap-3 animate-float max-w-sm">
          {xpAwarded > 0 && (
            <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-950/20 text-emerald-300 text-xs font-bold shadow-lg">
              🔥 Stage Completed! Earned +{xpAwarded} Study XP!
            </div>
          )}
          {levelUpMessage && (
            <div className="p-4 rounded-xl border border-purple-500/20 bg-purple-950/20 text-purple-300 text-xs font-bold shadow-lg">
              🎉 LEVEL UP! {levelUpMessage}
            </div>
          )}
          {achievementUnlocked && (
            <div className="p-4 rounded-xl border border-yellow-500/20 bg-yellow-950/20 text-yellow-300 text-xs font-bold shadow-lg flex gap-2">
              <span>⭐</span>
              <div>
                <p className="font-extrabold">{achievementUnlocked.title}</p>
                <p className="text-[10px] text-zinc-400 mt-0.5">{achievementUnlocked.description}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Header bar */}
      <header className="w-full max-w-2xl mx-auto flex items-center justify-between mb-6 z-10">
        <Link 
          href="/dashboard" 
          className="px-3.5 py-2 rounded-xl border border-white/10 text-xs font-bold text-zinc-400 hover:text-white transition-all"
        >
          &larr; Dashboard
        </Link>
        <span className="px-3 py-1 rounded-full border border-purple-500/25 bg-purple-950/20 text-purple-300 text-[10px] font-extrabold uppercase">
          🗺️ Master Path Builder
        </span>
      </header>

      {/* Main panel */}
      <main className="w-full max-w-2xl mx-auto glass-panel p-8 md:p-10 rounded-3xl z-10 relative min-h-[420px]">
        
        {generating ? (
          /* SYSTEM LOADER DURING AI GENERATION */
          <div className="flex flex-col items-center justify-center py-20 text-center w-full">
            <div className="w-14 h-14 rounded-full border-4 border-purple-500/10 border-t-purple-500 animate-spin mb-6" />
            <h3 className="text-xl font-bold text-white mb-2">Formulating Career Map</h3>
            <p className="text-zinc-400 text-sm max-w-sm mb-6 leading-relaxed">
              Gemini AI Study counselors are building a custom multi-stage study syllabus based on modern industry standards.
            </p>
            <div className="px-4 py-2 rounded-xl border border-purple-500/15 bg-purple-950/20 text-purple-300 text-xs font-bold flex items-center gap-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
              </span>
              {loaderQuotes[generatingStep]}
            </div>
          </div>
        ) : !activeMap ? (
          /* NO MAP ACTIVE - GENERATE MAP FORM */
          <form onSubmit={handleGenerateRoadmap} className="w-full flex flex-col justify-between h-full">
            <div>
              <h2 className="text-2xl font-bold text-white mb-2">Build a Milestone Roadmap</h2>
              <p className="text-zinc-400 text-xs mb-8">
                Enter any career objective, master's degree goal, complex engineering framework, or subject to structure a custom learning syllabus.
              </p>

              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-zinc-300">Skill or Subject Goal</label>
                  <input
                    type="text"
                    placeholder="e.g., Artificial Intelligence Engineer, Quantum Computing, Microeconomics Master..."
                    value={newTopic}
                    onChange={(e) => setNewTopic(e.target.value)}
                    className="px-5 py-4 rounded-xl border border-white/5 bg-black/40 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500/40 focus:bg-black/60 transition-colors w-full"
                    required
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={generating || !newTopic.trim()}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-bold text-sm hover:shadow-lg hover:shadow-purple-500/20 active:scale-[0.99] transition-all disabled:opacity-50 mt-10"
            >
              Synthesize 6-Stage Master Roadmap &rarr;
            </button>
          </form>
        ) : (
          /* ROADMAP TIMELINE RENDERER ACTIVE SCREEN */
          <div className="w-full">
            
            {/* Header info */}
            <div className="flex items-start justify-between mb-8">
              <div>
                <span className="px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700/35 text-[9px] font-bold text-zinc-400 uppercase tracking-widest block mb-2 max-w-[max-content]">
                  Learning Path Objective
                </span>
                <h2 className="text-xl font-bold text-white leading-tight">{activeMap.topic}</h2>
              </div>

              <button
                onClick={() => router.push('/roadmap')}
                className="px-3 py-1.5 rounded-lg border border-white/10 hover:border-purple-500/25 text-zinc-400 hover:text-white transition-all text-[10px] font-bold"
              >
                + New Path
              </button>
            </div>

            {/* Nodes timeline list */}
            <div className="flex flex-col gap-6 relative pl-4 border-l border-zinc-800/80">
              
              {activeMap.nodes?.map((node: any, idx: number) => {
                const isLocked = node.status === 'locked';
                const isUnlocked = node.status === 'unlocked';
                const isCompleted = node.status === 'completed';

                let borderStyle = 'border-zinc-800 bg-[#04040a]/40 opacity-50';
                let circleStyle = 'border-zinc-700 bg-[#04040a]';
                
                if (isUnlocked) {
                  borderStyle = 'border-purple-500/25 bg-purple-950/5 hover:border-purple-500/40';
                  circleStyle = 'border-purple-500 bg-black animate-pulse';
                }
                if (isCompleted) {
                  borderStyle = 'border-emerald-500/25 bg-emerald-950/5';
                  circleStyle = 'border-emerald-500 bg-emerald-500 text-white';
                }

                return (
                  <div key={node.id || idx} className="relative group">
                    {/* Circle Node indicator */}
                    <div className={`absolute left-[-26px] top-4 w-[12px] h-[12px] rounded-full border-2 text-[7px] font-bold flex items-center justify-center transition-colors ${circleStyle}`}>
                      {isCompleted && '✓'}
                    </div>

                    {/* Stage panel */}
                    <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-all ${borderStyle}`}>
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h4 className="text-sm font-bold text-white leading-tight">{node.title}</h4>
                          <span className="px-2 py-0.5 rounded bg-zinc-800/50 border border-white/5 text-[8px] font-bold text-zinc-500">
                            ⏱️ {node.duration}
                          </span>
                        </div>
                        <p className="text-zinc-400 text-xs mt-1.5 leading-relaxed font-semibold">
                          {node.description}
                        </p>
                      </div>

                      {/* Status Action Buttons */}
                      <div>
                        {isCompleted && (
                          <span className="px-3 py-1 rounded bg-emerald-950/30 border border-emerald-500/20 text-emerald-400 text-[9px] font-extrabold uppercase">
                            ✓ Mastered
                          </span>
                        )}
                        {isUnlocked && (
                          <button
                            onClick={() => handleCompleteNode(node.id)}
                            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-[10px] transition-all shadow-sm"
                          >
                            Mark Completed
                          </button>
                        )}
                        {isLocked && (
                          <span className="px-3 py-1 rounded bg-zinc-950 border border-white/5 text-zinc-600 text-[9px] font-extrabold uppercase tracking-wider">
                            🔒 Locked
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

            </div>

            {/* Change objectives bottom buttons */}
            {activeMap.nodes?.every((n: any) => n.status === 'completed') && (
              <div className="mt-10 p-5 rounded-2xl border border-yellow-500/25 bg-yellow-950/20 text-center animate-float">
                <span className="text-3xl mb-2 inline-block">🏆</span>
                <h4 className="text-sm font-bold text-white">Full Pathway Mastered!</h4>
                <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto leading-relaxed">
                  Congratulations! You have completed all 6 stages of this learning path and unlocked the **Roadmap Master** milestone badge!
                </p>
              </div>
            )}

          </div>
        )}

      </main>
    </div>
  );
}
