
import React, { useRef, useState } from 'react';
import { UploadIcon } from './Icons';

interface SidebarProps {
  onAvatarUpload: (dataUrl: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onAvatarUpload }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    if (!consentChecked) {
      setError("Please confirm you have rights to use this image.");
      return;
    }

    const file = event.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError("Please upload a valid image file (PNG, JPG, etc).");
        return;
      }
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        setError("Image size must be less than 5MB.");
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        onAvatarUpload(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="w-64 bg-gray-900 p-4 flex-col hidden sm:flex">
      <div className="font-bold text-2xl text-white mb-8">LolBot ❤‍🩹</div>
      <div className="space-y-4">
        <h3 className="font-semibold text-lg text-white">Your Avatar</h3>
        <p className="text-xs text-gray-400">Upload a clear photo of a human face (up to the neck). Nudity, violence, or explicit content are strictly forbidden.</p>
        
        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
        <button onClick={handleUploadClick} className="w-full flex items-center justify-center bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition-colors">
          <UploadIcon className="w-5 h-5 mr-2" />
          Upload Image
        </button>

        <div className="flex items-start space-x-2 mt-2">
            <input 
                type="checkbox" 
                id="consent" 
                checked={consentChecked} 
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-1"
            />
            <label htmlFor="consent" className="text-xs text-gray-400">
                I confirm I have rights to use this image and it does not violate copyright or privacy.
            </label>
        </div>
        {error && <p className="text-xs text-red-400 mt-2">{error}</p>}
      </div>

      <div className="mt-auto text-gray-500 text-xs">
         <h4 className="font-semibold text-gray-300 mb-2">Chat History</h4>
         <p>Your conversations would be saved here.</p>
      </div>
    </div>
  );
};
