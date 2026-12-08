import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Sparkles,
  User,
  Bot,
  Trash2,
  Lightbulb,
  Compass,
  Shirt,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ChatMessage } from '../../types';
import { Avatar } from '../common/Avatar';

export const FashionAssistantChatView: React.FC = () => {
  const { chatMessages, addChatMessage, clearChat, currentUser, wardrobeItems } = useApp();
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const quickPrompts = [
    'How do I build a 10-piece minimalist capsule wardrobe?',
    'What footwear pairs best with wide-leg tailored trousers?',
    'How should I care for 100% merino wool to make it last decades?',
    'What should I pack for a 3-day autumn weekend in Copenhagen?',
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages, isTyping]);

  const handleSendMessage = async (textToSend?: string) => {
    const message = textToSend || inputText;
    if (!message.trim() || isTyping) return;

    // Add user message
    addChatMessage({
      sender: 'user',
      text: message.trim(),
    });
    setInputText('');
    setIsTyping(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: message.trim(),
          wardrobeContext: (wardrobeItems || []).map((i) => `${i.name} (${i.category}, ${i.colour})`),
        }),
      });

      if (!response.ok) {
        throw new Error('Chat API returned error');
      }

      const data = await response.json();
      addChatMessage({
        sender: 'assistant',
        text:
          data.reply ||
          'For a timeless aesthetic, focus on high-quality natural fibers, cohesive neutral palettes, and silhouette proportions that balance structure with ease.',
      });
    } catch (err) {
      // Graceful fallback response
      let fallbackText = '';
      const lower = message.toLowerCase();
      if (lower.includes('capsule') || lower.includes('wardrobe')) {
        fallbackText =
          'To build a versatile capsule wardrobe: prioritize 1 structured blazer, 2 crisp poplin shirts, 2 pairs of high-waist trousers (one dark, one neutral), 1 cashmere knit sweater, quality leather loafers, and minimal accessories in a cohesive palette (cream, navy, charcoal).';
      } else if (lower.includes('trouser') || lower.includes('footwear') || lower.includes('shoes')) {
        fallbackText =
          'Wide-leg trousers pair exceptionally well with structured almond-toe loafers, minimal leather sneakers, or sleek ankle boots with a subtle block heel to maintain intentional drape and clean break.';
      } else if (lower.includes('wool') || lower.includes('care')) {
        fallbackText =
          'To preserve 100% merino wool: wash infrequently in cold water with pH-neutral wool detergent, dry flat on a towel away from direct heat, use a wooden cedar hanger or fold gently, and depill with a fabric comb rather than razors.';
      } else {
        fallbackText = `Here is a sustainable styling suggestion: balance your silhouette by pairing structured tailoring with soft draping textures. In your digital wardrobe, you already have ${(wardrobeItems || []).length} versatile pieces to coordinate effortlessly.`;
      }

      addChatMessage({
        sender: 'assistant',
        text: fallbackText,
      });
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-140px)] min-h-[560px] flex flex-col bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
      {/* Chat Header */}
      <div className="p-4 sm:p-5 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-stone-900 text-white flex items-center justify-center shadow-xs">
            <Sparkles className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-stone-900 font-serif">
                PerStyle AI Fashion Stylist
              </h3>
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            </div>
            <p className="text-[11px] text-stone-600">
              Ask any styling, fabric care, or capsule coordination questions
            </p>
          </div>
        </div>

        <button
          id="clear-chat-btn"
          onClick={clearChat}
          className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
          title="Clear chat history"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        {(chatMessages || []).map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${
              msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'
            }`}
          >
            {/* Avatar */}
            {msg.sender === 'user' ? (
              <Avatar src={currentUser.avatar} name={currentUser.name} className="w-8 h-8 rounded-full mt-0.5" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-stone-900 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                <Bot className="w-4 h-4 text-emerald-400" />
              </div>
            )}

            {/* Bubble */}
            <div
              className={`max-w-[80%] sm:max-w-[70%] rounded-2xl p-4 text-xs leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-stone-900 text-white rounded-tr-xs'
                  : 'bg-stone-50 border border-stone-200 text-stone-800 rounded-tl-xs shadow-2xs'
              }`}
            >
              <div className="whitespace-pre-wrap">{msg.text}</div>
              <div
                className={`text-[9px] mt-1.5 ${
                  msg.sender === 'user' ? 'text-stone-400 text-right' : 'text-stone-400'
                }`}
              >
                {msg.timestamp}
              </div>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-stone-900 text-white flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="bg-stone-50 border border-stone-200 rounded-2xl rounded-tl-xs p-3.5 text-xs text-stone-600 flex items-center gap-1.5 shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-stone-400 animate-bounce"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-stone-400 animate-bounce delay-150"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-stone-400 animate-bounce delay-300"></span>
              <span className="text-[11px] ml-1 text-stone-500 font-medium">
                Stylist is analyzing...
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompt Chips */}
      <div className="px-4 py-2 border-t border-stone-100 bg-stone-50/50 flex items-center gap-2 overflow-x-auto">
        <span className="text-[10px] font-bold uppercase text-stone-600 shrink-0">
          Suggested:
        </span>
        {quickPrompts.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(prompt)}
            className="px-3 py-1 bg-white hover:bg-stone-100 border border-stone-200 rounded-full text-[11px] text-stone-700 whitespace-nowrap transition-colors cursor-pointer shrink-0"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="p-4 border-t border-stone-200 bg-white flex items-center gap-2"
      >
        <input
          id="chat-input"
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Ask for advice on silhouettes, color palettes, or wardrobe styling..."
          className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
        />

        <button
          id="send-chat-btn"
          type="submit"
          disabled={!inputText.trim() || isTyping}
          className="p-2.5 bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-white rounded-xl transition-all shadow-xs cursor-pointer"
          title="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
