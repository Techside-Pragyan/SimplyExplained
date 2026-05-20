'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '../../lib/api';

export default function FlashcardsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const targetTopic = searchParams.get('topic');

  // Decks list states
  const [decks, setDecks] = useState<any[]>([]);
  const [selectedDeck, setSelectedDeck] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Active study states
  const [cardIdx, setCardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [knownCount, setKnownCount] = useState(0);
  const [studyCompleted, setStudyCompleted] = useState(false);

  useEffect(() => {
    const fetchDecks = async () => {
      try {
        const list = await api.getFlashcards();
        setDecks(list);

        // Pre-select topic if query exists
        if (targetTopic && list.length > 0) {
          const match = list.find((d: any) => d.topic.toLowerCase() === targetTopic.toLowerCase());
          if (match) {
            setSelectedDeck(match);
          }
        }
      } catch (err: any) {
        console.error('Error fetching flashcard decks:', err);
        router.push('/dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchDecks();
  }, [targetTopic, router]);

  const handleSelectDeck = (deck: any) => {
    setSelectedDeck(deck);
    setCardIdx(0);
    setIsFlipped(false);
    setKnownCount(0);
    setStudyCompleted(false);
  };

  const handleKnownResponse = (known: boolean) => {
    if (known) {
      setKnownCount((prev) => prev + 1);
    }

    setIsFlipped(false);

    // Give pure CSS flipping a short delay before advancing to next card
    setTimeout(() => {
      if (cardIdx + 1 < selectedDeck.cards.length) {
        setCardIdx((prev) => prev + 1);
      } else {
        setStudyCompleted(true);
      }
    }, 200);
  };

  const handleRestartStudy = () => {
    setCardIdx(0);
    setIsFlipped(false);
    setKnownCount(0);
    setStudyCompleted(false);
  };

  const handleDeleteDeck = async () => {
    if (!selectedDeck) return;
    const confirm = window.confirm(`Are you sure you want to delete the flashcard deck for "${selectedDeck.topic}"?`);
    if (!confirm) return;

    try {
      await api.deleteFlashcard(selectedDeck._id || selectedDeck.id);
      const filtered = decks.filter(d => d._id !== selectedDeck._id && d.id !== selectedDeck.id);
      setDecks(filtered);
      setSelectedDeck(null);
    } catch (err) {
      alert('Failed to remove study deck.');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen items-center justify-center bg-[#040408] text-white">
        <div className="w-10 h-10 rounded-full border-4 border-purple-500/10 border-t-purple-500 animate-spin mb-4" />
        <span className="text-sm font-semibold tracking-wide text-zinc-400">Syncing active recall decks...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden font-sans pb-16 justify-center py-10 px-6">
      
      {/* Glow Effect */}
      <div className="absolute top-[25%] left-[50%] translate-x-[-50%] translate-y-[-50%] w-[350px] h-[350px] rounded-full bg-purple-600/5 blur-[120px] pointer-events-none" />

      {/* Header bar */}
      <header className="w-full max-w-xl mx-auto flex items-center justify-between mb-6 z-10">
        <Link 
          href="/dashboard" 
          className="px-3.5 py-2 rounded-xl border border-white/10 text-xs font-bold text-zinc-400 hover:text-white transition-all"
        >
          &larr; Dashboard
        </Link>
        <span className="px-3 py-1 rounded-full border border-purple-500/25 bg-purple-950/20 text-purple-300 text-[10px] font-extrabold uppercase">
          🃏 Recall Studio
        </span>
      </header>

      {/* Main card box */}
      <main className="w-full max-w-xl mx-auto glass-panel p-8 md:p-10 rounded-3xl z-10 relative flex flex-col items-center justify-center min-h-[400px]">
        
        {!selectedDeck ? (
          /* NO DECK SELECTED SCREEN */
          <div className="text-center w-full">
            <span className="text-4xl mb-4 inline-block animate-float">🃏</span>
            <h2 className="text-xl font-bold text-white mb-2">Select Study Deck</h2>
            <p className="text-zinc-400 text-xs max-w-xs mx-auto mb-8 leading-relaxed">
              Choose a previously generated flashcard set to begin reviewing. Active recall is key to building permanent knowledge!
            </p>

            {decks.length > 0 ? (
              <div className="flex flex-col gap-3 max-h-[250px] overflow-y-auto pr-1">
                {decks.map((deck) => (
                  <button
                    key={deck._id || deck.id}
                    onClick={() => handleSelectDeck(deck)}
                    className="w-full p-4 rounded-xl border border-white/5 bg-black/40 hover:bg-white/[0.02] hover:border-purple-500/35 text-left text-xs font-bold text-white flex justify-between items-center transition-all"
                  >
                    <span>{deck.topic}</span>
                    <span className="text-[10px] text-purple-400 font-extrabold">{deck.cards?.length || 0} Cards &rarr;</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-xs text-zinc-500 leading-relaxed font-semibold">
                No active recall study decks found. Return to the dashboard and trigger an explanation to automatically formulate flashcards!
              </div>
            )}
          </div>
        ) : !studyCompleted ? (
          /* STUDY SESSION ACTIVE IN PROGRESS */
          <div className="w-full flex flex-col items-center">
            
            {/* Outline progression details */}
            <div className="w-full flex items-center justify-between text-xs font-bold text-zinc-400 mb-6">
              <span className="truncate max-w-[250px]">{selectedDeck.topic}</span>
              <span>Card {cardIdx + 1} of {selectedDeck.cards.length}</span>
            </div>

            {/* Flipped card 3D area */}
            <div 
              onClick={() => setIsFlipped(!isFlipped)}
              className="w-full h-[240px] perspective-1000 cursor-pointer mb-8 group"
            >
              <div 
                className={`w-full h-full duration-500 transform-style-3d relative rounded-2xl border transition-all ${
                  isFlipped ? 'rotate-y-180 border-purple-500/30' : 'border-white/10 hover:border-purple-500/20 shadow-lg'
                }`}
              >
                {/* Front Panel (Question) */}
                <div className="absolute inset-0 backface-hidden bg-black/40 p-6 flex flex-col justify-between items-center text-center rounded-2xl">
                  {selectedDeck.cards[cardIdx].category && (
                    <span className="px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700/30 text-[8px] font-extrabold text-zinc-400 uppercase tracking-wider">
                      {selectedDeck.cards[cardIdx].category}
                    </span>
                  )}
                  <h3 className="text-base font-bold text-white leading-relaxed my-auto">
                    {selectedDeck.cards[cardIdx].question}
                  </h3>
                  <span className="text-[9px] font-extrabold text-zinc-500 uppercase tracking-widest group-hover:text-purple-400 transition-colors">
                    💡 Click card to flip
                  </span>
                </div>

                {/* Back Panel (Answer) */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 bg-[#050512] p-6 flex flex-col justify-between items-center text-center rounded-2xl">
                  <span className="px-2.5 py-0.5 rounded bg-purple-950/40 border border-purple-500/20 text-[8px] font-extrabold text-purple-300 uppercase tracking-wider">
                    Recall Answer
                  </span>
                  <p className="text-zinc-200 text-sm font-semibold leading-relaxed my-auto">
                    {selectedDeck.cards[cardIdx].answer}
                  </p>
                  <span className="text-[9px] font-extrabold text-zinc-500 uppercase tracking-widest">
                    🌟 Flip back to see prompt
                  </span>
                </div>

              </div>
            </div>

            {/* Study validation answers options */}
            <div className="w-full flex items-center justify-between gap-4 mt-2">
              <button
                onClick={() => setSelectedDeck(null)}
                className="px-4 py-2.5 rounded-xl border border-white/5 text-[10px] font-bold text-zinc-500 hover:text-white transition-all"
              >
                Change Deck
              </button>

              {isFlipped ? (
                <div className="flex gap-3">
                  <button
                    onClick={() => handleKnownResponse(false)}
                    className="px-5 py-2.5 rounded-xl border border-red-500/25 bg-red-950/25 text-red-400 hover:bg-red-950/35 font-bold text-xs transition-all"
                  >
                    ❌ Confused
                  </button>
                  <button
                    onClick={() => handleKnownResponse(true)}
                    className="px-5 py-2.5 rounded-xl border border-emerald-500/25 bg-emerald-950/25 text-emerald-400 hover:bg-emerald-950/35 font-bold text-xs transition-all"
                  >
                    ✔ I Knew This!
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setIsFlipped(true)}
                  className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-all shadow-md"
                >
                  Inspect Answer
                </button>
              )}
            </div>

          </div>
        ) : (
          /* DECK STUDY SESSION COMPLETED SCREEN */
          <div className="text-center w-full">
            <span className="text-5xl mb-4 inline-block animate-float">🎉</span>
            <h2 className="text-2xl font-black text-white mb-2 font-sans">Session Completed!</h2>
            <p className="text-zinc-400 text-xs max-w-sm mx-auto mb-8 leading-relaxed">
              Wonderful study job! Reinforcing concepts dynamically is the ultimate method to achieve perfect exam prep.
            </p>

            {/* Score Tracker Cards */}
            <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto mb-8 text-left">
              <div className="p-4 rounded-xl border border-white/5 bg-white/[0.01]">
                <span className="text-2xl font-black text-white">{knownCount}/{selectedDeck.cards.length}</span>
                <span className="block text-[8px] font-bold text-zinc-500 mt-1 uppercase">Perfect Recall</span>
              </div>
              <div className="p-4 rounded-xl border border-white/5 bg-white/[0.01]">
                <span className="text-2xl font-black text-purple-400">
                  {Math.floor((knownCount / selectedDeck.cards.length) * 100)}%
                </span>
                <span className="block text-[8px] font-bold text-zinc-500 mt-1 uppercase">Confidence Index</span>
              </div>
            </div>

            {/* Confidence Feedback */}
            <div className="p-4 rounded-xl border border-purple-500/10 bg-purple-950/15 text-xs font-semibold leading-relaxed text-purple-300 max-w-sm mx-auto mb-8">
              💡 {knownCount === selectedDeck.cards.length ? 
                'Incredible! You have complete confidence in this topic. You are fully prepared to scale high scores!' : 
                'Good trial! Review the deck once more to focus on the cards that were confused to cement confidence.'
              }
            </div>

            {/* Study choices buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center max-w-sm mx-auto">
              <button
                onClick={handleRestartStudy}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-white/10 hover:border-purple-500/25 text-zinc-400 hover:text-white font-bold text-xs transition-all"
              >
                Restart Session
              </button>

              <button
                onClick={handleDeleteDeck}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-red-500/20 bg-red-950/10 text-red-400 hover:bg-red-950/20 font-bold text-xs transition-all"
              >
                Delete Deck
              </button>

              <button
                onClick={() => setSelectedDeck(null)}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-all shadow-md"
              >
                Review Other Deck
              </button>
            </div>

          </div>
        )}

      </main>
    </div>
  );
}
