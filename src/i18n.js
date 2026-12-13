import { useEffect, useState } from 'react';
import { api } from './api/client';

// In-memory cache so each movie synopsis is translated at most once per session
const translationCache = new Map();

export const GENRE_AR = {
  Action: 'أكشن',
  Adventure: 'مغامرة',
  Animation: 'رسوم متحركة',
  Biography: 'سيرة ذاتية',
  Comedy: 'كوميديا',
  Crime: 'جريمة',
  Documentary: 'وثائقي',
  Drama: 'دراما',
  Family: 'عائلي',
  Fantasy: 'فانتازيا',
  History: 'تاريخي',
  Horror: 'رعب',
  Mystery: 'غموض',
  Romance: 'رومانسي',
  'Sci-Fi': 'خيال علمي',
  Sport: 'رياضي',
  Thriller: 'إثارة',
  War: 'حرب',
  Western: 'غربي',
};

/**
 * Translates a single genre name or comma-separated genre string based on active language.
 */
export function translateGenre(genre, lang) {
  if (lang !== 'ar' || !genre) return genre;
  return GENRE_AR[genre] || genre;
}

export function translateGenresList(genresStr, lang) {
  if (!genresStr) return [];
  return String(genresStr)
    .split(',')
    .map((g) => g.trim())
    .filter(Boolean)
    .map((g) => translateGenre(g, lang));
}

/**
 * React hook that translates an English movie synopsis to Arabic when lang === 'ar'.
 * Keeps English text untouched when lang === 'en' and falls back gracefully on network errors.
 */
export function useTranslatedSynopsis(text, lang, movie, code) {
  const [translated, setTranslated] = useState(text || '');

  useEffect(() => {
    if (!text) {
      setTranslated('');
      return;
    }
    if (lang !== 'ar') {
      setTranslated(text);
      return;
    }
    if (translationCache.has(text)) {
      setTranslated(translationCache.get(text));
      return;
    }
    setTranslated(text);
    let alive = true;
    api('translate', { movie, code })
      .then((res) => {
        const result = res?.translated || text;
        if (result !== text) translationCache.set(text, result);
        if (alive) setTranslated(result);
      })
      .catch(() => {
        if (alive) setTranslated(text);
      });
    return () => {
      alive = false;
    };
  }, [text, lang, movie, code]);

  return lang === 'ar' ? translated : text;
}

