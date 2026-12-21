/* AURA Quran — Core App Logic, Media Session API & PWA */
(function () {
  const DATA = window.AURA_DATA;
  const STORE_KEY = 'aura_quran_github_v2';

  function loadState() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch { return {}; }
  }
  const saved = loadState();

  const state = {
    surahs: [...DATA.surahs],
    reciters: [...DATA.reciters],
    currentSurah: saved.currentSurah || 1,
    currentReciterId: saved.currentReciterId || 'yasser',
    isPlaying: false,
    homeFilter: 'all',
    libTab: 'fav',
    favorites: new Set(saved.favorites || [1, 18, 19, 55, 67]),
    playlists: saved.playlists || [
      { id: 'pl_yasser', name: 'تلاوات ياسر الدوسري المفضلة', surahs: [18, 19, 12, 55, 67] },
      { id: 'pl_sleep', name: 'تلاوات قبل النوم', surahs: [67, 32, 112, 113, 114] }
    ],
    history: saved.history || [],
    queue: DATA.surahs.map((s) => s.number),
    shuffle: !!saved.shuffle,
    repeat: saved.repeat || 'all',
    autoplay: saved.autoplay !== false,
    playbackRate: saved.playbackRate || 1,
    fontSize: saved.fontSize || 23,
    eqValues: Array.isArray(saved.eqValues) && saved.eqValues.length === 10 ? saved.eqValues : [2, 3, 2, 0, 1, 2, 3, 2, 1, 0],
    eqPreset: saved.eqPreset || 'خاشع',
    bassBoost: saved.bassBoost ?? 65,
    spatialOn: saved.spatialOn !== false,
    reverbMode: saved.reverbMode || 'Arena',
    listenSeconds: saved.listenSeconds || 0,
    sleepTimerEnd: null,
    sleepEndOfSurah: false,
    ayahCache: {},
    dailySurahNum: 2,
    dailyAyahText: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ',
    dailyAyahRef: 'سورة البقرة — آية 255'
  };

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        currentSurah: state.currentSurah,
        currentReciterId: state.currentReciterId,
        favorites: [...state.favorites],
        playlists: state.playlists,
        history: state.history.slice(0, 30),
        shuffle: state.shuffle,
        repeat: state.repeat,
        autoplay: state.autoplay,
        playbackRate: state.playbackRate,
        fontSize: state.fontSize,
        eqValues: state.eqValues,
        eqPreset: state.eqPreset,
        bassBoost: state.bassBoost,
        spatialOn: state.spatialOn,
        reverbMode: state.reverbMode,
        listenSeconds: Math.floor(state.listenSeconds)
      }));
    } catch {}
  }

  const audio = document.getElementById('audioEl');
  let toastTimer = null;
  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  const pad3 = (n) => String(n).padStart(3, '0');
  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    return h > 0 ? `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}` : `${m}:${String(s).padStart(2,'0')}`;
  }
  function normalizeAr(str) {
    return (str || '').toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
  }
  const getSurah = (num) => state.surahs.find((s) => s.number === Number(num)) || state.surahs[0];
  const getReciter = (id) => state.reciters.find((r) => r.id === id) || state.reciters[0];
  function buildAudioUrl(surahNum, reciter) {
    const r = reciter || getReciter(state.currentReciterId);
    const base = r.server.endsWith('/') ? r.server : r.server + '/';
    return `${base}${pad3(surahNum)}.mp3`;
  }

  const h = new Date().getHours();
  document.getElementById('greetingText').textContent =
    h < 12 ? 'صباح النور والسكينة' : h < 18 ? 'طاب يومك بالقرآن' : 'مساء الطمأنينة والقرآن';

  /* Media Session API for Android background & locked screen controls */
  function updateMediaSession() {
    if (!('mediaSession' in navigator)) return;
    const s = getSurah(state.currentSurah);
    const r = getReciter(state.currentReciterId);
    const art = document.getElementById('brandIconImg').src;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `سورة ${s.name}`,
        artist: r.name,
        album: 'AURA القرآن الكريم',
        artwork: art ? [{ src: art, sizes: '1024x1024', type: 'image/jpeg' }] : []
      });
      navigator.mediaSession.setActionHandler('play', () => audio.play().catch(() => {}));
      navigator.mediaSession.setActionHandler('pause', () => audio.pause());
      navigator.mediaSession.setActionHandler('previoustrack', prevSurah);
      navigator.mediaSession.setActionHandler('nexttrack', nextSurah);
      navigator.mediaSession.setActionHandler('seekbackward', (d) => { audio.currentTime = Math.max(0, audio.currentTime - (d.seekOffset || 10)); });
      navigator.mediaSession.setActionHandler('seekforward', (d) => { audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + (d.seekOffset || 10)); });
      navigator.mediaSession.setActionHandler('seekto', (d) => { if (isFinite(d.seekTime)) audio.currentTime = d.seekTime; });
      navigator.mediaSession.setActionHandler('stop', () => { audio.pause(); audio.currentTime = 0; });
    } catch {}
  }

  function updatePositionState() {
    if (!('mediaSession' in navigator) || !navigator.mediaSession.setPositionState) return;
    if (!isFinite(audio.duration) || audio.duration <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: audio.duration,
        playbackRate: audio.playbackRate || 1,
        position: Math.min(audio.duration, Math.max(0, audio.currentTime))
      });
    } catch {}
  }

  function playSurah(surahNum, openPlayer = false, sourceLabel = 'القرآن الكريم') {
    state.currentSurah = Number(surahNum);
    const s = getSurah(state.currentSurah);
    const r = getReciter(state.currentReciterId);
    document.getElementById('npSourceLabel').textContent = sourceLabel;
    audio.src = buildAudioUrl(s.number, r);
    audio.playbackRate = state.playbackRate;
    audio.play().then(() => {
      state.isPlaying = true;
      updatePlayerUI();
      updateMediaSession();
    }).catch(() => {
      state.isPlaying = false;
      updatePlayerUI();
      showToast('اضغط تشغيل مرة أخرى أو تأكد من الاتصال بالإنترنت');
    });

    state.history = [{ num: s.number, reciterId: r.id, ts: Date.now() }, ...state.history.filter((x) => x.num !== s.number)].slice(0, 30);
    saveState();
    renderQuickGrid();
    renderHomeSurahs();
    updatePlayerUI();
    updateMediaSession();
    if (openPlayer) document.getElementById('nowPlayingOverlay').classList.add('open');
  }

  function togglePlay() {
    if (!audio.src) return playSurah(state.currentSurah, false);
    if (audio.paused) audio.play().catch(() => showToast('تعذر بدء التشغيل'));
    else audio.pause();
  }

  function nextSurah() {
    const q = state.queue.length ? state.queue : state.surahs.map((s) => s.number);
    if (state.shuffle) return playSurah(q[Math.floor(Math.random() * q.length)]);
    const idx = q.indexOf(state.currentSurah);
    if (idx >= 0 && idx + 1 < q.length) playSurah(q[idx + 1]);
    else if (state.repeat === 'all') playSurah(q[0]);
  }

  function prevSurah() {
    if (audio.currentTime > 4) { audio.currentTime = 0; return; }
    const q = state.queue.length ? state.queue : state.surahs.map((s) => s.number);
    const idx = q.indexOf(state.currentSurah);
    playSurah(idx > 0 ? q[idx - 1] : q[q.length - 1]);
  }

  audio.addEventListener('play', () => { state.isPlaying = true; updatePlayerUI(); updateMediaSession(); });
  audio.addEventListener('pause', () => { state.isPlaying = false; updatePlayerUI(); });
  audio.addEventListener('loadedmetadata', () => { document.getElementById('npDurTime').textContent = formatTime(audio.duration); updatePositionState(); });
  audio.addEventListener('timeupdate', () => {
    const cur = audio.currentTime || 0, dur = audio.duration || 0;
    const pct = dur > 0 ? (cur / dur) * 100 : 0;
    document.getElementById('miniProgressFill').style.width = `${pct}%`;
    document.getElementById('npCurTime').textContent = formatTime(cur);
    document.getElementById('npDurTime').textContent = formatTime(dur);
    const scrub = document.getElementById('npScrubber');
    if (document.activeElement !== scrub) scrub.value = dur > 0 ? Math.round((cur / dur) * 1000) : 0;
    updatePositionState();
  });
  audio.addEventListener('ended', () => {
    if (state.sleepEndOfSurah) {
      state.sleepEndOfSurah = false;
      updateSleepBadge();
      return showToast('انتهت السورة — مؤقت النوم');
    }
    if (state.repeat === 'one') { audio.currentTime = 0; audio.play().catch(() => {}); return; }
    if (state.autoplay) nextSurah();
  });

  setInterval(() => {
    if (state.isPlaying && !audio.paused) {
      state.listenSeconds += 1;
      if (state.listenSeconds % 10 === 0) { saveState(); renderProfileStats(); }
    }
    if (state.sleepTimerEnd && Date.now() >= state.sleepTimerEnd) {
      state.sleepTimerEnd = null;
      audio.pause();
      updateSleepBadge();
      showToast('تم إيقاف التلاوة — مؤقت النوم');
    } else if (state.sleepTimerEnd) updateSleepBadge();
  }, 1000);

  function updateSleepBadge() {
    const el = document.getElementById('sleepPillText');
    const pill = document.getElementById('openSleepBtn');
    const topBtn = document.getElementById('openSleepTopBtn');
    if (state.sleepEndOfSurah) {
      el.textContent = 'نهاية السورة'; pill.classList.add('active'); topBtn.classList.add('accent');
    } else if (state.sleepTimerEnd) {
      el.textContent = `${Math.max(0, Math.ceil((state.sleepTimerEnd - Date.now()) / 60000))} د`;
      pill.classList.add('active'); topBtn.classList.add('accent');
    } else {
      el.textContent = 'النوم'; pill.classList.remove('active'); topBtn.classList.remove('accent');
    }
  }

  function updatePlayerUI() {
    const s = getSurah(state.currentSurah);
    const r = getReciter(state.currentReciterId);
    const liked = state.favorites.has(s.number);

    document.getElementById('shellGlow').classList.toggle('playing', state.isPlaying);
    document.getElementById('miniCover').textContent = s.name;
    document.getElementById('miniTitle').textContent = `سورة ${s.name}`;
    document.getElementById('miniArtist').textContent = r.name;
    document.getElementById('npArtName').textContent = s.name;
    document.getElementById('npArtMeta').textContent = `${s.type === 'Meccan' ? 'مكية' : 'مدنية'} • ${s.ayahs} آية`;
    document.getElementById('npTitle').textContent = `سورة ${s.name}`;
    document.getElementById('npReciterName').textContent = r.name;

    const playSvg = `<polygon points="6 4 20 12 6 20 6 4"/>`;
    const pauseSvg = `<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>`;
    document.getElementById('miniPlayIcon').innerHTML = state.isPlaying ? pauseSvg : playSvg;
    document.getElementById('npPlayIcon').innerHTML = state.isPlaying ? pauseSvg : playSvg;

    const heartHtml = (isL) => isL
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="#FF3B6B" stroke="#FF3B6B" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
    document.getElementById('miniLikeBtn').innerHTML = heartHtml(liked);
    document.getElementById('npLikeBtn').innerHTML = heartHtml(liked);

    document.getElementById('npShuffleBtn').classList.toggle('active', state.shuffle);
    document.getElementById('npShuffleBtn').classList.toggle('dim', !state.shuffle);
    const repBtn = document.getElementById('npRepeatBtn');
    repBtn.classList.toggle('active', state.repeat !== 'off');
    repBtn.classList.toggle('dim', state.repeat === 'off');
    repBtn.innerHTML = `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>${state.repeat === 'one' ? '<span style="position:absolute;font-size:9px;font-weight:800;bottom:3px">1</span>' : ''}`;
  }

  function toggleFavorite(num) {
    const n = Number(num);
    if (state.favorites.has(n)) { state.favorites.delete(n); showToast('تمت الإزالة من المفضلة'); }
    else { state.favorites.add(n); showToast(`تمت إضافة سورة ${getSurah(n).name} للمفضلة`); }
    saveState(); updatePlayerUI(); renderHomeSurahs(); renderLibrary(); renderProfileStats();
  }

  function selectReciter(id) {
    state.currentReciterId = id;
    saveState(); renderRecitersRow(); renderProfileStats(); updatePlayerUI();
    showToast(`القارئ: ${getReciter(id).name}`);
    if (state.isPlaying) playSurah(state.currentSurah, false);
  }

  function renderQuickGrid() {
    const box = document.getElementById('quickGrid');
    box.innerHTML = DATA.quickPickNums.map((num, idx) => {
      const s = getSurah(num);
      const active = state.currentSurah === num && state.isPlaying;
      return `
        <button class="quick-card ${active ? 'playing' : ''}" data-play="${num}">
          <div class="quick-thumb" style="background:${DATA.reciterColors[idx % DATA.reciterColors.length]}">${s.name}</div>
          <div class="quick-info"><div class="quick-name">${s.name}</div><div class="quick-meta">${s.ayahs} آية</div></div>
        </button>`;
    }).join('');
    box.querySelectorAll('[data-play]').forEach((b) => b.addEventListener('click', () => playSurah(b.dataset.play, true)));
  }

  function renderRecitersRow() {
    const box = document.getElementById('recitersRow');
    box.innerHTML = state.reciters.slice(0, 14).map((r, i) => `
      <button class="reciter-card ${r.id === state.currentReciterId ? 'active' : ''}" data-rec="${r.id}">
        <div class="reciter-avatar" style="background:${r.color || DATA.reciterColors[i % DATA.reciterColors.length]}">${(r.short || r.name).charAt(0)}</div>
        <div class="reciter-name">${r.short || r.name}</div>
      </button>`).join('');
    box.querySelectorAll('[data-rec]').forEach((b) => b.addEventListener('click', () => selectReciter(b.dataset.rec)));
  }

  function surahRowHtml(s) {
    const playing = state.currentSurah === s.number;
    const liked = state.favorites.has(s.number);
    return `
      <div class="surah-row ${playing ? 'playing' : ''}" data-play-row="${s.number}">
        <div class="surah-num">${s.number}</div>
        <div class="surah-main">
          <div class="surah-ar">سورة ${s.name}</div>
          <div class="surah-sub"><span class="badge-type ${s.type === 'Medinan' ? 'madinah' : ''}">${s.type === 'Meccan' ? 'مكية' : 'مدنية'}</span><span>${s.ayahs} آية • ${s.en}</span></div>
        </div>
        <button class="row-icon-btn ${liked ? 'liked' : ''}" data-like-row="${s.number}" title="مفضلة">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="${liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        </button>
      </div>`;
  }

  function bindSurahRows(el) {
    el.querySelectorAll('[data-play-row]').forEach((r) => r.addEventListener('click', (e) => {
      if (e.target.closest('[data-like-row]')) return;
      playSurah(r.dataset.playRow, false);
    }));
    el.querySelectorAll('[data-like-row]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation(); toggleFavorite(b.dataset.likeRow);
    }));
  }

  function renderHomeSurahs() {
    let list = state.surahs;
    if (state.homeFilter === 'Meccan') list = list.filter((s) => s.type === 'Meccan');
    else if (state.homeFilter === 'Medinan') list = list.filter((s) => s.type === 'Medinan');
    else if (state.homeFilter === 'short') list = list.filter((s) => s.number >= 78);
    else if (state.homeFilter === 'fav') list = list.filter((s) => state.favorites.has(s.number));
    document.getElementById('surahCountLabel').textContent = `${list.length} سورة`;
    const box = document.getElementById('homeSurahList');
    box.innerHTML = list.length ? list.map(surahRowHtml).join('') : '<div class="empty-state">لا توجد سور مطابقة</div>';
    bindSurahRows(box);
  }

  function renderGenres() {
    const g = document.getElementById('genreGrid');
    g.innerHTML = DATA.collections.map((c, i) => `
      <button class="genre-tile" style="background:${c.bg}" data-col="${i}">
        <div class="genre-tile-title">${c.title}</div>
        <div class="genre-tile-sub">${c.sub}</div>
      </button>`).join('');
    g.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => {
      const col = DATA.collections[b.dataset.col];
      if (col.reciterId) state.currentReciterId = col.reciterId;
      state.queue = [...col.surahs];
      playSurah(col.surahs[0], true, col.title);
      renderRecitersRow();
      showToast(`تم تشغيل: ${col.title}`);
    }));
  }

  function runSearch(q) {
    const query = (q || '').trim();
    const norm = normalizeAr(query);
    document.getElementById('searchClearBtn').classList.toggle('visible', query.length > 0);
    document.getElementById('searchBrowseSection').style.display = query ? 'none' : 'block';
    document.getElementById('searchResultsSection').style.display = query ? 'block' : 'none';
    if (!query) return;

    const rHits = state.reciters.filter((r) => normalizeAr(r.name).includes(norm));
    const sHits = state.surahs.filter((s) => normalizeAr(s.name).includes(norm) || s.en.toLowerCase().includes(query.toLowerCase()) || String(s.number) === query);

    const recOut = document.getElementById('searchRecitersOut');
    recOut.style.display = rHits.length ? 'flex' : 'none';
    recOut.innerHTML = rHits.slice(0, 10).map((r, i) => `
      <button class="reciter-card ${r.id === state.currentReciterId ? 'active' : ''}" data-srec="${r.id}">
        <div class="reciter-avatar" style="background:${r.color || DATA.reciterColors[i % DATA.reciterColors.length]}">${(r.short || r.name).charAt(0)}</div>
        <div class="reciter-name">${r.short || r.name}</div>
      </button>`).join('');
    recOut.querySelectorAll('[data-srec]').forEach((b) => b.addEventListener('click', () => selectReciter(b.dataset.srec)));

    const surOut = document.getElementById('searchSurahsOut');
    surOut.innerHTML = sHits.length ? sHits.map(surahRowHtml).join('') : `<div class="empty-state">لا توجد نتائج مطابقة لـ "${query}"</div>`;
    bindSurahRows(surOut);
  }

  function renderLibrary() {
    const box = document.getElementById('libraryContent');
    if (state.libTab === 'fav') {
      const favs = state.surahs.filter((s) => state.favorites.has(s.number));
      box.innerHTML = `
        <button class="pinned-liked" id="playAllFavsBtn">
          <div class="pinned-left">
            <div class="pinned-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="#fff"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg></div>
            <div><div style="font-size:17px;font-weight:800">السور المفضلة</div><div style="font-size:12px;opacity:0.9">${favs.length} سورة محفوظة</div></div>
          </div>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="#fff"><polygon points="6 4 20 12 6 20 6 4"/></svg>
        </button>
        <div class="surah-list" id="favListWrap">${favs.length ? favs.map(surahRowHtml).join('') : '<div class="empty-state">لا توجد سور مفضلة بعد</div>'}</div>`;
      const pa = document.getElementById('playAllFavsBtn');
      if (pa && favs.length) pa.addEventListener('click', () => { state.queue = favs.map((s) => s.number); playSurah(favs[0].number, true, 'السور المفضلة'); });
      bindSurahRows(document.getElementById('favListWrap'));
    } else if (state.libTab === 'playlists') {
      box.innerHTML = state.playlists.length ? state.playlists.map((pl) => `
        <div class="playlist-card" data-open-pl="${pl.id}">
          <div class="playlist-cover">♪</div>
          <div style="flex:1;min-width:0"><div style="font-size:15px;font-weight:700">${pl.name}</div><div style="font-size:11.5px;color:var(--text-dim)">${pl.surahs.length} سورة</div></div>
          <button class="row-icon-btn" data-del-pl="${pl.id}">✕</button>
        </div>`).join('') : '<div class="empty-state">اضغط + لإنشاء أول قائمة تشغيل</div>';
      box.querySelectorAll('[data-open-pl]').forEach((el) => el.addEventListener('click', (e) => {
        if (e.target.closest('[data-del-pl]')) return;
        const pl = state.playlists.find((p) => p.id === el.dataset.openPl);
        if (pl && pl.surahs.length) { state.queue = [...pl.surahs]; playSurah(pl.surahs[0], true, pl.name); }
      }));
      box.querySelectorAll('[data-del-pl]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation(); state.playlists = state.playlists.filter((p) => p.id !== b.dataset.delPl);
        saveState(); renderLibrary(); renderProfileStats(); showToast('تم حذف القائمة');
      }));
    } else if (state.libTab === 'reciters') {
      box.innerHTML = `<div class="surah-list">${state.reciters.slice(0, 50).map((r, i) => `
        <div class="surah-row ${r.id === state.currentReciterId ? 'playing' : ''}" data-lrec="${r.id}">
          <div class="reciter-avatar" style="width:40px;height:40px;font-size:15px;background:${r.color || DATA.reciterColors[i % DATA.reciterColors.length]}">${(r.short || r.name).charAt(0)}</div>
          <div class="surah-main"><div class="surah-ar">${r.name}</div><div class="surah-sub">114 سورة كاملة</div></div>
        </div>`).join('')}</div>`;
      box.querySelectorAll('[data-lrec]').forEach((el) => el.addEventListener('click', () => selectReciter(el.dataset.lrec)));
    } else {
      const items = state.history.map((x) => getSurah(x.num));
      box.innerHTML = `<div class="surah-list" id="histListWrap">${items.length ? items.map(surahRowHtml).join('') : '<div class="empty-state">سجل الاستماع فارغ</div>'}</div>`;
      bindSurahRows(document.getElementById('histListWrap'));
    }
  }

  function renderProfileStats() {
    document.getElementById('statMinutesHero').textContent = `${Math.floor(state.listenSeconds / 60)} دقيقة`;
    document.getElementById('statReciter').textContent = getReciter(state.currentReciterId).short || getReciter(state.currentReciterId).name;
    document.getElementById('statFavCount').textContent = state.favorites.size;
    document.getElementById('statPlCount').textContent = state.playlists.length;
    document.getElementById('statSpeed').textContent = `${state.playbackRate.toFixed(1)}x`;
  }

  function openSheet(title, html) {
    document.getElementById('sheetTitle').textContent = title;
    document.getElementById('sheetBody').innerHTML = html;
    document.getElementById('sheetMask').classList.add('open');
  }
  const closeSheet = () => document.getElementById('sheetMask').classList.remove('open');

  /* 10-Band EQ Sheet matching generated photo */
  function openEqSheet() {
    const presetsHtml = Object.keys(DATA.eqPresets).map((n) => `<button class="chip ${state.eqPreset === n ? 'active' : ''}" data-eqp="${n}">${n}</button>`).join('');
    const slidersHtml = DATA.eqBands.map((f, i) => `
      <div class="eq-band">
        <input type="range" min="-6" max="6" step="1" value="${state.eqValues[i]}" data-eqi="${i}" />
        <div class="eq-freq">${f >= 1000 ? (f/1000)+'k' : f}</div>
      </div>`).join('');
    const speedsHtml = [0.75, 1, 1.25, 1.5, 2].map((sp) => `<button class="chip ${state.playbackRate === sp ? 'active' : ''}" data-spd="${sp}">${sp}x</button>`).join('');

    openSheet('Sound & EQ — الإكولايزر', `
      <div class="chips-row">${presetsHtml}</div>
      <div class="eq-canvas-box"><canvas id="eqCanvas" width="380" height="86" style="width:100%;height:86px;display:block"></canvas></div>
      <div class="eq-sliders">${slidersHtml}</div>
      <div class="eq-dials">
        <div class="dial-card" id="dialBass"><div class="dial-ring"><span>${state.bassBoost}%</span></div><div class="dial-label">BASS BOOST</div></div>
        <div class="dial-card" id="dialSpatial"><div class="dial-ring violet"><span>${state.spatialOn ? '360°' : 'OFF'}</span></div><div class="dial-label">SPATIAL</div></div>
        <div class="dial-card" id="dialReverb"><div class="dial-ring cyan"><span>${state.reverbMode}</span></div><div class="dial-label">REVERB</div></div>
      </div>
      <div style="font-size:13px;font-weight:700;margin-bottom:8px">سرعة التلاوة</div>
      <div class="chips-row">${speedsHtml}</div>
    `);
    drawEqCurve();

    document.querySelectorAll('[data-eqp]').forEach((b) => b.addEventListener('click', () => {
      state.eqPreset = b.dataset.eqp; state.eqValues = [...DATA.eqPresets[state.eqPreset]]; saveState(); openEqSheet();
    }));
    document.querySelectorAll('[data-eqi]').forEach((inp) => inp.addEventListener('input', () => {
      state.eqValues[Number(inp.dataset.eqi)] = Number(inp.value); state.eqPreset = 'مخصص'; drawEqCurve(); saveState();
    }));
    document.querySelectorAll('[data-spd]').forEach((b) => b.addEventListener('click', () => {
      state.playbackRate = Number(b.dataset.spd); audio.playbackRate = state.playbackRate;
      saveState(); renderProfileStats(); showToast(`السرعة: ${state.playbackRate}x`); openEqSheet();
    }));
    document.getElementById('dialBass').addEventListener('click', () => { state.bassBoost = state.bassBoost >= 100 ? 0 : state.bassBoost + 20; saveState(); openEqSheet(); });
    document.getElementById('dialSpatial').addEventListener('click', () => { state.spatialOn = !state.spatialOn; saveState(); openEqSheet(); });
    document.getElementById('dialReverb').addEventListener('click', () => {
      const modes = ['Off', 'Room', 'Hall', 'Arena'];
      state.reverbMode = modes[(modes.indexOf(state.reverbMode) + 1) % modes.length];
      saveState(); openEqSheet();
    });
  }

  function drawEqCurve() {
    const c = document.getElementById('eqCanvas');
    if (!c) return;
    const ctx = c.getContext('2d'), w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    for (let y = 16; y < h; y += 22) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    const pts = state.eqValues.map((v, i) => ({ x: 16 + (i * (w - 32)) / (state.eqValues.length - 1), y: h / 2 - (v / 6) * (h * 0.36) }));
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#FF3B6B'); g.addColorStop(0.55, '#C044FF'); g.addColorStop(1, '#14B8A6');
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < pts.length - 1; i++) {
      const cx = (pts[i].x + pts[i+1].x) / 2;
      ctx.bezierCurveTo(cx, pts[i].y, cx, pts[i+1].y, pts[i+1].x, pts[i+1].y);
    }
    ctx.strokeStyle = g; ctx.lineWidth = 3.5; ctx.stroke();
  }

  function openSleepSheet() {
    const opts = [['إلغاء المؤقت',0],['5 دقائق',5],['15 دقيقة',15],['30 دقيقة',30],['45 دقيقة',45],['60 دقيقة',60],['نهاية السورة الحالية',-1]];
    openSheet('مؤقت النوم', opts.map(([label, min]) => `
      <button class="surah-row" style="width:100%;margin-bottom:8px;justify-content:space-between" data-sleep="${min}">
        <span style="font-size:15px;font-weight:700">${label}</span><span style="color:var(--coral-soft)">${min===0?'✕':'☾'}</span>
      </button>`).join(''));
    document.querySelectorAll('[data-sleep]').forEach((b) => b.addEventListener('click', () => {
      const m = Number(b.dataset.sleep);
      state.sleepTimerEnd = null; state.sleepEndOfSurah = false;
      if (m === -1) { state.sleepEndOfSurah = true; showToast('سيتوقف بنهاية السورة'); }
      else if (m > 0) { state.sleepTimerEnd = Date.now() + m * 60000; showToast(`مؤقت النوم: ${m} دقيقة`); }
      else showToast('تم إلغاء المؤقت');
      updateSleepBadge(); closeSheet();
    }));
  }

  function openQueueSheet() {
    const idx = state.queue.indexOf(state.currentSurah);
    const up = state.queue.slice(idx >= 0 ? idx + 1 : 0, (idx >= 0 ? idx + 1 : 0) + 25);
    openSheet('قائمة الانتظار', `
      <div class="chips-row">
        <button class="chip ${state.autoplay?'active':''}" id="qAutoBtn">تشغيل تلقائي</button>
        <button class="chip ${state.shuffle?'active':''}" id="qShufBtn">خلط عشوائي</button>
        <button class="chip" id="qResetBtn">ترتيب المصحف</button>
      </div>
      ${up.map((num, pos) => `<div class="surah-row" data-qp="${num}"><div class="surah-num">${pos+1}</div><div class="surah-main"><div class="surah-ar">سورة ${getSurah(num).name}</div></div><button class="row-icon-btn" data-qd="${num}">✕</button></div>`).join('') || '<div class="empty-state">نهاية القائمة</div>'}
    `);
    document.getElementById('qAutoBtn').addEventListener('click', () => { state.autoplay = !state.autoplay; saveState(); openQueueSheet(); });
    document.getElementById('qShufBtn').addEventListener('click', () => { state.shuffle = !state.shuffle; saveState(); updatePlayerUI(); openQueueSheet(); });
    document.getElementById('qResetBtn').addEventListener('click', () => { state.queue = state.surahs.map((s) => s.number); openQueueSheet(); });
    document.querySelectorAll('[data-qp]').forEach((el) => el.addEventListener('click', (e) => { if (e.target.closest('[data-qd]')) return; playSurah(el.dataset.qp); closeSheet(); }));
    document.querySelectorAll('[data-qd]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); state.queue = state.queue.filter((x) => x !== Number(b.dataset.qd)); openQueueSheet(); }));
  }

  function openRecitersSheet() {
    openSheet(`اختيار القارئ (${state.reciters.length})`, `
      <input id="recModalSearch" class="search-input" style="padding:10px 14px;margin-bottom:10px" type="text" placeholder="ابحث باسم القارئ..." />
      <div id="recModalList"></div>
    `);
    const draw = (f = '') => {
      const n = normalizeAr(f);
      const wrap = document.getElementById('recModalList');
      wrap.innerHTML = state.reciters.filter((r) => !n || normalizeAr(r.name).includes(n)).slice(0, 60).map((r, i) => `
        <div class="surah-row ${r.id === state.currentReciterId ? 'playing' : ''}" data-pr="${r.id}">
          <div class="reciter-avatar" style="width:40px;height:40px;font-size:15px;background:${r.color || DATA.reciterColors[i % DATA.reciterColors.length]}">${(r.short || r.name).charAt(0)}</div>
          <div class="surah-main"><div class="surah-ar">${r.name}</div><div class="surah-sub">114 سورة كاملة</div></div>
        </div>`).join('');
      wrap.querySelectorAll('[data-pr]').forEach((el) => el.addEventListener('click', () => { selectReciter(el.dataset.pr); closeSheet(); }));
    };
    draw();
    document.getElementById('recModalSearch').addEventListener('input', (e) => draw(e.target.value));
  }

  function openNewPlaylistSheet(addNum = null) {
    openSheet(addNum ? `إضافة سورة ${getSurah(addNum).name}` : 'قائمة تشغيل جديدة', `
      <input id="newPlName" class="search-input" style="padding:12px 16px;margin-bottom:10px" type="text" placeholder="اسم القائمة..." />
      <button id="createPlBtn" class="primary-btn" style="margin-bottom:14px">إنشاء القائمة</button>
      ${addNum ? state.playlists.map((pl) => `<button class="playlist-card" style="width:100%" data-ap="${pl.id}"><div class="playlist-cover">+</div><div>${pl.name} (${pl.surahs.length})</div></button>`).join('') : ''}
    `);
    document.getElementById('createPlBtn').addEventListener('click', () => {
      const name = document.getElementById('newPlName').value.trim();
      if (!name) return showToast('اكتب اسم القائمة');
      state.playlists.unshift({ id: 'pl_' + Date.now(), name, surahs: addNum ? [Number(addNum)] : [] });
      saveState(); renderLibrary(); renderProfileStats(); showToast(`تم إنشاء "${name}"`); closeSheet();
    });
    document.querySelectorAll('[data-ap]').forEach((b) => b.addEventListener('click', () => {
      const pl = state.playlists.find((p) => p.id === b.dataset.ap);
      if (pl && !pl.surahs.includes(Number(addNum))) { pl.surahs.push(Number(addNum)); saveState(); renderLibrary(); }
      showToast(`تمت الإضافة إلى "${pl.name}"`); closeSheet();
    }));
  }

  async function openQuranText() {
    const s = getSurah(state.currentSurah);
    document.getElementById('textSurahTitle').textContent = `سورة ${s.name}`;
    document.getElementById('textOverlay').classList.add('open');
    const box = document.getElementById('ayahsContainer');
    if (state.ayahCache[s.number]) return renderAyahs(state.ayahCache[s.number]);
    box.innerHTML = '<div class="empty-state"><div class="loading-spinner" style="margin:0 auto 10px"></div>جاري تحميل الآيات...</div>';
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/surah/${s.number}/quran-uthmani`);
      const json = await res.json();
      state.ayahCache[s.number] = json?.data?.ayahs || [];
      renderAyahs(state.ayahCache[s.number]);
    } catch { box.innerHTML = '<div class="empty-state">تعذر تحميل النص — تحقق من الاتصال</div>'; }
  }

  function renderAyahs(ayahs) {
    const box = document.getElementById('ayahsContainer');
    box.innerHTML = ayahs.map((a) => `<div class="ayah-item" style="font-size:${state.fontSize}px">${a.text} <span class="ayah-badge">${a.numberInSurah}</span></div>`).join('');
    box.querySelectorAll('.ayah-item').forEach((el) => el.addEventListener('click', () => { copyText(el.textContent.trim()); showToast('تم نسخ الآية'); }));
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch {} document.body.removeChild(ta);
  }

  async function fetchLiveMetadata() {
    try {
      const r = await fetch('https://www.mp3quran.net/api/v3/reciters?language=ar');
      if (r.ok) {
        const j = await r.json();
        const extra = [];
        (j.reciters || []).forEach((rec, i) => {
          const m = (rec.moshaf || []).find((x) => x.surah_total === 114 && x.server);
          if (m) extra.push({
            id: 'mp3_' + rec.id, name: rec.name, short: rec.name.split(' ').slice(0, 2).join(' '),
            server: m.server.replace(/^http:\/\//i, 'https://'),
            color: DATA.reciterColors[i % DATA.reciterColors.length]
          });
        });
        if (extra.length > 5) {
          const seen = new Set(DATA.reciters.map((x) => x.server));
          state.reciters = [...DATA.reciters, ...extra.filter((x) => !seen.has(x.server))];
          renderRecitersRow();
        }
      }
    } catch {}
  }

  async function fetchRandomVerse() {
    try {
      const res = await fetch('https://api.alquran.cloud/v1/ayah/random/quran-uthmani');
      const j = await res.json();
      const a = j.data;
      if (a && a.text) {
        state.dailySurahNum = a.surah.number;
        state.dailyAyahText = a.text;
        state.dailyAyahRef = `${a.surah.name} — آية ${a.numberInSurah}`;
        document.getElementById('dailyVerseText').textContent = a.text;
        document.getElementById('dailyVerseRef').textContent = state.dailyAyahRef;
      }
    } catch { showToast('تعذر جلب آية جديدة الآن'); }
  }

  /* Bind Events */
  document.querySelectorAll('.nav-btn').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    document.getElementById(`view-${b.dataset.view}`).classList.add('active');
    document.querySelectorAll('.nav-btn').forEach((n) => n.classList.toggle('active', n === b));
    if (b.dataset.view === 'library') renderLibrary();
    if (b.dataset.view === 'profile') renderProfileStats();
  }));
  document.querySelectorAll('#homeFilterChips .chip').forEach((c) => c.addEventListener('click', () => {
    document.querySelectorAll('#homeFilterChips .chip').forEach((x) => x.classList.remove('active'));
    c.classList.add('active'); state.homeFilter = c.dataset.filter; renderHomeSurahs();
  }));
  document.querySelectorAll('#libFilterChips .chip').forEach((c) => c.addEventListener('click', () => {
    document.querySelectorAll('#libFilterChips .chip').forEach((x) => x.classList.remove('active'));
    c.classList.add('active'); state.libTab = c.dataset.tab; renderLibrary();
  }));

  document.getElementById('yasserHeroBtn').addEventListener('click', () => {
    state.currentReciterId = 'yasser';
    renderRecitersRow();
    playSurah(state.currentSurah || 18, true, 'الشيخ ياسر الدوسري');
  });
  document.getElementById('searchInput').addEventListener('input', (e) => runSearch(e.target.value));
  document.getElementById('searchClearBtn').addEventListener('click', () => { document.getElementById('searchInput').value = ''; runSearch(''); });
  document.getElementById('miniPlayer').addEventListener('click', (e) => {
    if (e.target.closest('#miniPlayBtn') || e.target.closest('#miniLikeBtn')) return;
    document.getElementById('nowPlayingOverlay').classList.add('open');
  });
  document.getElementById('miniPlayBtn').addEventListener('click', (e) => { e.stopPropagation(); togglePlay(); });
  document.getElementById('miniLikeBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleFavorite(state.currentSurah); });
  document.getElementById('closeNpBtn').addEventListener('click', () => document.getElementById('nowPlayingOverlay').classList.remove('open'));
  document.getElementById('npPlayBtn').addEventListener('click', togglePlay);
  document.getElementById('npNextBtn').addEventListener('click', nextSurah);
  document.getElementById('npPrevBtn').addEventListener('click', prevSurah);
  document.getElementById('npLikeBtn').addEventListener('click', () => toggleFavorite(state.currentSurah));
  document.getElementById('npReciterBtn').addEventListener('click', openRecitersSheet);
  document.getElementById('statReciterCard').addEventListener('click', openRecitersSheet);
  document.getElementById('npAddToPlBtn').addEventListener('click', () => openNewPlaylistSheet(state.currentSurah));
  document.getElementById('npShuffleBtn').addEventListener('click', () => { state.shuffle = !state.shuffle; saveState(); updatePlayerUI(); });
  document.getElementById('npRepeatBtn').addEventListener('click', () => {
    state.repeat = state.repeat === 'all' ? 'one' : state.repeat === 'one' ? 'off' : 'all'; saveState(); updatePlayerUI();
  });
  document.getElementById('npScrubber').addEventListener('input', (e) => {
    if (isFinite(audio.duration) && audio.duration > 0) audio.currentTime = (Number(e.target.value) / 1000) * audio.duration;
  });
  document.getElementById('openTextBtn').addEventListener('click', openQuranText);
  document.getElementById('closeTextBtn').addEventListener('click', () => document.getElementById('textOverlay').classList.remove('open'));
  document.getElementById('fontIncBtn').addEventListener('click', () => { state.fontSize = Math.min(34, state.fontSize + 2); document.querySelectorAll('.ayah-item').forEach((el) => el.style.fontSize = `${state.fontSize}px`); saveState(); });
  document.getElementById('fontDecBtn').addEventListener('click', () => { state.fontSize = Math.max(16, state.fontSize - 2); document.querySelectorAll('.ayah-item').forEach((el) => el.style.fontSize = `${state.fontSize}px`); saveState(); });
  document.getElementById('openEqBtn').addEventListener('click', openEqSheet);
  document.getElementById('openEqTopBtn').addEventListener('click', openEqSheet);
  document.getElementById('profileEqBtn').addEventListener('click', openEqSheet);
  document.getElementById('openSleepBtn').addEventListener('click', openSleepSheet);
  document.getElementById('openSleepTopBtn').addEventListener('click', openSleepSheet);
  document.getElementById('openQueueBtn').addEventListener('click', openQueueSheet);
  document.getElementById('seeAllRecitersBtn').addEventListener('click', openRecitersSheet);
  document.getElementById('newPlaylistBtn').addEventListener('click', () => openNewPlaylistSheet(null));
  document.getElementById('refreshVerseBtn').addEventListener('click', fetchRandomVerse);
  document.getElementById('copyVerseBtn').addEventListener('click', () => { copyText(`${state.dailyAyahText} (${state.dailyAyahRef})`); showToast('تم نسخ الآية'); });
  document.getElementById('playVerseSurahBtn').addEventListener('click', () => playSurah(state.dailySurahNum, true, 'آية اليوم'));
  document.getElementById('closeSheetBtn').addEventListener('click', closeSheet);
  document.getElementById('sheetMask').addEventListener('click', (e) => { if (e.target.id === 'sheetMask') closeSheet(); });

  /* Register PWA Service Worker when hosted on HTTPS / GitHub Pages */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  /* Init */
  renderQuickGrid();
  renderRecitersRow();
  renderHomeSurahs();
  renderGenres();
  renderProfileStats();
  updatePlayerUI();
  updateSleepBadge();
  fetchLiveMetadata();
})();
