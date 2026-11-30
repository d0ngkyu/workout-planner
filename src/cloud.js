// 기록 자동 백업: 플래너와 같은 Firebase 프로젝트·계정을 쓴다.
// 저장 위치 users/{uid}/meta/workout  (플래너 보안 규칙이 본인만 읽고 쓰도록 허용하는 경로)
// 설정값은 공개되어도 되는 클라이언트 식별자이고, 데이터 보호는 Firestore 규칙이 담당한다.
export const firebaseConfig = {
  apiKey: 'AIzaSyCJrI5VCEH9hGHMl7iy7sQ9eC3-7SPCyzM',
  authDomain: 'my-planner-eb2d3.firebaseapp.com',
  projectId: 'my-planner-eb2d3',
  storageBucket: 'my-planner-eb2d3.firebasestorage.app',
  messagingSenderId: '460641523965',
  appId: '1:460641523965:web:1a8e17d13de71c0a384694',
};
const CDN = 'https://www.gstatic.com/firebasejs/10.12.5';
const MAX = 900 * 1024;

export function createCloud({ getState, onStatus, onRemoteNewer }) {
  let fb = null, user = null, timer = null, lastPush = Number(localStorage.getItem('wp:lastPush') || 0);

  async function load() {
    if (fb) return fb;
    const [app, auth, fs] = await Promise.all([import(`${CDN}/firebase-app.js`), import(`${CDN}/firebase-auth.js`), import(`${CDN}/firebase-firestore.js`)]);
    const a = app.getApps().length ? app.getApp() : app.initializeApp(firebaseConfig);
    fb = { auth, fs, au: auth.getAuth(a), db: fs.getFirestore(a) };
    return fb;
  }
  const ref = () => fb.fs.doc(fb.db, 'users', user.uid, 'meta', 'workout');
  const status = (extra = {}) => onStatus({ user: user ? user.email : null, lastPush, ...extra });

  async function start() {
    if (!localStorage.getItem('wp:cloud')) { status({ state: 'off' }); return; }
    try {
      const { auth, au } = await load();
      auth.onAuthStateChanged(au, async (u) => {
        user = u;
        if (!u) return status({ state: 'signedOut' });
        status({ state: 'checking' });
        try {
          const snap = await fb.fs.getDoc(ref());
          const local = getState();
          if (snap.exists()) {
            const r = snap.data();
            if ((r.updatedAt || 0) > (local.updatedAt || 0)) { onRemoteNewer(JSON.parse(r.json), r.updatedAt); return status({ state: 'ok' }); }
          }
          await push(true);
        } catch (e) { status({ state: 'error', message: errText(e) }); }
      });
    } catch (e) { status({ state: 'error', message: '인터넷 연결을 확인해 주세요' }); }
  }

  async function push(now = false) {
    if (!user) return;
    clearTimeout(timer);
    const go = async () => {
      try {
        const st = getState(), json = JSON.stringify(st);
        if (json.length > MAX) return status({ state: 'error', message: '기록이 너무 커서 백업할 수 없어요. 백업 파일로 저장해 주세요.' });
        await fb.fs.setDoc(ref(), { json, updatedAt: st.updatedAt || Date.now(), device: navigator.userAgent.slice(0, 80) });
        lastPush = Date.now(); localStorage.setItem('wp:lastPush', String(lastPush));
        status({ state: 'ok' });
      } catch (e) { status({ state: 'error', message: errText(e) }); }
    };
    if (now) return go();
    timer = setTimeout(go, 3000);
  }

  async function signIn(email, password, register = false) {
    localStorage.setItem('wp:cloud', '1');
    const { auth, au } = await load();
    if (!user) start();
    return register ? auth.createUserWithEmailAndPassword(au, email, password) : auth.signInWithEmailAndPassword(au, email, password);
  }
  async function signOut() { const { auth, au } = await load(); localStorage.removeItem('wp:cloud'); await auth.signOut(au); status({ state: 'off' }); }
  async function reset(email) { const { auth, au } = await load(); return auth.sendPasswordResetEmail(au, email); }

  return { start, push, signIn, signOut, reset, get user() { return user; } };
}

export function errText(e) {
  const c = String(e?.code || e?.message || '');
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return '이메일이나 비밀번호가 맞지 않아요';
  if (c.includes('email-already-in-use')) return '이미 가입된 이메일이에요. 로그인을 눌러 주세요';
  if (c.includes('weak-password')) return '비밀번호는 6자 이상이어야 해요';
  if (c.includes('invalid-email')) return '이메일 형식을 확인해 주세요';
  if (c.includes('permission-denied')) return '저장 권한이 없어요 (보안 규칙 확인 필요)';
  if (c.includes('network') || c.includes('unavailable')) return '인터넷 연결을 확인해 주세요';
  return '잠시 후 다시 시도해 주세요';
}
