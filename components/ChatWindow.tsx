
import React, { useEffect, useRef } from 'react';
import type { ChatMessage } from '../types';
import { MessageBubble } from './MessageBubble';

interface ChatWindowProps {
  messages: ChatMessage[];
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ messages }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div ref={scrollRef} className="h-full overflow-y-auto px-4 pt-32 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-4">
        {messages.length === 0 ? (
           <div className="text-center py-20">
            <h1 className="text-4xl font-bold text-gray-300">LolBot ❤‍🩹</h1>
            <p className="mt-4 text-gray-400">Your empathetic AI companion is ready to listen.</p>
          </div>
        ) : (
          messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))
        )}
      </div>
    </div>
  );
};
