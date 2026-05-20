'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '../../../lib/api';

export default function TopicDetailPage() {
  const router = useRouter();
  const params = useParams();
  const topicId = params.id as string;

  const [topic, setTopic] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [activeTab, setActiveTab] = useState<'content' | 'analogy' | 'timeline' | 'code' | 'diagram'>('content');

  // TTS Voice Synthesis States
  const [isPlayingSpeech, setIsPlayingSpeech] = useState(false);
  const [speechRate, setSpeechRate] = useState(1);
  const speechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Aegis Tutor States
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'tutor'; text: string }>>([]);
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorHints, setTutorHints] = useState<string[]>(['Explain this in simple terms', 'Give me another real-life example']);
  const [encouragement, setEncouragement] = useState('Welcome! I am Aegis. Ask me anything about this topic.');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Code Explainer States
  const [selectedCodeLine, setSelectedCodeLine] = useState<number | null>(null);

  useEffect(() => {
    const fetchTopic = async () => {
      try {
        const data = await api.getTopic(topicId);
        setTopic(data);
        setIsBookmarked(data.isBookmarked || false);
        
        // Auto-select tab based on availability of code breakdown
        if (data.codeBreakdown) {
          setActiveTab('content');
        }
      } catch (err: any) {
        console.error('Error fetching topic details:', err);
        router.push('/dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchTopic();
  }, [topicId, router]);

  // Handle auto-scroll to bottom of tutor chat
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, chatOpen]);

  // Clean up Speech Synthesis when navigating away
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleBookmarkToggle = async () => {
    try {
      const nextState = !isBookmarked;
      setIsBookmarked(nextState);
      await api.bookmarkTopic(topicId, nextState);
    } catch (err) {
      console.error('Failed to toggle bookmark:', err);
    }
  };

  // Web Speech Synthesis Playback
  const handleToggleSpeech = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      alert('Speech Synthesis is not supported in this browser.');
      return;
    }

    if (isPlayingSpeech) {
      window.speechSynthesis.cancel();
      setIsPlayingSpeech(false);
      return;
    }

    // Clean markdown characters out of content text for clean speaking
    const cleanText = topic.content
      .replace(/[#*`_>\[\]()]/g, ' ')
      .replace(/Step \d+:/g, ' ')
      .trim();

    const textToSpeak = `Topic is: ${topic.topic}. Category: ${topic.subject}. Learning tier: ${topic.difficulty}. Here is the explanation: ${cleanText}. Key takeaways are: ${topic.keyTakeaways?.join(', ')}.`;

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.rate = speechRate;
    
    utterance.onend = () => {
      setIsPlayingSpeech(false);
    };

    utterance.onerror = () => {
      setIsPlayingSpeech(false);
    };

    speechUtteranceRef.current = utterance;
    setIsPlayingSpeech(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleSpeechRateChange = (rate: number) => {
    setSpeechRate(rate);
    if (isPlayingSpeech && typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      if (speechUtteranceRef.current) {
        speechUtteranceRef.current.rate = rate;
        window.speechSynthesis.speak(speechUtteranceRef.current);
      }
    }
  };

  // Aegis Chat Handler
  const handleSendTutorMessage = async (text: string) => {
    if (!text.trim() || tutorLoading) return;

    const updatedHistory = [...chatHistory, { role: 'user' as const, text }];
    setChatHistory(updatedHistory);
    setChatMessage('');
    setTutorLoading(true);

    try {
      const response = await api.sendTutorMessage(
        updatedHistory,
        text,
        topic.topic,
        'English'
      );
      
      setChatHistory([
        ...updatedHistory,
        { role: 'tutor' as const, text: response.text }
      ]);
      setEncouragement(response.encouragement);
      setTutorHints(response.hints || []);
    } catch (err: any) {
      setChatHistory([
        ...updatedHistory,
        { role: 'tutor' as const, text: 'I am experiencing a slight network blur, but I am still here to help! Let\'s retry in a second.' }
      ]);
    } finally {
      setTutorLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen items-center justify-center bg-[#040408] text-white">
        <div className="w-10 h-10 rounded-full border-4 border-purple-500/10 border-t-purple-500 animate-spin mb-4" />
        <span className="text-sm font-semibold tracking-wide text-zinc-400">Retrieving academic explanation...</span>
      </div>
    );
  }

  // Simple Native Markdown Renderer for Core Content
  const renderFormattedMarkdown = (text: string) => {
    return text.split('\n').map((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('# ')) {
        return <h1 key={idx} className="text-3xl font-extrabold text-white mt-8 mb-4 border-b border-white/5 pb-2 text-gradient-purple">{trimmed.substring(2)}</h1>;
      }
      if (trimmed.startsWith('## ')) {
        return <h2 key={idx} className="text-2xl font-bold text-white mt-6 mb-3">{trimmed.substring(3)}</h2>;
      }
      if (trimmed.startsWith('### ')) {
        return <h3 key={idx} className="text-xl font-bold text-zinc-200 mt-4 mb-2">{trimmed.substring(4)}</h3>;
      }
      if (trimmed.startsWith('> ')) {
        return (
          <blockquote key={idx} className="p-4 my-4 rounded-xl border-l-4 border-purple-500 bg-purple-950/20 text-xs font-semibold text-purple-300 leading-relaxed italic">
            {trimmed.substring(2)}
          </blockquote>
        );
      }
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        return (
          <ul key={idx} className="list-disc pl-6 my-2 text-zinc-300 text-sm leading-relaxed">
            <li>{trimmed.substring(2)}</li>
          </ul>
        );
      }
      if (trimmed.match(/^\d+\.\s/)) {
        return (
          <ol key={idx} className="list-decimal pl-6 my-2 text-zinc-300 text-sm leading-relaxed">
            <li>{trimmed.replace(/^\d+\.\s/, '')}</li>
          </ol>
        );
      }
      if (trimmed === '') return <div key={idx} className="h-2" />;
      
      // Inline highlights for bold/italic text
      return (
        <p key={idx} className="text-zinc-300 text-sm leading-relaxed my-3 font-medium">
          {trimmed.split('**').map((part, pIdx) => {
            if (pIdx % 2 === 1) return <strong key={pIdx} className="text-white font-extrabold">{part}</strong>;
            return part;
          })}
        </p>
      );
    });
  };

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden font-sans pb-24">
      {/* Decorative Glow */}
      <div className="absolute top-[10%] left-[20%] w-[35%] h-[35%] rounded-full bg-purple-950/10 blur-[100px] pointer-events-none" />

      {/* Header Banner */}
      <header className="w-full bg-[#0a0a14]/60 border-b border-white/5 backdrop-blur-md sticky top-0 z-30 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link 
              href="/dashboard" 
              className="px-3.5 py-2 rounded-xl border border-white/10 text-xs font-bold text-zinc-400 hover:text-white hover:bg-white/[0.02] transition-all flex items-center gap-1.5"
            >
              &larr; Dashboard
            </Link>
            <span className="h-5 w-px bg-white/10 hidden sm:inline" />
            <span className="px-3 py-1 rounded-full border border-purple-500/25 bg-purple-950/20 text-purple-300 text-[10px] font-extrabold hidden sm:inline">
              🎓 {topic.subject}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleBookmarkToggle}
              className={`p-2.5 rounded-xl border transition-all ${isBookmarked ? 'border-yellow-500/40 bg-yellow-950/20 text-yellow-400' : 'border-white/10 text-zinc-400 hover:text-white'}`}
            >
              {isBookmarked ? '★ Bookmarked' : '☆ Bookmark'}
            </button>
            <Link
              href={`/quiz?topic=${encodeURIComponent(topic.topic)}&subject=${encodeURIComponent(topic.subject)}&difficulty=${encodeURIComponent(topic.difficulty)}`}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-all shadow-sm"
            >
              📝 Take Quiz (+50 XP)
            </Link>
          </div>
        </div>
      </header>

      {/* Main Topic Page Layout */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-6 py-10 z-10 grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left Side: Topic outline card */}
        <aside className="lg:col-span-1 flex flex-col gap-6">
          <div className="glass-panel p-6 rounded-3xl">
            <h1 className="text-xl font-black text-white mb-2 leading-tight">{topic.topic}</h1>
            <span className="px-2.5 py-1 rounded-lg bg-zinc-800 border border-zinc-700/35 text-[9px] font-bold text-zinc-400 mb-6 inline-block">
              🎯 {topic.difficulty}
            </span>

            {/* Audio Synthesis Controls */}
            <div className="border-t border-white/5 pt-4 mb-6">
              <h4 className="text-xs font-bold text-zinc-400 mb-3 flex items-center gap-1.5">
                <span>🔊 Text-to-Speech</span>
                {isPlayingSpeech && (
                  <span className="flex h-1.5 w-1.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-purple-500"></span>
                  </span>
                )}
              </h4>
              
              <button
                onClick={handleToggleSpeech}
                className={`w-full py-2.5 rounded-xl border font-bold text-xs transition-all ${isPlayingSpeech ? 'border-red-500/25 bg-red-950/20 text-red-400 hover:bg-red-950/30' : 'border-purple-500/25 bg-purple-950/20 text-purple-400 hover:bg-purple-600 hover:text-white'}`}
              >
                {isPlayingSpeech ? '🛑 Stop Reading' : '▶️ Listen to Lesson'}
              </button>

              <div className="flex items-center justify-between mt-3 text-[10px] font-bold text-zinc-500">
                <span>Speed Rate:</span>
                <div className="flex gap-2">
                  {[0.75, 1, 1.25, 1.5].map((rate) => (
                    <button
                      key={rate}
                      onClick={() => handleSpeechRateChange(rate)}
                      className={`hover:text-white ${speechRate === rate ? 'text-purple-400 font-extrabold' : ''}`}
                    >
                      {rate}x
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <hr className="border-white/5 my-4" />

            {/* Tabs Selector list */}
            <div className="flex flex-col gap-1.5">
              <button
                onClick={() => setActiveTab('content')}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'content' ? 'bg-purple-600 text-white shadow-md' : 'text-zinc-400 hover:text-white hover:bg-white/[0.02]'}`}
              >
                📖 Lesson Text
              </button>
              <button
                onClick={() => setActiveTab('analogy')}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'analogy' ? 'bg-purple-600 text-white shadow-md' : 'text-zinc-400 hover:text-white hover:bg-white/[0.02]'}`}
              >
                🍕 Custom Metaphor
              </button>
              <button
                onClick={() => setActiveTab('timeline')}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'timeline' ? 'bg-purple-600 text-white shadow-md' : 'text-zinc-400 hover:text-white hover:bg-white/[0.02]'}`}
              >
                ⏳ Chronological Steps
              </button>
              {topic.codeBreakdown && (
                <button
                  onClick={() => setActiveTab('code')}
                  className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'code' ? 'bg-purple-600 text-white shadow-md' : 'text-zinc-400 hover:text-white hover:bg-white/[0.02]'}`}
                >
                  💻 Interactive Code
                </button>
              )}
              <button
                onClick={() => setActiveTab('diagram')}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === 'diagram' ? 'bg-purple-600 text-white shadow-md' : 'text-zinc-400 hover:text-white hover:bg-white/[0.02]'}`}
              >
                🎨 Concept Diagram
              </button>
            </div>

          </div>
        </aside>

        {/* Right Side: Tab content display */}
        <section className="lg:col-span-3">
          
          {/* TAB 1: MAIN TEXT EXPLANATION */}
          {activeTab === 'content' && (
            <div className="glass-panel p-8 rounded-3xl relative">
              {renderFormattedMarkdown(topic.content)}
              
              {/* Key Takeaways list */}
              {topic.keyTakeaways && topic.keyTakeaways.length > 0 && (
                <div className="mt-10 border-t border-white/5 pt-8">
                  <h3 className="text-xl font-bold text-white mb-4">🔑 Key Takeaways</h3>
                  <div className="flex flex-col gap-3">
                    {topic.keyTakeaways.map((takeaway: string, idx: number) => (
                      <div key={idx} className="p-3.5 rounded-xl border border-white/5 bg-white/[0.01] flex items-start gap-3">
                        <span className="w-5 h-5 rounded-md bg-purple-950/40 border border-purple-500/20 text-purple-400 text-xs font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <p className="text-zinc-300 text-xs font-semibold leading-relaxed">{takeaway}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ANALOGY METAPHOR */}
          {activeTab === 'analogy' && (
            <div className="glass-panel p-8 rounded-3xl relative min-h-[300px] flex flex-col justify-center">
              <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-xl pointer-events-none" />
              <div className="w-14 h-14 rounded-2xl bg-purple-950/40 border border-purple-500/20 flex items-center justify-center text-purple-400 text-2xl font-bold mb-6">
                🍕
              </div>
              <h3 className="text-2xl font-black text-white mb-4">Let's simplify with an analogy...</h3>
              <p className="text-zinc-300 text-sm leading-relaxed font-semibold italic bg-purple-950/10 border-l-4 border-purple-500 p-5 rounded-r-xl">
                "{topic.analogy}"
              </p>
              {topic.realLifeExample && (
                <div className="mt-8 border-t border-white/5 pt-6">
                  <h4 className="text-xs font-bold text-zinc-400 mb-2">🏭 Real-world industry application:</h4>
                  <p className="text-zinc-300 text-xs leading-relaxed font-medium">{topic.realLifeExample}</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: STEP BY STEP TIMELINE */}
          {activeTab === 'timeline' && (
            <div className="glass-panel p-8 rounded-3xl">
              <h3 className="text-xl font-bold text-white mb-6">⏳ Step-by-Step Mechanism</h3>
              
              <div className="flex flex-col gap-6 relative pl-4 border-l border-zinc-800">
                {topic.stepByStep?.map((step: any, idx: number) => (
                  <div key={idx} className="relative group">
                    {/* Circle Node */}
                    <div className="absolute left-[-26px] top-1.5 w-[12px] h-[12px] rounded-full border-2 border-purple-500 bg-black group-hover:bg-purple-500 transition-colors" />
                    
                    <div>
                      <h4 className="text-sm font-bold text-white flex items-center gap-2">
                        <span className="text-[10px] text-purple-400 font-extrabold uppercase">Step {step.step || idx + 1}</span>
                        <span>{step.title}</span>
                      </h4>
                      <p className="text-zinc-400 text-xs mt-1.5 leading-relaxed font-semibold">
                        {step.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: INTERACTIVE CODE EXPLAINER */}
          {activeTab === 'code' && topic.codeBreakdown && (
            <div className="glass-panel p-8 rounded-3xl">
              <h3 className="text-xl font-bold text-white mb-2">💻 Interactive Code Explainer</h3>
              <p className="text-zinc-400 text-xs mb-6">
                Hover over or click on any line of code to see Aegis' deep conceptual breakdown of what that block does!
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                
                {/* Code Panel */}
                <div className="lg:col-span-7 bg-[#05050c] border border-white/5 rounded-2xl p-4 overflow-x-auto font-mono text-xs leading-relaxed text-zinc-300">
                  {topic.codeBreakdown.code.split('\n').map((lineText: string, lineIdx: number) => {
                    const humanLineNum = lineIdx + 1;
                    const hasExpl = topic.codeBreakdown.explanations?.some((e: any) => e.line === humanLineNum);
                    const isSelected = selectedCodeLine === humanLineNum;

                    return (
                      <div
                        key={lineIdx}
                        onClick={() => hasExpl && setSelectedCodeLine(isSelected ? null : humanLineNum)}
                        className={`flex py-1 px-2 rounded cursor-pointer transition-colors ${
                          isSelected ? 'bg-purple-950/40 border-l-2 border-purple-500 text-white' : 
                          hasExpl ? 'hover:bg-white/[0.02]' : 'opacity-70 pointer-events-none'
                        }`}
                      >
                        <span className="w-6 text-zinc-600 text-right select-none pr-3 font-bold">{humanLineNum}</span>
                        <pre className="flex-1 whitespace-pre">{lineText || ' '}</pre>
                        {hasExpl && (
                          <span className="text-[9px] text-purple-500 font-bold select-none px-1 rounded bg-purple-950/20 border border-purple-500/10">
                            💡
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation Panel */}
                <div className="lg:col-span-5 border border-white/5 bg-[#080812]/40 rounded-2xl p-5 flex flex-col justify-center min-h-[220px]">
                  {selectedCodeLine ? (
                    <div>
                      <span className="text-[10px] font-bold text-purple-400 uppercase tracking-widest block mb-2">
                        Line {selectedCodeLine} Analysis
                      </span>
                      <p className="text-zinc-200 text-xs font-semibold leading-relaxed">
                        {topic.codeBreakdown.explanations?.find((e: any) => e.line === selectedCodeLine)?.text || 'Logic execution block.'}
                      </p>
                    </div>
                  ) : (
                    <div className="text-center py-6 text-xs text-zinc-500 leading-relaxed font-semibold">
                      👈 Click on any line of code highlighted with the 💡 icon to inspect its core logical mechanism step-by-step.
                    </div>
                  )}
                </div>

              </div>
            </div>
          )}

          {/* TAB 5: CONCEPT DIAGRAM */}
          {activeTab === 'diagram' && (
            <div className="glass-panel p-8 rounded-3xl text-center">
              <h3 className="text-xl font-bold text-white mb-2">🎨 Concept Flowchart Map</h3>
              <p className="text-zinc-400 text-xs mb-6">
                Below is the raw vector flowchart showing variables and structural operations.
              </p>

              {/* Renders Mermaid graph beautifully */}
              <div className="bg-[#05050c] p-6 rounded-2xl border border-white/5 overflow-x-auto text-left font-mono text-xs">
                <div className="text-purple-400 font-extrabold mb-3"># Flowchart Architecture Syntax</div>
                <pre className="text-zinc-300 leading-relaxed whitespace-pre-wrap">{topic.diagramMermaid}</pre>
              </div>

              <div className="mt-6 p-4 rounded-xl border border-purple-500/20 bg-purple-950/20 text-purple-300 text-xs font-bold leading-relaxed text-left">
                🗺️ **Visual Flow Outline:**
                <ul className="list-disc pl-5 mt-2 flex flex-col gap-1 text-[11px]">
                  <li>Input Variables enter the parsing templates</li>
                  <li>Processing functions handle logic criteria constraints</li>
                  <li>Final simplified outcomes slide into local state stores</li>
                </ul>
              </div>
            </div>
          )}

        </section>

      </main>

      {/* Floating Aegis AI Tutor Chat Popover Widget */}
      <div className="fixed bottom-6 right-6 z-50">
        
        {/* Toggle Button */}
        <button
          onClick={() => setChatOpen(!chatOpen)}
          className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-2xl transition-all hover:scale-105 active:scale-95 ${chatOpen ? 'bg-red-500 shadow-red-500/25' : 'bg-gradient-to-tr from-purple-500 to-indigo-600 shadow-purple-500/20 animate-float'}`}
        >
          {chatOpen ? (
            <span className="text-xl">❌</span>
          ) : (
            <span className="text-2xl">🤖</span>
          )}
        </button>

        {/* Chat Window Box */}
        {chatOpen && (
          <div className="absolute bottom-16 right-0 w-[350px] sm:w-[380px] h-[480px] rounded-3xl glass-panel shadow-2xl flex flex-col justify-between overflow-hidden border border-purple-500/20">
            
            {/* Chat Title bar */}
            <div className="p-4 bg-[#0a0a16] border-b border-white/5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center font-bold text-sm text-white shadow-md">
                A
              </div>
              <div>
                <h4 className="text-xs font-extrabold text-white">Aegis AI Study Tutor</h4>
                <span className="text-[9px] font-extrabold text-emerald-400 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> Active Pedagogical Assistant
                </span>
              </div>
            </div>

            {/* Motivation banner */}
            <div className="px-4 py-2 bg-purple-950/20 border-b border-white/5 text-[10px] font-bold text-purple-300 italic">
              ✨ Aegis says: "{encouragement}"
            </div>

            {/* Message History area */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
              
              {/* Init Message */}
              <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 max-w-[85%] self-start text-zinc-300 text-[11px] leading-relaxed">
                Hi! I am **Aegis**. Ask me any clarifying question, or click one of the suggested prompts below to explore!
              </div>

              {chatHistory.map((msg, index) => (
                <div
                  key={index}
                  className={`p-3 rounded-2xl text-[11px] leading-relaxed max-w-[85%] ${msg.role === 'user' ? 'self-end bg-purple-600 border border-purple-500 text-white' : 'self-start bg-white/[0.02] border border-white/5 text-zinc-300'}`}
                >
                  {msg.text}
                </div>
              ))}

              {tutorLoading && (
                <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 max-w-[85%] self-start flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-purple-500 animate-bounce" />
                  <span className="h-1.5 w-1.5 rounded-full bg-purple-500 animate-bounce [animation-delay:0.2s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-purple-500 animate-bounce [animation-delay:0.4s]" />
                </div>
              )}

              <div ref={chatBottomRef} />
            </div>

            {/* Suggested Prompts Hints */}
            {tutorHints.length > 0 && (
              <div className="px-4 py-2 flex flex-col gap-1.5 border-t border-white/5 bg-[#05050c]/60">
                {tutorHints.map((hint, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendTutorMessage(hint)}
                    disabled={tutorLoading}
                    className="text-left px-2.5 py-1.5 rounded-lg border border-purple-500/10 hover:border-purple-500/30 bg-purple-950/20 text-purple-300 text-[9px] font-bold transition-all truncate"
                  >
                    💡 {hint}
                  </button>
                ))}
              </div>
            )}

            {/* Input message form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendTutorMessage(chatMessage);
              }}
              className="p-3 border-t border-white/5 bg-[#05050c] flex gap-2"
            >
              <input
                type="text"
                placeholder="Ask Aegis to clarify..."
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                disabled={tutorLoading}
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-white/5 bg-black/40 text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500/30"
              />
              <button
                type="submit"
                disabled={tutorLoading || !chatMessage.trim()}
                className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-all disabled:opacity-50"
              >
                Send
              </button>
            </form>

          </div>
        )}

      </div>
    </div>
  );
}
