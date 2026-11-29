export interface ParadiseSlide {
  image: string;
  altId: string;
  altEn: string;
  hadithId: string;
  hadithEn: string;
  sourceId: string;
  sourceEn: string;
}

export const HERO_SLIDES_STORAGE_KEY = 'shahih-sunnah-hero-slides';

export const DEFAULT_PARADISE_SLIDES: ParadiseSlide[] = [
  {
    image: '/images/paradise_tree_shade_1795406141459.jpg',
    altId: 'Sudut pandang di bawah naungan pohon besar di surga di tepi sungai yang jernih',
    altEn: 'First-person view beneath an immense sunlit tree of Paradise beside a crystal river',
    hadithId:
      '“Sesungguhnya di surga ada sebuah pohon, seorang pengendara berjalan di bawah naungannya selama seratus tahun dan tidak dapat menyelesaikannya.”',
    hadithEn:
      '“Indeed in Paradise there is a tree; a rider travels beneath its shade for a hundred years and cannot cross it.”',
    sourceId: 'HR. Al-Bukhari (no. 3252) & Imam Muslim (no. 2826) dari Abu Hurairah · Shahih',
    sourceEn: 'Narrated by Al-Bukhari (no. 3252) & Imam Muslim (no. 2826) from Abu Hurairah · Shahih',
  },
  {
    image: '/images/paradise_morning_garden_1795408360255.jpg',
    altId: 'Suasana pagi yang tenang di taman surga di tepi sungai sebening kristal',
    altEn: 'Serene morning garden of Paradise beside flowing crystal rivers',
    hadithId:
      '“Penghuni surga diilhamkan untuk selalu bertasbih dan bertahmid sebagaimana kalian diilhamkan bernapas; dan golongan pertama bertasbih kepada Allah waktu pagi dan petang.”',
    hadithEn:
      '“The inhabitants of Paradise are inspired to glorify and praise Allah just as you are inspired to breathe; and the foremost among them glorify Allah morning and evening.”',
    sourceId: 'HR. Imam Muslim (no. 2835) dari Jabir bin Abdullah · Shahih',
    sourceEn: 'Narrated by Imam Muslim (no. 2835) from Jabir bin Abdullah · Shahih',
  },
  {
    image: '/images/paradise_evening_rivers_1795408364341.jpg',
    altId: 'Suasana petang keemasan dan istana mutiara di tepian sungai surga',
    altEn: 'Tranquil golden evening light across rivers and pearl pavilions of Paradise',
    hadithId:
      '“Allah ‘Azza wa Jalla berfirman: Aku telah menyiapkan bagi hamba-hamba-Ku yang shalih sesuatu yang belum pernah dilihat mata, belum pernah didengar telinga, dan belum pernah terbetik dalam hati manusia.”',
    hadithEn:
      '“Allah the Almighty said: I have prepared for My righteous servants what no eye has seen, no ear has heard, and what has never crossed any human heart.”',
    sourceId: 'HR. Al-Bukhari (no. 3244) & Imam Muslim (no. 2824) dari Abu Hurairah · Shahih',
    sourceEn: 'Narrated by Al-Bukhari (no. 3244) & Imam Muslim (no. 2824) from Abu Hurairah · Shahih',
  },
  {
    image: '/images/paradise_kautsar_fountain_1795408364277.jpg',
    altId: 'Paviliun putih di tepi sungai dan telaga jernih Al-Kautsar di surga',
    altEn: 'Radiant riverside pavilion beside the clear waters of Al-Kautsar in Paradise',
    hadithId:
      '“Telagaku (Al-Kautsar) seluas perjalanan sebulan; airnya lebih putih daripada susu, aromanya lebih harum daripada minyak kesturi, dan bejananya bagaikan bintang-bintang di langit.”',
    hadithEn:
      '“My Pond (Al-Kawthar) is a month’s journey in size; its water is whiter than milk, its scent sweeter than musk, and its drinking vessels as numerous as the stars.”',
    sourceId: 'HR. Al-Bukhari (no. 6579) & Imam Muslim (no. 2292) dari Abdullah bin Amr · Shahih',
    sourceEn: 'Narrated by Al-Bukhari (no. 6579) & Imam Muslim (no. 2292) from Abdullah ibn Amr · Shahih',
  },
];

export function loadHeroSlides(): ParadiseSlide[] {
  if (typeof window === 'undefined') return DEFAULT_PARADISE_SLIDES;
  try {
    const raw = window.localStorage.getItem(HERO_SLIDES_STORAGE_KEY);
    if (!raw) return DEFAULT_PARADISE_SLIDES;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_PARADISE_SLIDES;
    return parsed as ParadiseSlide[];
  } catch {
    return DEFAULT_PARADISE_SLIDES;
  }
}

export function saveHeroSlides(slides: ParadiseSlide[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(HERO_SLIDES_STORAGE_KEY, JSON.stringify(slides));
}
