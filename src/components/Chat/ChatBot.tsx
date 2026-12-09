import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { glossary } from '../../lib/glossary';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
}

const SUGGESTIONS = ['How do I buy a stock?', 'What is profit / loss?', 'What is a share?'];

/** Keyword-based helper. It explains the app and basic terms; it never gives trading advice. */
function findTerm(input: string): string | null {
  for (const entry of Object.values(glossary)) {
    const t = entry.term.toLowerCase().replace(/’/g, "'").replace(/s$/, '');
    const hit = t === 'profit / loss' ? /\bp\s*\/?\s*l\b|profit|loss/.test(input) : input.replace(/’/g, "'").includes(t);
    if (hit) return `${entry.term}: ${entry.text}`;
  }
  return null;
}

function getBotResponse(raw: string): string {
  const input = raw.toLowerCase();

  // "What is…/what does … mean" questions get a definition first.
  if (/what|mean|explain|define/.test(input)) {
    const def = findTerm(input);
    if (def) return def;
  }
  // Checked before the "how to trade" answer so "which stock should I buy?" never gets a how-to.
  if (/should i|recommend|advice|best stock|which stock|tips?\b/.test(input)) {
    return 'I can’t recommend what to buy: Bidify is for learning, and nothing here is financial advice. A good habit to practise is spreading your money across several companies and industries.';
  }
  if (/\b(buy|sell|trade|order)\b/.test(input)) {
    return 'To trade:\n1. Open “Trade” in the menu\n2. Find a company and press Trade\n3. Choose Buy or Sell and how many shares\n4. Check the total, then confirm\n\nBuying uses your cash; selling adds it back.';
  }
  if (/market (hours|timing|time|open|closed)|when.*(open|close)|trading hours|nse|bse/.test(input)) {
    return 'In real life, the NSE and BSE are open 9:15 AM–3:30 PM IST, Monday to Friday, except exchange holidays. Bidify’s prices are simulated, so you can practise any time, even at night or on weekends.';
  }
  if (/balance|cash|money/.test(input)) {
    return 'Your cash is shown at the top of the screen. Everyone starts with ₹10,00,000 (10 lakh) of virtual money. It updates as soon as a trade goes through.';
  }
  if (/challenge|reward/.test(input)) {
    return 'Challenges are practice goals, like owning stocks from 5 different industries. Open “Challenges” to see your progress.';
  }
  const def = findTerm(input);
  if (def) return def;
  return 'I can explain how Bidify works and what trading terms mean. Try asking:\n• How do I buy a stock?\n• What is average cost?\n• What is volume?';
}

const ChatBot = () => {
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', text: 'Hi! I can explain how Bidify works and what trading words mean. What would you like to know?', sender: 'bot' },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [messages, typing]);

  if (!isAuthenticated) return null;

  const close = () => {
    setIsOpen(false);
    toggleRef.current?.focus();
  };

  const send = (text: string) => {
    const question = text.trim().slice(0, 300);
    if (!question) return;
    setMessages(prev => [...prev, { id: `${Date.now()}-u`, text: question, sender: 'user' }]);
    setInput('');
    setTyping(true);
    setTimeout(() => {
      setMessages(prev => [...prev, { id: `${Date.now()}-b`, text: getBotResponse(question), sender: 'bot' }]);
      setTyping(false);
    }, 500);
  };

  return (
    <>
      <button
        ref={toggleRef}
        type="button"
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        aria-label={isOpen ? 'Close help assistant' : 'Open help assistant'}
        aria-expanded={isOpen}
        aria-controls="chat-panel"
        className="fixed bottom-5 right-5 z-40 w-14 h-14 rounded-full bg-dark-blue border border-neon-blue/60
                   flex items-center justify-center shadow-neon-blue hover:bg-neon-blue/20"
      >
        {isOpen ? <X className="text-neon-blue" aria-hidden="true" /> : <MessageSquare className="text-neon-blue" aria-hidden="true" />}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.section
            id="chat-panel"
            role="dialog"
            aria-label="Help assistant"
            onKeyDown={e => e.key === 'Escape' && close()}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 right-4 left-4 sm:left-auto z-40 sm:w-96 bg-dark-blue/95 backdrop-blur-md
                       border border-neon-blue/40 rounded-lg shadow-lg overflow-hidden"
          >
            <div className="p-4 border-b border-grid-blue/40 flex justify-between items-center">
              <h2 className="text-base text-gradient">Help assistant</h2>
              <button type="button" onClick={close} aria-label="Close help assistant" className="p-1.5 rounded-full hover:bg-grid-blue/40">
                <X size={18} className="text-white/80" aria-hidden="true" />
              </button>
            </div>

            <div ref={logRef} role="log" aria-live="polite" className="h-80 max-h-[50vh] overflow-y-auto p-4 space-y-3">
              {messages.map(m => (
                <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <p
                    className={`max-w-[85%] p-3 rounded-lg text-sm whitespace-pre-line border ${
                      m.sender === 'user' ? 'bg-neon-blue/20 border-neon-blue/40' : 'bg-grid-blue/50 border-grid-blue'
                    }`}
                  >
                    <span className="sr-only">{m.sender === 'user' ? 'You: ' : 'Assistant: '}</span>
                    {m.text}
                  </p>
                </div>
              ))}
              {typing && <p className="text-sm text-muted">Assistant is typing…</p>}
            </div>

            {messages.length === 1 && (
              <div className="px-4 pb-2 flex flex-wrap gap-2">
                {SUGGESTIONS.map(s => (
                  <button key={s} type="button" onClick={() => send(s)} className="text-xs px-2.5 py-1.5 rounded-full border border-neon-blue/40 text-neon-blue hover:bg-neon-blue/10">
                    {s}
                  </button>
                ))}
              </div>
            )}

            <form
              className="p-3 border-t border-grid-blue/40 flex items-center gap-2"
              onSubmit={e => {
                e.preventDefault();
                send(input);
              }}
            >
              <label htmlFor="chat-input" className="sr-only">
                Your question
              </label>
              <input
                ref={inputRef}
                id="chat-input"
                type="text"
                value={input}
                maxLength={300}
                autoComplete="off"
                onChange={e => setInput(e.target.value)}
                placeholder="Ask a question…"
                className="input flex-1"
              />
              <button type="submit" aria-label="Send" disabled={!input.trim()} className="neon-button-filled p-2.5 px-3">
                <Send size={18} aria-hidden="true" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
};

export default ChatBot;
