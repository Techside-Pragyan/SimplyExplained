'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '../../lib/api';

export default function PdfPage() {
  const router = useRouter();
  
  // File upload states
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);

  // Analysis result states
  const [results, setResults] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'keypoints' | 'flashcards' | 'quiz'>('summary');
  
  // Flashcard states
  const [fCardIdx, setFCardIdx] = useState(0);
  const [fFlipped, setFFlipped] = useState(false);
  const [savingDeck, setSavingDeck] = useState(false);
  const [deckSaved, setDeckSaved] = useState(false);

  // Quiz states
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState('');
  const [quizChecked, setQuizChecked] = useState(false);
  const [quizCorrect, setQuizCorrect] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [savingQuiz, setSavingQuiz] = useState(false);

  const loaderQuotes = [
    'Parsing PDF data streams...',
    'Extracting document text context...',
    'Synthesizing study pack summaries...',
    'Drafting recall flashcard decks...',
    'Formulating comprehension questions...',
  ];

  // AI loading rotator
  React.useEffect(() => {
    let interval: any;
    if (loading) {
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev + 1) % loaderQuotes.length);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;

    setLoading(true);
    setLoadingStep(0);
    setResults(null);

    const reader = new FileReader();
    reader.readAsDataURL(file);
    
    reader.onload = async () => {
      try {
        const base64String = (reader.result as string).split(',')[1];
        
        // Post base64 encoded PDF textbook to analyzer
        const analysis = await api.analyzeDocument(base64String, undefined);
        setResults(analysis);
        
        // Reset sub component states
        setFCardIdx(0);
        setFFlipped(false);
        setDeckSaved(false);
        
        setQuizIdx(0);
        setQuizAnswer('');
        setQuizChecked(false);
        setQuizScore(0);
        setQuizFinished(false);

      } catch (err: any) {
        alert(err.message || 'Failed to analyze document. Ensure the PDF contains readable text.');
      } finally {
        setLoading(false);
      }
    };

    reader.onerror = () => {
      alert('Error reading file.');
      setLoading(false);
    };
  };

  // Flashcards deck saver
  const handleSaveDeck = async () => {
    if (!results || deckSaved || savingDeck) return;
    setSavingDeck(true);

    try {
      await api.request('/flashcards/generate', {
        method: 'POST',
        body: JSON.stringify({
          topic: file?.name.replace('.pdf', '') || 'Textbook Summary',
          // Force inject the generated cards
          cards: results.flashcards.map((c: any) => ({
            question: c.question,
            answer: c.answer,
            category: 'Textbook Recall'
          }))
        })
      });
      setDeckSaved(true);
    } catch (err) {
      alert('Failed to save study deck.');
    } finally {
      setSavingDeck(false);
    }
  };

  // Document Quiz Logic
  const handleCheckQuizAnswer = () => {
    if (!quizAnswer.trim() || quizChecked) return;
    const currentQ = results.quizQuestions[quizIdx];
    const userAns = quizAnswer.trim().toLowerCase();
    const correctAns = currentQ.answer.trim().toLowerCase();

    const correct = userAns === correctAns || correctAns.includes(userAns) || userAns.includes(correctAns);
    setQuizCorrect(correct);
    setQuizChecked(true);

    if (correct) {
      setQuizScore((prev) => prev + 1);
    }
  };

  const handleNextQuizQuestion = () => {
    setQuizChecked(false);
    setQuizAnswer('');

    if (quizIdx + 1 < results.quizQuestions.length) {
      setQuizIdx((prev) => prev + 1);
    } else {
      setQuizFinished(true);
      handleSaveQuizXP();
    }
  };

  const handleSaveQuizXP = async () => {
    setSavingQuiz(true);
    try {
      const finalScore = quizScore + (quizCorrect ? 1 : 0);
      await api.submitQuiz(
        file?.name.replace('.pdf', '') || 'Textbook Study',
        'Textbook Upload',
        'Student Mode',
        finalScore,
        results.quizQuestions,
        'Great work testing yourself on uploaded document materials!'
      );
    } catch (err) {
      console.warn('Failed to submit upload quiz XP:', err);
    } finally {
      setSavingQuiz(false);
    }
  };

  const renderSummaryMarkdown = (text: string) => {
    return text.split('\n').map((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('# ')) {
        return <h1 key={idx} className="text-2xl font-extrabold text-white mt-6 mb-3 text-gradient-purple">{trimmed.substring(2)}</h1>;
      }
      if (trimmed.startsWith('## ')) {
        return <h2 key={idx} className="text-xl font-bold text-white mt-5 mb-2">{trimmed.substring(3)}</h2>;
      }
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        return (
          <ul key={idx} className="list-disc pl-5 my-1 text-zinc-300 text-xs leading-relaxed">
            <li>{trimmed.substring(2)}</li>
          </ul>
        );
      }
      if (trimmed === '') return <div key={idx} className="h-1.5" />;
      return <p key={idx} className="text-zinc-300 text-xs leading-relaxed my-2 font-medium">{trimmed}</p>;
    });
  };

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden font-sans pb-16 justify-center py-10 px-6">
      
      {/* Glow backdrop */}
      <div className="absolute top-[20%] left-[50%] translate-x-[-50%] translate-y-[-50%] w-[350px] h-[350px] rounded-full bg-emerald-600/5 blur-[100px] pointer-events-none" />

      {/* Header bar */}
      <header className="w-full max-w-2xl mx-auto flex items-center justify-between mb-6 z-10">
        <Link 
          href="/dashboard" 
          className="px-3.5 py-2 rounded-xl border border-white/10 text-xs font-bold text-zinc-400 hover:text-white transition-all"
        >
          &larr; Dashboard
        </Link>
        <span className="px-3 py-1 rounded-full border border-emerald-500/25 bg-emerald-950/20 text-emerald-300 text-[10px] font-extrabold uppercase">
          📄 Textbook Summarizer
        </span>
      </header>

      {/* Main Container box */}
      <main className="w-full max-w-2xl mx-auto glass-panel p-8 md:p-10 rounded-3xl z-10 relative min-h-[420px] flex flex-col justify-center">
        
        {loading ? (
          /* SYSTEM ANALYZER LOADER */
          <div className="flex flex-col items-center justify-center py-20 text-center w-full">
            <div className="w-14 h-14 rounded-full border-4 border-emerald-500/10 border-t-emerald-500 animate-spin mb-6" />
            <h3 className="text-xl font-bold text-white mb-2">Analyzing Textbook Document</h3>
            <p className="text-zinc-400 text-sm max-w-sm mb-6 leading-relaxed">
              SimplyExplained is reading the PDF streams and compiling recall study packets using Gemini AI.
            </p>
            <div className="px-4 py-2.5 rounded-xl border border-emerald-500/15 bg-emerald-950/20 text-emerald-300 text-xs font-bold flex items-center gap-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              {loaderQuotes[loadingStep]}
            </div>
          </div>
        ) : !results ? (
          /* FILE DROP ZONE UPLOAD FORM SCREEN */
          <div className="text-center w-full">
            <span className="text-4xl mb-4 inline-block animate-float">📄</span>
            <h2 className="text-xl font-bold text-white mb-2">Upload Textbook or Notes</h2>
            <p className="text-zinc-400 text-xs max-w-xs mx-auto mb-8 leading-relaxed">
              Upload any school lecture notes, PDF worksheets, or textbook chapters to extract instant summaries, flashcards, and quizzes.
            </p>

            {/* Drop Zone Box */}
            <div className="border-2 border-dashed border-zinc-700 hover:border-emerald-500/50 bg-black/30 rounded-2xl p-8 mb-8 transition-colors relative group">
              <input
                type="file"
                accept=".pdf"
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              
              <div className="flex flex-col items-center justify-center">
                <span className="text-2xl mb-2 text-zinc-500 group-hover:text-emerald-400 transition-colors">📂</span>
                <span className="text-xs font-bold text-zinc-300 group-hover:text-white transition-colors">
                  {file ? file.name : 'Click to select or drag and drop PDF file'}
                </span>
                <span className="text-[10px] text-zinc-500 mt-1">Accepts PDF files up to 15MB</span>
              </div>
            </div>

            <button
              onClick={handleAnalyze}
              disabled={!file}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold text-sm hover:shadow-lg hover:shadow-emerald-500/20 active:scale-[0.99] transition-all disabled:opacity-50"
            >
              Parse Textbook & Generate Pack &rarr;
            </button>
          </div>
        ) : (
          /* RESULTS WORKSPACE DISPLAY SCREEN */
          <div className="w-full">
            
            {/* Outline document headers */}
            <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-6">
              <div>
                <span className="px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700/35 text-[8px] font-bold text-zinc-400 uppercase tracking-widest block mb-1.5 max-w-[max-content]">
                  Parsed Study Pack
                </span>
                <h3 className="text-base font-bold text-white leading-tight truncate max-w-[320px]">
                  {file?.name || 'Textbook Packet'}
                </h3>
              </div>

              <button
                onClick={() => setResults(null)}
                className="px-3 py-1.5 rounded-lg border border-white/10 hover:border-red-500/25 text-zinc-400 hover:text-white transition-all text-[9px] font-bold"
              >
                &larr; Reset
              </button>
            </div>

            {/* Tab switchers */}
            <div className="grid grid-cols-4 gap-2 mb-6">
              <button
                onClick={() => setActiveTab('summary')}
                className={`py-2 rounded-xl text-[10px] font-bold transition-all ${activeTab === 'summary' ? 'bg-emerald-600 text-white shadow-sm' : 'border border-white/5 text-zinc-400 hover:text-white hover:bg-white/[0.02]'}`}
              >
                📖 Summary
              </button>
              <button
                onClick={() => setActiveTab('keypoints')}
                className={`py-2 rounded-xl text-[10px] font-bold transition-all ${activeTab === 'keypoints' ? 'bg-emerald-600 text-white shadow-sm' : 'border border-white/5 text-zinc-400 hover:text-white hover:bg-white/[0.02]'}`}
              >
                💡 Key Facts
              </button>
              <button
                onClick={() => setActiveTab('flashcards')}
                className={`py-2 rounded-xl text-[10px] font-bold transition-all ${activeTab === 'flashcards' ? 'bg-emerald-600 text-white shadow-sm' : 'border border-white/5 text-zinc-400 hover:text-white hover:bg-white/[0.02]'}`}
              >
                🎴 Recall Decks
              </button>
              <button
                onClick={() => setActiveTab('quiz')}
                className={`py-2 rounded-xl text-[10px] font-bold transition-all ${activeTab === 'quiz' ? 'bg-emerald-600 text-white shadow-sm' : 'border border-white/5 text-zinc-400 hover:text-white hover:bg-white/[0.02]'}`}
              >
                📝 Quiz
              </button>
            </div>

            {/* TAB 1: PARSED DOCUMENT SUMMARY */}
            {activeTab === 'summary' && (
              <div className="bg-[#05050c]/40 border border-white/5 rounded-2xl p-5 max-h-[300px] overflow-y-auto">
                {renderSummaryMarkdown(results.summary)}
              </div>
            )}

            {/* TAB 2: KEY HIGHLIGHTS */}
            {activeTab === 'keypoints' && (
              <div className="flex flex-col gap-3">
                {results.keyPoints?.map((pt: string, idx: number) => (
                  <div key={idx} className="p-3.5 rounded-xl border border-white/5 bg-white/[0.01] flex items-start gap-3">
                    <span className="w-5 h-5 rounded bg-emerald-950/40 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <p className="text-zinc-300 text-xs font-semibold leading-relaxed">{pt}</p>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 3: STUDY Recall Decks flipping */}
            {activeTab === 'flashcards' && (
              <div className="flex flex-col items-center">
                {results.flashcards && results.flashcards.length > 0 ? (
                  <div className="w-full">
                    {/* flipping card layout */}
                    <div 
                      onClick={() => setFFlipped(!fFlipped)}
                      className="w-full h-[180px] perspective-1000 cursor-pointer mb-6"
                    >
                      <div className={`w-full h-full duration-500 transform-style-3d relative rounded-xl border transition-all ${fFlipped ? 'rotate-y-180 border-emerald-500/30' : 'border-white/10'}`}>
                        {/* Front */}
                        <div className="absolute inset-0 backface-hidden bg-black/40 p-4 flex flex-col justify-between items-center text-center rounded-xl">
                          <span className="px-2 py-0.5 rounded bg-zinc-800 text-[8px] font-extrabold text-zinc-500">Front (Question)</span>
                          <h4 className="text-xs font-bold text-white leading-relaxed my-auto">{results.flashcards[fCardIdx].question}</h4>
                          <span className="text-[8px] font-bold text-zinc-600 uppercase">💡 Click to flip</span>
                        </div>
                        {/* Back */}
                        <div className="absolute inset-0 backface-hidden rotate-y-180 bg-[#04040e] p-4 flex flex-col justify-between items-center text-center rounded-xl">
                          <span className="px-2.5 py-0.5 rounded bg-emerald-950/40 border border-emerald-500/20 text-[8px] font-bold text-emerald-300">Back (Answer)</span>
                          <p className="text-zinc-200 text-xs leading-relaxed my-auto font-medium">{results.flashcards[fCardIdx].answer}</p>
                          <span className="text-[8px] font-bold text-zinc-600 uppercase">Flip back</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-zinc-500">Card {fCardIdx + 1} of {results.flashcards.length}</span>
                      
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setFFlipped(false);
                            setFCardIdx((prev) => (prev > 0 ? prev - 1 : results.flashcards.length - 1));
                          }}
                          className="px-3 py-1.5 rounded-lg border border-white/15 hover:border-emerald-500/25 text-zinc-400 hover:text-white transition-all text-[10px] font-bold"
                        >
                          &larr; Prev
                        </button>
                        
                        <button
                          onClick={() => {
                            setFFlipped(false);
                            setFCardIdx((prev) => (prev + 1) % results.flashcards.length);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-white/15 hover:border-emerald-500/25 text-zinc-400 hover:text-white transition-all text-[10px] font-bold"
                        >
                          Next &rarr;
                        </button>
                      </div>
                    </div>

                    <button
                      onClick={handleSaveDeck}
                      disabled={deckSaved || savingDeck}
                      className={`w-full py-2.5 rounded-xl font-bold text-[10px] transition-all mt-6 ${deckSaved ? 'bg-zinc-800 border border-zinc-700 text-zinc-500' : 'bg-emerald-600 hover:bg-emerald-700 text-white'}`}
                    >
                      {savingDeck ? 'Saving...' : deckSaved ? '✓ Study Deck Saved to Box!' : '💾 Save Flashcard Deck to Workspace'}
                    </button>
                  </div>
                ) : (
                  <div className="text-center py-6 text-xs text-zinc-500 font-semibold">No flashcards compiled from this document.</div>
                )}
              </div>
            )}

            {/* TAB 4: COMPREHENSION QUIZ TAKING */}
            {activeTab === 'quiz' && (
              <div>
                {!quizFinished ? (
                  <div>
                    <div className="w-full flex items-center justify-between text-[10px] font-bold text-zinc-500 mb-4">
                      <span>Quiz Question {quizIdx + 1} of {results.quizQuestions.length}</span>
                      <span>Correct Answers: <strong className="text-emerald-400">{quizScore}</strong></span>
                    </div>

                    {/* Question Statement */}
                    <h4 className="text-sm font-bold text-white mb-5 leading-relaxed">
                      {results.quizQuestions[quizIdx].question}
                    </h4>

                    {/* MCQ Option Lists */}
                    <div className="flex flex-col gap-2.5 mb-6">
                      {results.quizQuestions[quizIdx].options?.map((opt: string, oIdx: number) => {
                        const isSelected = quizAnswer === opt;
                        const isCorrectOpt = opt === results.quizQuestions[quizIdx].answer;

                        let borderStyle = 'border-white/5 bg-black/40 hover:bg-white/[0.02]';
                        if (isSelected) {
                          borderStyle = 'border-emerald-500 bg-emerald-950/30 text-emerald-300';
                        }
                        if (quizChecked) {
                          if (isCorrectOpt) {
                            borderStyle = 'border-emerald-500 bg-emerald-950/30 text-emerald-300 font-bold pointer-events-none';
                          } else if (isSelected) {
                            borderStyle = 'border-red-500 bg-red-950/30 text-red-300 pointer-events-none';
                          } else {
                            borderStyle = 'border-white/5 bg-black/40 opacity-40 pointer-events-none';
                          }
                        }

                        return (
                          <button
                            key={oIdx}
                            onClick={() => !quizChecked && setQuizAnswer(opt)}
                            disabled={quizChecked}
                            className={`w-full text-left p-3.5 rounded-xl border text-xs font-semibold leading-relaxed transition-all flex items-center justify-between ${borderStyle}`}
                          >
                            <span>{opt}</span>
                            {quizChecked && isCorrectOpt && <span className="text-emerald-400 text-[10px] font-bold">&check; Correct</span>}
                            {quizChecked && isSelected && !isCorrectOpt && <span className="text-red-400 text-[10px] font-bold">&times; Wrong</span>}
                          </button>
                        );
                      })}
                    </div>

                    {/* Explanation */}
                    {quizChecked && (
                      <div className={`p-4 rounded-xl border text-[11px] leading-relaxed mb-6 font-semibold ${quizCorrect ? 'border-emerald-500/20 bg-emerald-950/15 text-emerald-300' : 'border-red-500/20 bg-red-950/15 text-red-300'}`}>
                        <h5 className="font-extrabold mb-1">{quizCorrect ? '🌟 Spot On!' : '💡 Explanation:'}</h5>
                        <p>{results.quizQuestions[quizIdx].explanation}</p>
                      </div>
                    )}

                    {/* Next Buttons */}
                    <div className="flex justify-end">
                      {!quizChecked ? (
                        <button
                          onClick={handleCheckQuizAnswer}
                          disabled={!quizAnswer}
                          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all disabled:opacity-50"
                        >
                          Check Answer
                        </button>
                      ) : (
                        <button
                          onClick={handleNextQuizQuestion}
                          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-xs transition-all shadow-md"
                        >
                          {quizIdx + 1 === results.quizQuestions.length ? 'Submit Final Score' : 'Next Question &rarr;'}
                        </button>
                      )}
                    </div>

                  </div>
                ) : (
                  /* QUIZ FINISHED RESULTS BOARD */
                  <div className="text-center py-6">
                    <span className="text-4xl mb-3 inline-block">📝</span>
                    <h4 className="text-lg font-bold text-white mb-1">Comprehension Verified!</h4>
                    <p className="text-xs text-zinc-500 mb-6">Review your score details below.</p>

                    <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto mb-8 text-left">
                      <div className="p-4 rounded-xl border border-white/5 bg-white/[0.01]">
                        <span className="text-2xl font-black text-white">{quizScore}/{results.quizQuestions.length}</span>
                        <span className="block text-[8px] font-bold text-zinc-500 mt-1 uppercase">Answers Correct</span>
                      </div>
                      <div className="p-4 rounded-xl border border-white/5 bg-white/[0.01]">
                        <span className="text-2xl font-black text-emerald-400">+{quizScore * 10} XP</span>
                        <span className="block text-[8px] font-bold text-zinc-500 mt-1 uppercase">Added to Profile</span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setQuizIdx(0);
                        setQuizAnswer('');
                        setQuizChecked(false);
                        setQuizScore(0);
                        setQuizFinished(false);
                      }}
                      className="px-5 py-2.5 rounded-xl border border-white/10 hover:border-emerald-500/25 text-zinc-400 hover:text-white text-xs font-bold transition-all"
                    >
                      Retake Quiz
                    </button>
                  </div>
                )}
              </div>
            )}

          </div>
        )}

      </main>
    </div>
  );
}
