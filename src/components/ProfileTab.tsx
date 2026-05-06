import { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';
import { User, signOut } from 'firebase/auth';
import { Loader2, LogOut, Trash2, Crown, Star } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { zhTW } from 'date-fns/locale';
import { t } from '../lib/i18n';

interface Wallpaper {
  id: string;
  prompt: string;
  style: string;
  imageUrl: string;
  createdAt: number;
}

export default function ProfileTab({ user }: { user: User | null }) {
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyWallpapers();
  }, []);

  const fetchMyWallpapers = async () => {
    try {
      const q = query(
        collection(db, 'wallpapers'), 
        where('authorId', '==', user.uid)
      );
      const snapshot = await getDocs(q);
      const items: Wallpaper[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as Wallpaper);
      });
      items.sort((a, b) => b.createdAt - a.createdAt);
      setWallpapers(items);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'wallpapers');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t('deleteConfirm'))) return;
    try {
      await deleteDoc(doc(db, 'wallpapers', id));
      setWallpapers(wallpapers.filter(w => w.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `wallpapers/${id}`);
    }
  };

  if (!user) {
    return (
      <div className="bg-transparent min-h-full flex flex-col p-4 items-center justify-center">
        <div className="bg-white/80 backdrop-blur-md rounded-[2rem] p-8 shadow-xl border-4 border-white/50 flex flex-col items-center max-w-sm w-full gap-4 text-center">
           <Star className="w-16 h-16 text-yellow-500 drop-shadow-md mb-2" strokeWidth={2.5} />
           <h2 className="text-2xl font-bold text-indigo-900">{t('emptyProfileTitle')}</h2>
           <p className="text-indigo-800 font-medium" dangerouslySetInnerHTML={{ __html: t('emptyProfileDesc') }}></p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-transparent min-h-full flex flex-col p-4">
      {/* Profile Header */}
      <div className="bg-white rounded-[2rem] p-6 mb-6 shadow-md border-4 border-indigo-100 flex items-center justify-between">
        <div className="flex items-center gap-5">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-yellow-300 via-pink-400 to-indigo-400 p-1 flex items-center justify-center animate-spin" style={{ animationDuration: '4s' }}>
              <div className="w-full h-full rounded-full border-4 border-white overflow-hidden bg-white">
                <img 
                  src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}&background=random`} 
                  alt="Profile" 
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            {/* Crown decoration */}
            <Crown className="absolute -top-4 -right-1 w-8 h-8 text-yellow-500 fill-yellow-400 drop-shadow-md rotate-12" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="text-indigo-900 font-bold text-2xl">{user.displayName?.split(' ')[0] || t('authorAnonymous')}</h2>
            <div className="flex bg-pink-100 px-3 py-1 rounded-full w-fit items-center gap-1">
              <Star className="w-4 h-4 text-pink-500 fill-pink-500" />
              <span className="font-bold text-pink-600 text-sm">{wallpapers.length} {t('posts')}</span>
            </div>
          </div>
        </div>
        
        <button 
          onClick={() => signOut(auth)}
          className="w-12 h-12 flex items-center justify-center text-indigo-400 bg-indigo-50 border-2 border-indigo-100 hover:bg-red-50 hover:text-red-500 hover:border-red-200 rounded-2xl transition-all shadow-sm active:scale-95"
        >
          <LogOut className="w-6 h-6" strokeWidth={2.5} />
        </button>
      </div>

      <h3 className="font-bold text-xl text-white drop-shadow-md mb-4 px-2 flex items-center gap-2">
        <Star className="w-6 h-6 text-yellow-400 drop-shadow-sm" /> {t('treasureBox')}
      </h3>

      {/* Post Grid */}
      <div className="flex-1">
        {loading ? (
          <div className="flex h-32 items-center justify-center">
             <Loader2 className="w-10 h-10 text-white animate-spin" />
          </div>
        ) : wallpapers.length === 0 ? (
          <div className="flex flex-col h-48 items-center justify-center text-white gap-4 bg-white/20 backdrop-blur-sm rounded-3xl border-4 border-dashed border-white/40">
            <Star className="w-12 h-12 opacity-50" strokeWidth={2} />
            <p className="text-lg font-bold opacity-90 drop-shadow-md">{t('emptyBox')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 pb-20">
            {wallpapers.map(wp => (
              <div key={wp.id} className="relative aspect-[4/5] bg-white rounded-3xl overflow-hidden group shadow-md border-4 border-pink-50 hover:border-pink-200 transition-colors">
                <img src={wp.imageUrl} alt={wp.prompt} className="w-full h-full object-cover" loading="lazy" />
                
                {/* Delete overlay */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                   <button 
                     onClick={() => handleDelete(wp.id)}
                     className="w-14 h-14 bg-red-500 border-4 border-white lg-white rounded-full flex items-center justify-center text-white hover:scale-110 hover:bg-red-600 transition-all shadow-xl"
                   >
                     <Trash2 className="w-6 h-6" strokeWidth={2.5} />
                   </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
