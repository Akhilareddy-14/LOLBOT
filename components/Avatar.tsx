
import React from 'react';

interface AvatarProps {
  imageUrl: string | null;
  isSpeaking: boolean;
}

const DefaultAvatar = ({ isSpeaking }: { isSpeaking: boolean }) => (
  <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg border-4 border-gray-700">
    <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
      {/* Eyes */}
      <div className="flex space-x-2">
        <div className="w-2 h-2 bg-gray-900 rounded-full"></div>
        <div className="w-2 h-2 bg-gray-900 rounded-full"></div>
      </div>
      {/* Mouth */}
      <div className="absolute bottom-6 w-8 h-4">
        <svg viewBox="0 0 100 50" className="w-full h-full">
          {isSpeaking ? (
            <path
              d="M 10 25 Q 50 45, 90 25"
              stroke="black"
              strokeWidth="5"
              fill="transparent"
              className="animate-pulse"
            />
          ) : (
            <path
              d="M 20 25 L 80 25"
              stroke="black"
              strokeWidth="5"
              fill="transparent"
            />
          )}
        </svg>
      </div>
    </div>
    <div className="absolute -bottom-2 text-sm bg-purple-600 text-white px-2 py-0.5 rounded-full shadow-md">LolBot ❤‍🩹</div>
  </div>
);

export const Avatar: React.FC<AvatarProps> = ({ imageUrl, isSpeaking }) => {
  return (
    <div className="relative">
      {imageUrl ? (
        <div className="relative w-24 h-24 rounded-full border-4 border-gray-700 shadow-lg">
          <img src={imageUrl} alt="User Avatar" className="w-full h-full object-cover rounded-full" />
           <div className="absolute inset-0 flex items-end justify-center pb-3">
             {isSpeaking && (
                <div className="w-10 h-5 bg-black rounded-full animate-pulse opacity-70"></div>
             )}
           </div>
        </div>
      ) : (
        <DefaultAvatar isSpeaking={isSpeaking} />
      )}
    </div>
  );
};
