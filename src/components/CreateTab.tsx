import { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Loader2, Wand2, Download, Share, CheckCircle2, Stars } from 'lucide-react';
import { db } from '../firebase';
import { collection, doc, setDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';
import { User } from 'firebase/auth';
import { t } from '../lib/i18n';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const STYLES = [
    { id: 'cute cartoon', label: t('styleCuteCartoon'), desc: t('descCuteCartoon'), image: 'https://images.unsplash.com/photo-1529335764857-3f1164d1cb24?q=80&w=400&auto=format&fit=crop' },
    { id: 'colorful 3d', label: t('style3d'), desc: t('desc3d'), image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=400&auto=format&fit=crop' },
    { id: 'anime', label: t('styleAnime'), desc: t('descAnime'), image: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=400&auto=format&fit=crop' },
    { id: 'watercolor', label: t('styleWatercolor'), desc: t('descWatercolor'), image: 'https://images.unsplash.com/photo-1580501170961-152abfb91dbe?q=80&w=400&auto=format&fit=crop' },
    { id: 'pixel art', label: t('stylePixelArt'), desc: t('descPixelArt'), image: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=400&auto=format&fit=crop' },
    { id: 'origami', label: t('styleOrigami'), desc: t('descOrigami'), image: 'https://images.unsplash.com/photo-1517457788427-0ca9cfdfdb00?q=80&w=400&auto=format&fit=crop' },
    { id: 'claymation', label: t('styleClaymation'), desc: t('descClaymation'), image: 'https://images.unsplash.com/photo-1617066804860-26466ebd31df?q=80&w=400&auto=format&fit=crop' },
    { id: 'pencil sketch', label: t('stylePencil'), desc: t('descPencil'), image: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?q=80&w=400&auto=format&fit=crop' },
    { id: 'neon cyberpunk', label: t('styleNeon'), desc: t('descNeon'), image: 'https://images.unsplash.com/photo-1555680202-c86f0e12f086?q=80&w=400&auto=format&fit=crop' },
    { id: 'oil painting', label: t('styleOil'), desc: t('descOil'), image: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?q=80&w=400&auto=format&fit=crop' },
    { id: 'storybook', label: t('styleStorybook'), desc: t('descStorybook'), image: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?q=80&w=400&auto=format&fit=crop' },
    { id: 'stained glass', label: t('styleStainedGlass'), desc: t('descStainedGlass'), image: 'https://images.unsplash.com/photo-1549467657-37599b596fb6?q=80&w=400&auto=format&fit=crop' },
  ];

export default function CreateTab({ user }: { user: User | null }) {
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('cute cartoon');
  
  const MAX_LIMIT = user ? 3 : 1;
  const todayStr = new Date().toISOString().split('T')[0];
  const usageKey = `magic_wallpaper_usage_${todayStr}_${user?.uid || 'guest'}`;
  const [usageCount, setUsageCount] = useState(() => {
    const saved = localStorage.getItem(usageKey);
    return saved ? parseInt(saved, 10) : 0;
  });

  const incrementUsage = () => {
    const newCount = usageCount + 1;
    setUsageCount(newCount);
    localStorage.setItem(usageKey, newCount.toString());
  };
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  
  const [isSharing, setIsSharing] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);

  const [applySuccess, setApplySuccess] = useState(false);

  const compressImage = (base64Str: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(base64Str);
        ctx.drawImage(img, 0, 0);
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        resolve(compressed);
      };
    });
  };

  const handleGenerate = async () => {
    if (!prompt.trim() || usageCount >= MAX_LIMIT) return;
    setIsGenerating(true);
    setGeneratedImageUrl(null);
    setShareSuccess(false);
    setApplySuccess(false);

    try {
      const enhancedPrompt = `A high quality 9:16 mobile wallpaper suitable for kids. Very bright colors, cute, happy. Style: ${selectedStyle}. ${prompt}`;
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: enhancedPrompt }]
        },
        config: {
          imageConfig: {
            aspectRatio: "9:16"
          }
        }
      });

      let rawBase64 = null;
      if (response.candidates && response.candidates[0].content.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            rawBase64 = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            break;
          }
        }
      }

      if (rawBase64) {
        const compressed = await compressImage(rawBase64);
        setGeneratedImageUrl(compressed);
        incrementUsage();
      }
    } catch (err) {
      console.error('GenAI Error', err);
      alert(t('generateError'));
    } finally {
      setIsGenerating(false);
    }
  };

  const shareToCommunity = async () => {
    if (!generatedImageUrl || isSharing) return;
    if (!user) {
      alert(t('loginToShare'));
      return;
    }
    setIsSharing(true);
    
    try {
      const idStr = Date.now().toString() + Math.random().toString(36).substring(2, 7);
      const docRef = doc(db, 'wallpapers', idStr);
      await setDoc(docRef, {
        prompt: prompt,
        style: selectedStyle,
        imageUrl: generatedImageUrl,
        authorId: user.uid,
        authorName: user.displayName?.split(' ')[0] || t('authorAnonymous'),
        authorAvatar: user.photoURL || '',
        createdAt: Date.now(),
        likesCount: 0
      });
      setShareSuccess(true);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'wallpapers');
    } finally {
      setIsSharing(false);
    }
  };

  const setAsWallpaper = () => {
    if (!generatedImageUrl) return;
    
    const link = document.createElement('a');
    link.href = generatedImageUrl;
    link.download = `magic_wallpaper_${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    setApplySuccess(true);
    setTimeout(() => setApplySuccess(false), 3000);
  };

  return (
    <div className="flex flex-col">
      {/* Inputs wrapper */}
      <div className="p-6 flex flex-col gap-6">
        
        {/* Style Selection */}
        <div>
          <label className="block text-xl font-bold text-indigo-900 mb-3 flex items-center gap-2">
            <Stars className="text-yellow-500 w-6 h-6" /> {t('createStyle')}
          </label>
          <div className="grid grid-cols-2 gap-4">
            {STYLES.map(s => (
              <button
                key={s.id}
                onClick={() => setSelectedStyle(s.id)}
                className={`relative overflow-hidden aspect-square rounded-[2rem] border-4 transition-all ${
                  selectedStyle === s.id 
                    ? 'border-pink-500 scale-105 shadow-[0_0_20px_rgba(236,72,153,0.5)] z-10' 
                    : 'border-white hover:scale-105 hover:border-pink-300'
                }`}
              >
                <img 
                  src={s.image} 
                  alt={s.label} 
                  className="w-full h-full object-cover" 
                  referrerPolicy="no-referrer"
                  onError={(e) => { e.currentTarget.src = `https://picsum.photos/seed/${s.id.replace(/\s+/g, '')}/400/400`; }}
                />
                
                {selectedStyle === s.id && (
                  <div className="absolute inset-0 border-4 border-pink-500 rounded-[2rem] pointer-events-none" />
                )}

                <div className="absolute top-4 left-0 right-0 px-3 text-white text-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                  <p className="text-sm font-bold opacity-95 leading-tight tracking-wide">"{s.desc}"</p>
                </div>
                
                <div className="absolute bottom-0 left-0 right-0 bg-black/60 backdrop-blur-sm p-4 text-left border-t border-white/20">
                  <h4 className="text-white font-bold text-xl leading-none drop-shadow-md">{s.label}</h4>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Prompt Input */}
        <div>
          <label className="block text-xl font-bold text-indigo-900 mb-3 flex items-center gap-2">
            <Wand2 className="text-pink-500 w-6 h-6" /> {t('createPrompt')}
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={t('createPlaceholder')}
            className="w-full bg-white border-2 border-indigo-100 rounded-3xl p-5 text-lg font-medium text-indigo-900 placeholder-indigo-300 focus:outline-none focus:border-pink-400 focus:ring-4 focus:ring-pink-100 resize-none h-32 transition-all shadow-inner"
          />
        </div>

        {/* Generate Button */}
        <button
          onClick={handleGenerate}
          disabled={!prompt.trim() || isGenerating}
          className="w-full bg-gradient-to-r from-green-400 to-emerald-500 disabled:from-gray-300 disabled:to-gray-300 disabled:border-gray-400 disabled:text-gray-500 disabled:scale-100 text-white font-bold text-xl py-5 rounded-[2rem] transition-all flex items-center justify-center gap-3 active:scale-95 border-b-4 border-emerald-600 shadow-lg shadow-emerald-500/30"
        >
          {isGenerating ? <Loader2 className="w-8 h-8 animate-spin" /> : <Wand2 className="w-8 h-8" />}
          {isGenerating ? t('generating') : `${t('generateButton')} (${t('remaining', { count: MAX_LIMIT - usageCount })})`}
        </button>
      </div>

      {/* Output Section */}
      {generatedImageUrl ? (
        <div className="px-6 pb-6 animate-in fade-in slide-in-from-bottom-8 duration-500">
          <div className="relative aspect-[9/16] rounded-3xl overflow-hidden bg-white mb-6 shadow-xl border-4 border-white mx-auto max-w-sm">
            <img src={generatedImageUrl} alt="Generated Wallpaper" className="w-full h-full object-cover" />
            
            {applySuccess && (
              <div className="absolute inset-0 bg-emerald-500/90 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6 animate-in fade-in zoom-in-50">
                <CheckCircle2 className="w-16 h-16 text-white mb-2 animate-bounce" strokeWidth={3} />
                <p className="text-white font-bold text-2xl drop-shadow-md mb-2">{t('downloadSuccessTitle')}</p>
                <p className="text-emerald-50 font-medium text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: t('downloadSuccessDesc') }}></p>
              </div>
            )}
          </div>

          <div className="flex gap-4 max-w-sm mx-auto flex-col sm:flex-row">
            <button
              onClick={setAsWallpaper}
              className="flex-1 bg-gradient-to-r from-blue-500 to-cyan-500 text-white text-lg py-4 rounded-3xl hover:opacity-90 border-b-4 border-blue-700 transition-all flex items-center justify-center gap-2 font-bold active:scale-95 shadow-lg shadow-blue-500/30"
            >
              <Download className="w-6 h-6" strokeWidth={2.5} />
              {t('downloadButton')}
            </button>
            <button
              onClick={shareToCommunity}
              disabled={isSharing || shareSuccess}
              className="flex-1 bg-gradient-to-r from-pink-500 to-purple-500 disabled:from-pink-300 disabled:to-purple-300 disabled:border-pink-400 text-white text-lg py-4 border-b-4 border-pink-700 rounded-3xl transition-all flex items-center justify-center gap-2 font-bold active:scale-95"
            >
              {isSharing ? <Loader2 className="w-6 h-6 animate-spin" /> : (shareSuccess ? <CheckCircle2 className="w-6 h-6" /> : <Share className="w-6 h-6" />)}
              {shareSuccess ? t('shareSuccess') : t('shareButton')}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-indigo-300 mt-4">
           {!isGenerating && <Wand2 className="w-16 h-16 mb-4 animate-bounce-slow opacity-50 text-white" />}
           <p className="text-lg font-bold opacity-80 text-white drop-shadow-md">{isGenerating ? t('generating') : t('magicReady')}</p>
        </div>
      )}

      <div className="h-20"></div>
    </div>
  );
}
