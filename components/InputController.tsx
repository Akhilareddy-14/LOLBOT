
import React, { useState } from 'react';
import { MicIcon, SendIcon, StopIcon, TextIcon } from './Icons';

interface InputControllerProps {
  mode: 'voice' | 'text';
  setMode: (mode: 'voice' | 'text') => void;
  isSessionActive: boolean;
  onStartVoice: () => void;
  onStopVoice: () => void;
  onSendText: (text: string) => void;
}

export const InputController: React.FC<InputControllerProps> = ({
  mode,
  setMode,
  isSessionActive,
  onStartVoice,
  onStopVoice,
  onSendText,
}) => {
  const [text, setText] = useState('');

  const handleSend = () => {
    if (text.trim()) {
      onSendText(text);
      setText('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  return (
    <div className="bg-gray-700/80 backdrop-blur-sm rounded-2xl p-2 flex items-center space-x-2 border border-gray-600">
      <div className="flex bg-gray-600 rounded-xl p-1">
        <button
          onClick={() => setMode('voice')}
          className={`px-2 py-1 rounded-lg transition-colors ${
            mode === 'voice' ? 'bg-gray-800 text-white' : 'text-gray-400 hover:bg-gray-700'
          }`}
        >
          <MicIcon className="w-5 h-5" />
        </button>
        <button
          onClick={() => setMode('text')}
          className={`px-2 py-1 rounded-lg transition-colors ${
            mode === 'text' ? 'bg-gray-800 text-white' : 'text-gray-400 hover:bg-gray-700'
          }`}
        >
          <TextIcon className="w-5 h-5" />
        </button>
      </div>
      {mode === 'voice' ? (
        <button
          onClick={isSessionActive ? onStopVoice : onStartVoice}
          className={`w-full flex items-center justify-center py-3 rounded-lg text-white font-semibold transition-all duration-300 ${
            isSessionActive 
            ? 'bg-red-600 hover:bg-red-700' 
            : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          {isSessionActive ? (
            <>
              <StopIcon className="w-6 h-6 mr-2" /> Stop Healing Chat
            </>
          ) : (
            <>
              <MicIcon className="w-6 h-6 mr-2" /> Start Healing Chat
            </>
          )}
        </button>
      ) : (
        <div className="flex-1 flex items-center">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type a message..."
            className="w-full bg-transparent text-white placeholder-gray-400 focus:outline-none px-3"
          />
          <button
            onClick={handleSend}
            className="bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-500"
            disabled={!text.trim()}
          >
            <SendIcon className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};
