
import { useState, useCallback, useRef, useEffect } from 'react';
import { GoogleGenAI, LiveSession, LiveServerMessage, Modality, Blob } from '@google/genai';
import type { ChatMessage } from '../types';
import { LOLBOT_SYSTEM_PROMPT } from '../constants';

// --- Audio Utility Functions ---
function encode(bytes: Uint8Array): string {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

function decode(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
    }
    return buffer;
}

function createPcmBlob(data: Float32Array): Blob {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
        int16[i] = data[i] * 32768;
    }
    return {
        data: encode(new Uint8Array(int16.buffer)),
        mimeType: 'audio/pcm;rate=16000',
    };
}

// --- Custom Hook ---
export const useLolBot = () => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isSessionActive, setIsSessionActive] = useState(false);
    const [isThinking, setIsThinking] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);

    const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const audioQueueRef = useRef<AudioBufferSourceNode[]>([]);
    const nextStartTimeRef = useRef<number>(0);

    const currentInputTranscriptionRef = useRef("");
    const currentOutputTranscriptionRef = useRef("");

    const aiRef = useRef<GoogleGenAI | null>(null);

    useEffect(() => {
        // Initialize AI instance. It is assumed process.env.API_KEY is available.
        if (process.env.API_KEY) {
            aiRef.current = new GoogleGenAI({ apiKey: process.env.API_KEY });
        } else {
            console.error("API_KEY environment variable not set.");
        }
    }, []);

    const cleanupAudio = useCallback(() => {
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => track.stop());
            mediaStreamRef.current = null;
        }
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if (mediaStreamSourceRef.current) {
            mediaStreamSourceRef.current.disconnect();
            mediaStreamSourceRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
        }
        if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
            outputAudioContextRef.current.close();
        }
        audioQueueRef.current.forEach(source => source.stop());
        audioQueueRef.current = [];
        nextStartTimeRef.current = 0;
    }, []);

    const endSession = useCallback(async () => {
        setIsSessionActive(false);
        setIsThinking(false);
        setIsSpeaking(false);
        
        if (sessionPromiseRef.current) {
            const session = await sessionPromiseRef.current;
            session.close();
            sessionPromiseRef.current = null;
        }
        cleanupAudio();
    }, [cleanupAudio]);
    
    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if(isSessionActive) {
                endSession();
            }
        };
    }, [isSessionActive, endSession]);


    const startSession = useCallback(async () => {
        if (!aiRef.current || isSessionActive) return;

        setIsSessionActive(true);

        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        
        sessionPromiseRef.current = aiRef.current.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-09-2025',
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
                systemInstruction: LOLBOT_SYSTEM_PROMPT,
                inputAudioTranscription: {},
                outputAudioTranscription: {},
            },
            callbacks: {
                onopen: async () => {
                    try {
                        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                        mediaStreamRef.current = stream;
                        
                        const source = audioContextRef.current!.createMediaStreamSource(stream);
                        mediaStreamSourceRef.current = source;

                        const scriptProcessor = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
                        scriptProcessorRef.current = scriptProcessor;

                        scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob = createPcmBlob(inputData);
                            if (sessionPromiseRef.current) {
                                sessionPromiseRef.current.then((session) => {
                                    session.sendRealtimeInput({ media: pcmBlob });
                                });
                            }
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(audioContextRef.current!.destination);
                    } catch (error) {
                        console.error("Failed to get media stream:", error);
                        endSession();
                    }
                },
                onmessage: async (message: LiveServerMessage) => {
                    // Handle transcription
                    if (message.serverContent?.inputTranscription) {
                        const text = message.serverContent.inputTranscription.text;
                        currentInputTranscriptionRef.current += text;
                        setMessages(prev => {
                            const last = prev[prev.length -1];
                            if(last && last.role === 'user' && !last.isFinal) {
                                return [...prev.slice(0, -1), {...last, text: currentInputTranscriptionRef.current }];
                            }
                            return [...prev, {id: `user-${Date.now()}`, role: 'user', text: currentInputTranscriptionRef.current, isFinal: false}]
                        });
                    }
                    if (message.serverContent?.outputTranscription) {
                        if (!isThinking) setIsThinking(false);
                        const text = message.serverContent.outputTranscription.text;
                        currentOutputTranscriptionRef.current += text;
                        setMessages(prev => {
                            const last = prev[prev.length -1];
                            if(last && last.role === 'assistant' && !last.isFinal) {
                                return [...prev.slice(0, -1), {...last, text: currentOutputTranscriptionRef.current }];
                            }
                            return [...prev, {id: `assistant-${Date.now()}`, role: 'assistant', text: currentOutputTranscriptionRef.current, isFinal: false}]
                        });
                    }

                    if (message.serverContent?.turnComplete) {
                        setMessages(prev => prev.map(m => ({ ...m, isFinal: true })));
                        currentInputTranscriptionRef.current = "";
                        currentOutputTranscriptionRef.current = "";
                        setIsThinking(true);
                    }

                    // Handle audio playback
                    const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                    if (audioData && outputAudioContextRef.current) {
                        setIsSpeaking(true);
                        const outputCtx = outputAudioContextRef.current;
                        nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
                        const audioBuffer = await decodeAudioData(decode(audioData), outputCtx, 24000, 1);
                        
                        const source = outputCtx.createBufferSource();
                        source.buffer = audioBuffer;
                        source.connect(outputCtx.destination);
                        
                        source.onended = () => {
                            audioQueueRef.current = audioQueueRef.current.filter(s => s !== source);
                            if(audioQueueRef.current.length === 0) {
                                setIsSpeaking(false);
                            }
                        };
                        
                        source.start(nextStartTimeRef.current);
                        nextStartTimeRef.current += audioBuffer.duration;
                        audioQueueRef.current.push(source);
                    }

                    if(message.serverContent?.interrupted) {
                        audioQueueRef.current.forEach(s => s.stop());
                        audioQueueRef.current = [];
                        setIsSpeaking(false);
                        nextStartTimeRef.current = 0;
                    }
                },
                onerror: (e: ErrorEvent) => {
                    console.error('Session error:', e);
                    endSession();
                },
                onclose: (e: CloseEvent) => {
                    console.log('Session closed.');
                    endSession();
                }
            }
        });
    }, [isSessionActive, endSession]);

    const sendTextMessage = useCallback(async (text: string) => {
        if (!aiRef.current || !text.trim()) return;

        const userMessage: ChatMessage = { id: `user-${Date.now()}`, role: 'user', text, isFinal: true };
        setMessages(prev => [...prev, userMessage]);
        setIsThinking(true);

        try {
            const response = await aiRef.current.models.generateContentStream({
                model: 'gemini-2.5-flash',
                contents: [
                    { role: 'user', parts: [{text: LOLBOT_SYSTEM_PROMPT}] },
                    ...messages.map(m => ({ role: m.role, parts: [{text: m.text}] })),
                    { role: 'user', parts: [{text}] }
                ]
            });

            let assistantMessage: ChatMessage = { id: `assistant-${Date.now()}`, role: 'assistant', text: '', isFinal: false };
            setMessages(prev => [...prev, assistantMessage]);

            for await (const chunk of response) {
                const chunkText = chunk.text;
                if(chunkText) {
                    assistantMessage.text += chunkText;
                    setMessages(prev => [...prev.slice(0, -1), { ...assistantMessage }]);
                }
            }

            assistantMessage.isFinal = true;
            setMessages(prev => [...prev.slice(0, -1), { ...assistantMessage }]);

        } catch (error) {
            console.error("Error sending text message:", error);
            const errorMessage: ChatMessage = { id: `assistant-${Date.now()}`, role: 'assistant', text: "Sorry, I encountered an error.", isFinal: true };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsThinking(false);
        }

    }, [messages]);


    return {
        messages,
        isSessionActive,
        isThinking,
        isSpeaking,
        startSession,
        endSession,
        sendTextMessage,
    };
};
