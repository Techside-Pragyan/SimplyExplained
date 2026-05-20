'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '../../lib/api';

export default function QuizPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Params
  const topic = searchParams.get('topic') || 'Neural Networks';
  const subject = searchParams.get('subject') || 'Computer Science';
  const difficulty = searchParams.get('difficulty') || 'Student Mode';

  // Quiz States
  const [quiz, setQuiz] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [isChecked, setIsChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  // Score states
  const [score, setScore] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  // Visual Effect Emitters
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const data = await api.generateQuiz(topic, subject, difficulty);
        setQuiz(data);
      } catch (err: any) {
        console.error('Quiz fetch error:', err);
        alert('Failed to synthesize quiz. Directing back to workspace.');
        router.push('/dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchQuiz();
  }, [topic, subject, difficulty, router]);

  const handleSelectOption = (opt: string) => {
    if (isChecked) return;
    setSelectedAnswer(opt);
  };

  const handleCheckAnswer = () => {
    if (!selectedAnswer.trim() || isChecked) return;

    const questionObj = quiz.questions[currentIdx];
    const correctAns = questionObj.answer.trim().toLowerCase();
    const userAns = selectedAnswer.trim().toLowerCase();

    // Flexible checking: match exact option string or a key word
    const correct = userAns === correctAns || correctAns.includes(userAns) || userAns.includes(correctAns);
    
    setIsCorrect(correct);
    setIsChecked(true);

    if (correct) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    setIsChecked(false);
    setSelectedAnswer('');
    
    if (currentIdx + 1 < quiz.questions.length) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      handleCompleteQuiz();
    }
  };

  const handleCompleteQuiz = async () => {
    setSubmitting(true);
    setCompleted(true);

    try {
      const finalScore = score + (isCorrect ? 1 : 0); // Include the last checked question in score
      
      // Submit results to backend for persistent scoring, level-ups, and achievements
      const result = await api.submitQuiz(
        quiz.topic,
        quiz.subject,
        quiz.difficulty,
        finalScore,
        quiz.questions,
        quiz.feedback
      );

      setSubmissionResult(result);

      // Trigger visual confetti celebration if they score highly!
      if (finalScore >= 3) {
        setShowConfetti(true);
      }
    } catch (err) {
      console.error('Submission score failed:', err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen items-center justify-center bg-[#040408] text-white">
        <div className="w-10 h-10 rounded-full border-4 border-purple-500/10 border-t-purple-500 animate-spin mb-4" />
        <span className="text-sm font-semibold tracking-wide text-zinc-400">Assembling interactive active-recall quiz...</span>
      </div>
    );
  }

  const questions = quiz?.questions || [];
  const currentQuestion = questions[currentIdx];
  const progressPercent = Math.floor((currentIdx / questions.length) * 100);

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden font-sans pb-16 justify-center py-10 px-6">
      
      {/* Background Decorative glow */}
      <div className="absolute top-[20%] left-[50%] translate-x-[-50%] translate-y-[-50%] w-[350px] h-[350px] rounded-full bg-purple-600/5 blur-[100px] pointer-events-none" />

      {/* Confetti Visualizer Emitter */}
      {showConfetti && (
        <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden flex justify-center">
          {Array.from({ length: 45 }).map((_, cIdx) => {
            const left = Math.random() * 100;
            const delay = Math.random() * 3;
            const size = Math.random() * 10 + 6;
            const colors = ['#a78bfa', '#34d399', '#facc15', '#60a5fa', '#f87171'];
            const color = colors[Math.floor(Math.random() * colors.length)];

            return (
              <div 
                key={cIdx} 
                className="absolute top-[-10px] rounded-full"
                style={{
                  left: `${left}%`,
                  width: `${size}px`,
                  height: `${size}px`,
                  backgroundColor: color,
                  opacity: 0.8,
                  animation: `fall 4s linear infinite`,
                  animationDelay: `${delay}s`
                }}
              />
            );
          })}
          <style jsx global>{`
            @keyframes fall {
              0% { transform: translateY(0) rotate(0deg); opacity: 1; }
              100% { transform: translateY(110vh) rotate(720deg); opacity: 0; }
            }
          `}</style>
        </div>
      )}

      {/* Header bar */}
      <header className="w-full max-w-2xl mx-auto flex items-center justify-between mb-6 z-10">
        <Link 
          href="/dashboard" 
          className="px-3.5 py-2 rounded-xl border border-white/10 text-xs font-bold text-zinc-400 hover:text-white transition-all"
        >
          &larr; Abort Quiz
        </Link>
        <span className="px-3 py-1 rounded-full border border-purple-500/25 bg-purple-950/20 text-purple-300 text-[10px] font-extrabold uppercase">
          📝 Comprehension Test
        </span>
      </header>

      {/* Main card panel */}
      <main className="w-full max-w-2xl mx-auto glass-panel p-8 md:p-10 rounded-3xl z-10 relative">
        
        {!completed ? (
          <div>
            {/* Header progress info */}
            <div className="flex items-center justify-between text-xs font-extrabold text-zinc-400 mb-2">
              <span>Question {currentIdx + 1} of {questions.length}</span>
              <span>{Math.floor(((currentIdx + 1) / questions.length) * 100)}% Complete</span>
            </div>
            
            {/* Progression Bar */}
            <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden mb-8 border border-zinc-700/20">
              <div 
                className="h-full bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Question Text */}
            <h2 className="text-lg font-bold text-white mb-6 leading-relaxed">
              {currentQuestion.question}
            </h2>

            {/* Option Layout structures */}
            <div className="flex flex-col gap-3 mb-8">
              
              {/* Option Rendering logic based on question type */}
              {currentQuestion.type === 'mcq' || currentQuestion.type === 'true_false' ? (
                currentQuestion.options?.map((opt: string, oIdx: number) => {
                  const isSelected = selectedAnswer === opt;
                  const isCorrectOpt = opt === currentQuestion.answer;

                  let borderStyle = 'border-white/5 bg-black/40 hover:bg-white/[0.02]';
                  if (isSelected) {
                    borderStyle = 'border-purple-500 bg-purple-950/30 text-purple-300';
                  }
                  if (isChecked) {
                    if (isCorrectOpt) {
                      borderStyle = 'border-emerald-500 bg-emerald-950/30 text-emerald-300 font-extrabold pointer-events-none';
                    } else if (isSelected) {
                      borderStyle = 'border-red-500 bg-red-950/30 text-red-300 pointer-events-none';
                    } else {
                      borderStyle = 'border-white/5 bg-black/40 opacity-50 pointer-events-none';
                    }
                  }

                  return (
                    <button
                      key={oIdx}
                      onClick={() => handleSelectOption(opt)}
                      disabled={isChecked}
                      className={`w-full text-left p-4 rounded-xl border text-xs font-semibold leading-relaxed transition-all flex items-center justify-between ${borderStyle}`}
                    >
                      <span>{opt}</span>
                      {isChecked && isCorrectOpt && <span className="text-emerald-400 font-bold">&check; Correct</span>}
                      {isChecked && isSelected && !isCorrectOpt && <span className="text-red-400 font-bold">&times; Wrong</span>}
                    </button>
                  );
                })
              ) : (
                /* Text Input for fill in blanks and coding exercises */
                <div className="flex flex-col gap-2">
                  <input
                    type="text"
                    placeholder="Type your study response keyword..."
                    value={selectedAnswer}
                    onChange={(e) => !isChecked && setSelectedAnswer(e.target.value)}
                    disabled={isChecked}
                    className={`px-4 py-3.5 rounded-xl border text-xs text-white placeholder-zinc-500 focus:outline-none transition-colors w-full ${isChecked ? 'bg-zinc-900 border-zinc-700 pointer-events-none' : 'bg-black/40 border-white/5 focus:border-purple-500/40'}`}
                  />
                  {isChecked && (
                    <div className="text-[10px] font-bold text-zinc-500 mt-1 flex justify-between">
                      <span>Correct Answer: <strong className="text-emerald-400">{currentQuestion.answer}</strong></span>
                      <span>Your Answer: <strong className={isCorrect ? 'text-emerald-400' : 'text-red-400'}>{selectedAnswer}</strong></span>
                    </div>
                  )}
                </div>
              )}

            </div>

            {/* Answer Feedbacks Panel */}
            {isChecked && (
              <div className={`p-4 rounded-2xl border mb-8 animate-float text-xs font-semibold leading-relaxed ${isCorrect ? 'border-emerald-500/20 bg-emerald-950/20 text-emerald-300' : 'border-red-500/20 bg-red-950/20 text-red-300'}`}>
                <h4 className="font-extrabold mb-1.5">{isCorrect ? '🌟 Spot On!' : '💡 Aegis Concept Assistant says:'}</h4>
                <p>{currentQuestion.explanation}</p>
              </div>
            )}

            {/* Stage submission buttons */}
            <div className="flex justify-end mt-4">
              {!isChecked ? (
                <button
                  onClick={handleCheckAnswer}
                  disabled={!selectedAnswer.trim()}
                  className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-all disabled:opacity-50"
                >
                  Verify Answer
                </button>
              ) : (
                <button
                  onClick={handleNextQuestion}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-bold text-xs hover:shadow-lg transition-all"
                >
                  {currentIdx + 1 === questions.length ? 'Submit Quiz Scores' : 'Proceed to Next &rarr;'}
                </button>
              )}
            </div>

          </div>
        ) : (
          /* TAB 3: QUIZ COMPLETE SUMMARY WORKSPACE */
          <div className="text-center py-4">
            
            {submitting ? (
              <div className="py-12 flex flex-col items-center justify-center">
                <svg className="animate-spin h-10 w-10 text-purple-500 mb-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className="text-xs font-semibold text-zinc-400">Submitting grades and updating experience...</span>
              </div>
            ) : (
              <div>
                <span className="text-5xl mb-4 inline-block animate-float">🎓</span>
                <h2 className="text-2xl font-black text-white mb-2">Comprehension Complete!</h2>
                <p className="text-zinc-400 text-xs max-w-sm mx-auto mb-8 leading-relaxed">
                  Excellent! Taking quizzes solidifies neural recall pathways and permanently cements concepts into memory.
                </p>

                {/* Score Dashboard Grid */}
                <div className="grid grid-cols-2 gap-4 max-w-md mx-auto mb-8">
                  
                  <div className="p-5 rounded-2xl border border-white/5 bg-white/[0.01]">
                    <span className="text-3xl font-black text-white">{score}/{questions.length}</span>
                    <span className="block text-[9px] font-bold text-zinc-500 mt-1 uppercase">Answers Correct</span>
                  </div>

                  <div className="p-5 rounded-2xl border border-white/5 bg-white/[0.01] relative overflow-hidden">
                    <span className="text-3xl font-black text-emerald-400">+{submissionResult?.xpAwarded || score * 10} XP</span>
                    <span className="block text-[9px] font-bold text-zinc-500 mt-1 uppercase">Total XP Added</span>
                  </div>

                </div>

                {/* Level Up alert popover */}
                {submissionResult?.didLevelUp && (
                  <div className="p-4 mb-8 rounded-xl border border-purple-500/20 bg-purple-950/20 text-purple-300 text-xs font-extrabold max-w-md mx-auto animate-float">
                    🎉 LEVEL UP! Reached Experience Tier Level {submissionResult?.newLevel}!
                  </div>
                )}

                {/* Unlocked achievements lists */}
                {submissionResult?.achievementsUnlocked && submissionResult.achievementsUnlocked.length > 0 && (
                  <div className="p-4 mb-8 rounded-2xl border border-yellow-500/20 bg-yellow-950/15 text-left max-w-md mx-auto">
                    <h4 className="text-[10px] font-extrabold text-yellow-400 mb-2 uppercase tracking-wide">🏆 New Badge Unlocked!</h4>
                    {submissionResult.achievementsUnlocked.map((ach: any) => (
                      <div key={ach.id} className="flex gap-2.5 items-start mt-2">
                        <span className="text-lg">⭐</span>
                        <div>
                          <p className="text-xs font-bold text-white leading-tight">{ach.title}</p>
                          <p className="text-[9px] text-zinc-400 mt-0.5">{ach.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Tutor overall evaluation feedback */}
                {quiz.feedback && (
                  <div className="p-5 rounded-2xl border border-white/5 bg-[#05050c]/40 text-left text-xs font-semibold leading-relaxed text-zinc-300 max-w-md mx-auto mb-10">
                    <h4 className="font-extrabold text-white mb-2">💬 Aegis Evaluation:</h4>
                    <p>{quiz.feedback}</p>
                  </div>
                )}

                {/* Bottom Redirections */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto">
                  <Link
                    href={`/flashcards?topic=${encodeURIComponent(quiz.topic)}`}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl border border-purple-500/25 bg-purple-950/20 text-purple-400 hover:bg-purple-600 hover:text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5"
                  >
                    🃏 Study Recall Cards
                  </Link>
                  
                  <Link
                    href="/dashboard"
                    className="w-full sm:w-auto px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-all flex items-center justify-center"
                  >
                    Return to Workspace
                  </Link>
                </div>

              </div>
            )}

          </div>
        )}

      </main>
    </div>
  );
}