export const STRINGS = {
  en: {
    brand: "Tonight's Film",
    rooms: 'Rooms',
    signOut: 'Sign out',
    dark: 'Dark',
    light: 'Light',
    langToggle: 'عربي',
    retry: 'Retry',
    openingApp: "Opening Tonight's Film…",
    // Entry
    eyebrowHero: 'GROUP SCREENING',
    heroTitle1: 'Can’t pick',
    heroTitle2: 'tonight’s movie?',
    heroSub: 'Drop your picks, vote with friends, and let the best film win.',
    createAccountTitle: 'Create an account',
    welcomeBack: 'Welcome back',
    registerSub: 'Join your friends in seconds.',
    loginSub: 'Sign in to host or join a movie night.',
    yourName: 'Your name',
    namePlaceholder: 'e.g. Motaz',
    email: 'Email',
    emailPlaceholder: 'you@example.com',
    password: 'Password',
    passRegisterPlaceholder: 'At least 8 characters',
    passLoginPlaceholder: 'Your password',
    pleaseWait: 'Please wait…',
    createAccountBtn: 'Create account',
    signInBtn: 'Sign in',
    alreadyRegistered: 'Already registered? Sign in',
    newHere: 'New here? Create an account',
    // Lobby
    eyebrowRooms: 'SCREENING ROOMS',
    lobbyTitle: 'Your movie nights',
    welcomeUser: 'Welcome back,',
    lobbySub: 'Start a new shortlist or join your friends with an invitation code.',
    hostNight: 'Host a night',
    hostSub: 'Create a room and share the 8-character code.',
    roomName: 'Room name',
    roomPlaceholder: 'Friday night classics',
    createRoom: 'Create room',
    joinFriends: 'Join friends',
    joinSub: 'Enter an invitation code to jump into an active room.',
    inviteCode: 'Invitation code',
    invitePlaceholder: '8-character code',
    joinRoom: 'Join room',
    myRooms: 'My rooms',
    loadingRooms: 'Loading rooms…',
    noRooms: 'Your rooms will appear here once you create or join one.',
    phaseNominating: 'Nominating',
    phaseVoting: 'Voting Open',
    phaseClosed: 'Completed',
    // Profile
    profile: 'Profile',
    displayName: 'Display name',
    saveProfile: 'Save profile',
    profileSaved: 'Profile saved.',
    // Room
    allRooms: '← All rooms',
    round: 'ROUND',
    member: 'MEMBER',
    members: 'MEMBERS',
    stepNominate: '1. Nominate',
    stepVote: '2. Vote',
    stepWinner: '3. Winner',
    inviteCodeLabel: 'INVITATION CODE',
    copyCode: 'Copy Code',
    copyLink: 'Copy Link',
    copied: 'Copied',
    inThisRoom: 'In this room',
    hostBadge: 'Host',
    youBadge: 'You',
    votedBadge: 'Voted',
    openingRoom: 'Opening room…',
    // Raffle & Winner
    raffleTitle: 'Tie-Breaker Raffle',
    replayDraw: 'Replay draw',
    raffleDesc: (count, votes) =>
      `${count} films tied at ${votes} ${Number(votes) === 1 ? 'vote' : 'votes'} each. A random draw selected the winner:`,
    drawnBadge: 'Drawn',
    winnerByRaffle: 'Winner by Raffle Draw',
    tonightsWinner: "Tonight's Winning Film",
    voteWord: 'vote',
    votesWord: 'votes',
    noSynopsis: 'No synopsis available for this film.',
    // Ballot
    finalTally: 'Final Tally',
    castYourVote: 'Cast your vote',
    roomShortlist: 'Room shortlist',
    nominatingHint: 'Nominate at least two films from the catalog below to open voting.',
    votingHint: 'Pick one film. You can change your vote until the host closes the ballot.',
    votedProgress: (voted, total) => `${voted} of ${total} members voted`,
    openVoting: 'Open voting',
    closeVoting: 'Close voting',
    newRound: 'Start new round',
    noNominees: 'No films nominated yet. Browse the catalog below to add the first pick!',
    nominatedBy: 'Nominated by',
    winnerBadge: 'Winner',
    yourVote: 'Your vote',
    voteBtn: 'Vote',
    nominatedBadge: 'Nominated',
    removeBtn: 'Remove',
    // Catalog
    discoverFilms: 'Discover films',
    searchTitle: 'Search by title',
    searchPlaceholder: 'Search movies (e.g. Inception, Interstellar)…',
    genreLabel: 'Genre',
    allGenres: 'All genres',
    searchBtn: 'Search',
    loadingFilms: 'Loading films…',
    noMatchingFilms: 'No matching films. Try another title or genre.',
    posterUnavailable: 'Poster unavailable',
    synopsis: 'Synopsis',
    translating: 'Translating synopsis…',
    nominateBtn: 'Nominate',
    nominatedDone: 'Nominated ✓',
    loadMore: 'Load more films',
    catalogCredit: 'Film data and posters provided by Cinemeta, Stremio’s official catalog add-on.',
  },
  ar: {
    brand: 'فيلم الليلة',
    rooms: 'الغرف',
    signOut: 'تسجيل خروج',
    dark: 'ليلي',
    light: 'نهاري',
    langToggle: 'EN',
    retry: 'إعادة المحاولة',
    openingApp: 'جاري فتح فيلم الليلة…',
    // Entry
    eyebrowHero: 'سهرة جماعية',
    heroTitle1: 'محتارين في',
    heroTitle2: 'فيلم الليلة؟',
    heroSub: 'اجمعوا ترشيحاتكم، صوّتوا مع بعض، وابدأوا السهرة بدون حيرة.',
    createAccountTitle: 'إنشاء حساب جديد',
    welcomeBack: 'أهلاً بعودتك',
    registerSub: 'انضم إلى أصدقائك خلال ثوانٍ.',
    loginSub: 'سجّل الدخول لإنشاء غرفة أو الانضمام لسهرة.',
    yourName: 'الاسم',
    namePlaceholder: 'مثال: معتز',
    email: 'البريد الإلكتروني',
    emailPlaceholder: 'you@example.com',
    password: 'كلمة المرور',
    passRegisterPlaceholder: '8 أحرف على الأقل',
    passLoginPlaceholder: 'كلمة المرور',
    pleaseWait: 'يرجى الانتظار…',
    createAccountBtn: 'إنشاء الحساب',
    signInBtn: 'تسجيل الدخول',
    alreadyRegistered: 'لديك حساب بالفعل؟ سجّل الدخول',
    newHere: 'مستخدم جديد؟ أنشئ حساباً',
    // Lobby
    eyebrowRooms: 'غرف المشاهدة',
    lobbyTitle: 'سهراتك السينمائية',
    welcomeUser: 'مرحباً،',
    lobbySub: 'أنشئ قائمة ترشيح جديدة أو انضم لأصدقائك بكود الدعوة.',
    hostNight: 'إنشاء غرفة',
    hostSub: 'أنشئ غرفة وشارك كود الدعوة المكون من 8 خانات.',
    roomName: 'اسم الغرفة',
    roomPlaceholder: 'سهرة الجمعة',
    createRoom: 'إنشاء الغرفة',
    joinFriends: 'الانضمام لغرفة',
    joinSub: 'أدخل كود الدعوة للدخول إلى غرفة أصدقائك.',
    inviteCode: 'كود الدعوة',
    invitePlaceholder: 'كود من 8 خانات',
    joinRoom: 'انضمام للغرفة',
    myRooms: 'غرفي',
    loadingRooms: 'جاري تحميل الغرف…',
    noRooms: 'ستظهر غرفك هنا فور إنشائها أو الانضمام إليها.',
    phaseNominating: 'مرحلة الترشيح',
    phaseVoting: 'التصويت مفتوح',
    phaseClosed: 'منتهية',
    // Profile
    profile: 'الملف الشخصي',
    displayName: 'الاسم الظاهر',
    saveProfile: 'حفظ التعديلات',
    profileSaved: 'تم حفظ الملف الشخصي.',
    // Room
    allRooms: 'كل الغرف →',
    round: 'الجولة',
    member: 'عضو',
    members: 'أعضاء',
    stepNominate: '1. الترشيح',
    stepVote: '2. التصويت',
    stepWinner: '3. الفائز',
    inviteCodeLabel: 'كود الدعوة',
    copyCode: 'نسخ الكود',
    copyLink: 'نسخ الرابط',
    copied: 'تم النسخ',
    inThisRoom: 'المتواجدون في الجلسة',
    hostBadge: 'المضيف',
    youBadge: 'أنت',
    votedBadge: 'صوّت',
    openingRoom: 'جاري فتح الغرفة…',
    // Raffle & Winner
    raffleTitle: 'قرعة حسم التعادل',
    replayDraw: 'إعادة عرض القرعة',
    raffleDesc: (count, votes) =>
      `عدد الأفلام المتعادلة ${count.toLocaleString('ar')}، وأصوات كل فيلم ${votes.toLocaleString('ar')}. حُسم التعادل بالقرعة.`,
    drawnBadge: 'تم اختياره',
    winnerByRaffle: 'الفائز بالقرعة',
    tonightsWinner: 'الفيلم الفائز لليلة',
    voteWord: 'صوت',
    votesWord: 'أصوات',
    noSynopsis: 'لا يتوفر شرح لهذا الفيلم.',
    // Ballot
    finalTally: 'النتائج النهائية',
    castYourVote: 'أدلِ بصوتك',
    roomShortlist: 'قائمة الترشيحات',
    nominatingHint: 'رشّح فيلمين على الأقل من القائمة بالأسفل لفتح التصويت.',
    votingHint: 'اختر فيلماً واحداً. يمكنك تغيير صوتك قبل إغلاق المضيف للتصويت.',
    votedProgress: (voted, total) =>
      `صوّت ${voted.toLocaleString('ar')} من أصل ${total.toLocaleString('ar')}`,
    openVoting: 'فتح التصويت',
    closeVoting: 'إغلاق التصويت',
    newRound: 'بدء جولة جديدة',
    noNominees: 'لم يتم ترشيح أي فيلم بعد. تصفح القائمة بالأسفل لإضافة أول فيلم!',
    nominatedBy: 'رشّحه:',
    winnerBadge: 'الفائز',
    yourVote: 'تصويتك',
    voteBtn: 'تصويت',
    nominatedBadge: 'مُرشّح',
    removeBtn: 'حذف',
    // Catalog
    discoverFilms: 'اكتشف الأفلام',
    searchTitle: 'ابحث باسم الفيلم',
    searchPlaceholder: 'ابحث عن فيلم (مثال: Inception, Interstellar)…',
    genreLabel: 'التصنيف',
    allGenres: 'جميع التصنيفات',
    searchBtn: 'بحث',
    loadingFilms: 'جاري تحميل الأفلام…',
    noMatchingFilms: 'لا توجد أفلام مطابقة. جرّب اسماً أو تصنيفاً آخر.',
    posterUnavailable: 'لا توجد صورة',
    synopsis: 'قصة الفيلم',
    translating: 'جاري ترجمة الشرح…',
    nominateBtn: 'ترشيح',
    nominatedDone: 'تم الترشيح ✓',
    loadMore: 'عرض المزيد من الأفلام',
    catalogCredit: 'بيانات الأفلام والملصقات مقدمة من كتالوج Cinemeta الرسمي.',
  },
};
