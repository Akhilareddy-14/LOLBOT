
import React, { useState, useRef, useCallback } from 'react';
import { useLolBot } from './hooks/useLolBot';
import type { ChatMessage } from './types';
import { Avatar } from './components/Avatar';
import { ChatWindow } from './components/ChatWindow';
import { InputController } from './components/InputController';
import { Sidebar } from './components/Sidebar';
import { InfoIcon, WarningIcon } from './components/Icons';

export default function App() {
  const [avatarImage, setAvatarImage] = useState<string | null>(null);
  const [inputMode, setInputMode] = useState<'voice' | 'text'>('voice');
  const [micPermission, setMicPermission] = useState<'granted' | 'denied' | 'prompt'>('prompt');

  const {
    messages,
    isSessionActive,
    isThinking,
    isSpeaking,
    startSession,
    endSession,
    sendTextMessage,
  } = useLolBot();

  const handleStartVoice = useCallback(async () => {
    try {
      // Check for microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Close the stream immediately, we just used it for permission check
      stream.getTracks().forEach(track => track.stop());
      setMicPermission('granted');
      startSession();
    } catch (err) {
      console.error("Microphone access denied:", err);
      setMicPermission('denied');
    }
  }, [startSession]);

  const handleMicPermission = () => {
    if (micPermission === 'denied') {
      alert("Microphone permission was denied. Please enable it in your browser settings to use voice chat.");
    }
  };

  return (
    <div className="flex h-screen w-screen bg-gray-800 text-gray-100 overflow-hidden">
      <Sidebar onAvatarUpload={setAvatarImage} />
      <main className="flex flex-1 flex-col relative">
        <div className="absolute top-6 left-6 z-10">
          <Avatar imageUrl={avatarImage} isSpeaking={isSpeaking} />
        </div>
        <div className="flex-1 overflow-y-auto pb-40" onClick={handleMicPermission}>
          <ChatWindow messages={messages} />
        </div>
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-gray-800 via-gray-800 to-transparent">
          <div className="w-full max-w-3xl mx-auto p-4 sm:p-6">
            {micPermission === 'denied' && inputMode === 'voice' && (
              <div className="flex items-center justify-center bg-red-900/50 text-red-300 p-3 rounded-lg mb-4 text-sm">
                <WarningIcon className="w-5 h-5 mr-2" />
                Microphone access denied. Please enable it in browser settings.
              </div>
            )}
            {isSessionActive && inputMode === 'voice' && (
               <div className="flex items-center justify-center bg-blue-900/50 text-blue-300 p-3 rounded-lg mb-4 text-sm animate-pulse">
                <InfoIcon className="w-5 h-5 mr-2" />
                {isThinking ? "LolBot is thinking..." : "Listening..."}
              </div>
            )}
            <InputController
              mode={inputMode}
              setMode={setInputMode}
              isSessionActive={isSessionActive}
              onStartVoice={handleStartVoice}
              onStopVoice={endSession}
              onSendText={sendTextMessage}
            />
             <p className="text-center text-xs text-gray-500 mt-3 px-4">
              Welcome to LolBot ❤‍🩹 — empathy meets code. Speak, type, or just vibe. I’ll listen — beautifully and sarcastically.
            </p>
          </div>
        </div>
      </main>
      <div className="hidden lg:flex w-64 bg-gray-900/50 p-4">
        {/* Right sidebar placeholder */}
        <div className="text-gray-400 text-sm">
            <h3 className="font-semibold text-lg text-white mb-2">Settings</h3>
            <p>Avatar and voice options would appear here.</p>
        </div>
      </div>
    </div>
  );
}
