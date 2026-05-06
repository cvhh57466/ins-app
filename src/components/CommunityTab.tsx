import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, orderBy, limit, getDocs, doc, setDoc, deleteDoc, getDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';
import { User } from 'firebase/auth';
import { Heart, Download, Loader2, X, Sparkles, Wand2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { zhTW } from 'date-fns/locale';
import { t } from '../lib/i18n';

interface Wallpaper {
  id: string;
  prompt: string;
  style: string;
  imageUrl: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  createdAt: number;
  likesCount: number;
}

export default function CommunityTab({ user }: { user: User | null }) {
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedWallpaper, setSelectedWallpaper] = useState<Wallpaper | null>(null);

  useEffect(() => {
    fetchWallpapers();
  }, []);

  const fetchWallpapers = async () => {
    try {
      const q = query(collection(db, 'wallpapers'), orderBy('createdAt', 'desc'), limit(20));
      const snapshot = await getDocs(q);
      const items: Wallpaper[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as Wallpaper);
      });
      setWallpapers(items);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'wallpapers');
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (wallpaper: Wallpaper) => {
    if (!user) {
      alert(t('loginToLike'));
      return;
    }
    try {
      const likeRef = doc(db, 'wallpapers', wallpaper.id, 'likes', user.uid);
      const likeSnap = await getDoc(likeRef);
      
      if (!likeSnap.exists()) {
        await setDoc(likeRef, {
          userId: user.uid,
          wallpaperId: wallpaper.id,
          createdAt: Date.now()
        });
        alert(t('likeAdded'));
      } else {
        await deleteDoc(likeRef);
        alert(t('likeRemoved'));
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `wallpapers/${wallpaper.id}/likes`);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center bg-transparent">
        <Loader2 className="w-10 h-10 text-white animate-spin" />
      </div>
    );
  }

  if (wallpapers.length === 0) {
    return (
      <div className="flex flex-col h-[60vh] items-center justify-center text-white gap-4 bg-transparent">
        <Sparkles className="w-16 h-16 opacity-50" strokeWidth={2} />
        <p className="text-xl font-bold opacity-90 drop-shadow-md">{t('emptyCommunity')}</p>
      </div>
    );
  }

  return (
    <div className="bg-transparent min-h-full p-4">
      {/* Fun 2-column grid */}
      <div className="grid grid-cols-2 gap-4">
        {wallpapers.map((wp) => (
          <div 
            key={wp.id} 
            className="relative aspect-[4/5] bg-white rounded-3xl border-4 border-indigo-100 cursor-pointer overflow-hidden group shadow-md hover:scale-105 transition-transform"
            onClick={() => setSelectedWallpaper(wp)}
          >
            <img src={wp.imageUrl} alt={wp.prompt} className="w-full h-full object-cover" loading="lazy" />
            <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/60 to-transparent">
              <p className="text-white font-bold truncate text-sm drop-shadow-md">{wp.authorName}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Fullscreen Detail Modal */}
      {selectedWallpaper && (
        <div className="fixed inset-0 z-50 bg-amber-50/95 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-in zoom-in-95 duration-200">
          
          <button 
            onClick={() => setSelectedWallpaper(null)}
            className="absolute top-6 right-6 w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg border-4 border-amber-100 text-indigo-400 hover:text-pink-500 hover:scale-110 transition-all z-10"
          >
            <X className="w-8 h-8" strokeWidth={3} />
          </button>
          
          <div className="w-full max-w-sm bg-white rounded-[3rem] border-4 border-pink-200 overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center gap-3 p-4 border-b-4 border-pink-50 bg-pink-50/30">
              <div className="w-12 h-12 rounded-full border-4 border-white shadow-sm overflow-hidden bg-white flex items-center justify-center">
                {selectedWallpaper.authorAvatar ? (
                   <img src={selectedWallpaper.authorAvatar} alt="" className="w-full h-full object-cover" />
                ) : (
                   <span className="text-lg font-bold text-indigo-400">{selectedWallpaper.authorName.charAt(0)}</span>
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-bold text-indigo-900">{selectedWallpaper.authorName}</span>
                <span className="text-xs font-bold text-pink-500 bg-pink-100 px-2 py-0.5 rounded-full inline-block w-fit mt-1">
                  {selectedWallpaper.style}
                </span>
              </div>
            </div>
            
            {/* Image */}
            <div className="relative w-full bg-slate-900 flex-shrink-0">
               <img 
                 src={selectedWallpaper.imageUrl} 
                 alt={selectedWallpaper.prompt} 
                 className="w-full h-auto object-contain block aspect-[9/16] max-h-[50vh]"
               />
            </div>
            
            {/* Footer */}
            <div className="p-5 bg-white flex-1 overflow-y-auto">
               <div className="flex gap-4 mb-4">
                 <button onClick={() => handleLike(selectedWallpaper)} className="flex-1 bg-red-50 hover:bg-red-100 text-red-500 rounded-3xl py-3 border-b-4 border-red-200 transition-all flex items-center justify-center gap-2 font-bold active:scale-95">
                    <Heart className="w-7 h-7" strokeWidth={2.5} />
                    {t('likes')}
                 </button>
                 <button onClick={() => {
                   const link = document.createElement('a');
                   link.href = selectedWallpaper.imageUrl;
                   link.download = `magic_wallpaper_${Date.now()}.jpg`;
                   document.body.appendChild(link);
                   link.click();
                   document.body.removeChild(link);
                   alert(t('saveToBox'));
                 }} className="flex-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-3xl py-3 border-b-4 border-indigo-200 transition-all flex items-center justify-center gap-2 font-bold active:scale-95">
                    <Download className="w-6 h-6" strokeWidth={2.5} />
                  {t('downloadButton')}
                 </button>
               </div>
               
               <div className="bg-amber-50 rounded-2xl p-4 border-2 border-amber-100">
                 <p className="text-indigo-900 font-medium leading-relaxed">
                   <Wand2 className="w-5 h-5 inline-block mr-2 text-pink-400 mb-1" />
                   {selectedWallpaper.prompt}
                 </p>
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
