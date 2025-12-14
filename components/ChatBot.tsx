import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { MessageCircle, X, Send, Bot, User } from 'lucide-react';
import { Button } from './UI';
import clsx from 'clsx';

// Initialize AI Client
// Note: In a real production app, API calls should be proxied through a backend to hide the key.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

interface Message {
  role: 'user' | 'model';
  text: string;
}

export const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: 'Hello! I am WiseCrypto Support. How can I help you with your trading today?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    try {
      // 1. Create a Chat Session with specific knowledge about WiseCrypto
      const chat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: `You are the Customer Support Agent for "WiseCrypto Trader", a premium crypto trading app.
            
            App Features & Rules:
            1. Accounts: Users have a 'Demo' account ($10k virtual) and a 'Live' account. 3-day expiry on Demo.
            2. Deposits: We accept USDT (TRC20), UPI (India), and Bank Transfer (IMPS/NEFT). Deposits need a screenshot proof.
            3. Withdrawals: Users can withdraw to USDT TRC20, UPI, or Bank. Min withdrawal is $10.
            4. KYC: Required for withdrawal. Users must upload Pan Card, Aadhar, and Selfie in Settings.
            5. Trading: We offer 200x leverage on Buy orders. We support crypto (BTC, ETH, etc.) and Gold (XAU).
            6. Tone: Be professional, concise, helpful, and friendly. Do not give financial advice.
            7. If a user asks about technical errors, tell them to try refreshing or email support@wisecrypto.app.
            
            Keep responses short (under 50 words unless detailed instruction is needed).`,
        }
      });

      // 2. Build history for context (simplified for this demo)
      const history = messages.map(m => ({
          role: m.role,
          parts: [{ text: m.text }]
      }));

      // 3. Generate Response
      const result = await chat.sendMessageStream({ 
          message: userMsg
      });

      let fullResponse = "";
      setMessages(prev => [...prev, { role: 'model', text: '' }]); // Placeholder

      for await (const chunk of result) {
        const text = chunk.text;
        if (text) {
            fullResponse += text;
            setMessages(prev => {
                const newArr = [...prev];
                newArr[newArr.length - 1].text = fullResponse;
                return newArr;
            });
        }
      }

    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'model', text: "I'm having trouble connecting to the support server. Please try again later." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Action Button */}
      <button 
        onClick={() => setIsOpen(true)}
        className={clsx(
            "fixed bottom-20 right-4 z-40 bg-primary text-black p-3 rounded-full shadow-[0_0_20px_rgba(0,200,5,0.4)] transition-transform hover:scale-110 active:scale-95",
            isOpen && "hidden"
        )}
      >
        <MessageCircle size={28} />
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-20 right-4 z-50 w-[90vw] max-w-sm h-[500px] max-h-[70vh] glass border border-white/10 rounded-2xl flex flex-col shadow-2xl animate-in slide-in-from-bottom-5 duration-200">
          
          {/* Header */}
          <div className="p-4 border-b border-white/5 flex justify-between items-center bg-dark-800/50 rounded-t-2xl backdrop-blur-md">
            <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                    <Bot size={18} />
                </div>
                <div>
                    <h3 className="font-bold text-sm">Wise Support</h3>
                    <div className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse"></span>
                        <span className="text-[10px] text-gray-400">Online</span>
                    </div>
                </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white p-1">
                <X size={20} />
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
            {messages.map((msg, idx) => (
                <div key={idx} className={clsx("flex gap-2 max-w-[85%]", msg.role === 'user' ? "ml-auto flex-row-reverse" : "")}>
                    <div className={clsx(
                        "w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-1",
                        msg.role === 'user' ? "bg-gray-700" : "bg-primary/20 text-primary"
                    )}>
                        {msg.role === 'user' ? <User size={12} /> : <Bot size={12} />}
                    </div>
                    <div className={clsx(
                        "p-3 text-sm rounded-2xl",
                        msg.role === 'user' 
                            ? "bg-primary text-black rounded-tr-none" 
                            : "bg-dark-800 text-gray-100 rounded-tl-none border border-white/5"
                    )}>
                        {msg.text}
                    </div>
                </div>
            ))}
            {loading && (
                <div className="flex gap-2 max-w-[85%]">
                     <div className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center shrink-0 mt-1">
                        <Bot size={12} />
                    </div>
                    <div className="bg-dark-800 p-3 rounded-2xl rounded-tl-none border border-white/5">
                        <div className="flex gap-1">
                            <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce"></span>
                            <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                            <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                        </div>
                    </div>
                </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <form onSubmit={handleSend} className="p-3 border-t border-white/5 bg-dark-800/50 rounded-b-2xl">
            <div className="relative">
                <input 
                    type="text" 
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask for help..."
                    className="w-full bg-dark-900 border border-dark-700 rounded-xl py-3 pl-4 pr-12 text-sm text-white focus:outline-none focus:border-primary placeholder-gray-500"
                />
                <button 
                    type="submit" 
                    disabled={!input.trim() || loading}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-primary text-black rounded-lg hover:bg-green-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    <Send size={16} />
                </button>
            </div>
          </form>

        </div>
      )}
    </>
  );
};