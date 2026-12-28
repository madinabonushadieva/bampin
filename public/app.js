"use strict";
const fmtDur = (sec) => {
    const s = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
    return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;
};
const pickAudioMime = () => {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function')
        return '';
    const candidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4;codecs=mp4a.40.2',
        'audio/mp4',
    ];
    return candidates.find(t => MediaRecorder.isTypeSupported(t)) ?? '';
};
let activeVoiceStop = null;
const PLAY_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
const PAUSE_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
const REPLY_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg>';
const TRASH_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>';
const buildVoicePlayer = (src, knownDur) => {
    const box = document.createElement('div');
    box.className = 'voice-player';
    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'voice-btn';
    playBtn.setAttribute('aria-label', 'O‘ynatish');
    playBtn.innerHTML = PLAY_ICON;
    const mid = document.createElement('div');
    mid.className = 'voice-mid';
    const track = document.createElement('div');
    track.className = 'voice-track';
    track.tabIndex = 0;
    track.setAttribute('role', 'slider');
    track.setAttribute('aria-label', 'Ovozli xabar jarayoni');
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    track.setAttribute('aria-valuenow', '0');
    const fill = document.createElement('div');
    fill.className = 'voice-fill';
    track.append(fill);
    const durEl = document.createElement('small');
    durEl.className = 'voice-dur';
    durEl.textContent = fmtDur(knownDur);
    mid.append(track, durEl);
    const audio = new Audio(src);
    audio.preload = 'metadata';
    const resetBtn = () => {
        playBtn.innerHTML = PLAY_ICON;
        playBtn.setAttribute('aria-label', 'O‘ynatish');
        box.classList.remove('playing');
    };
    const stopThis = () => {
        audio.pause();
        resetBtn();
    };
    const totalDur = () => (Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : knownDur);
    audio.addEventListener('loadedmetadata', () => {
        if (!audio.paused)
            return;
        const d = totalDur();
        if (d > 0)
            durEl.textContent = fmtDur(d);
    });
    audio.addEventListener('timeupdate', () => {
        const d = totalDur();
        const pct = d > 0 ? Math.min(100, (audio.currentTime / d) * 100) : 0;
        fill.style.width = `${pct}%`;
        track.setAttribute('aria-valuenow', String(Math.round(pct)));
        durEl.textContent = `${fmtDur(audio.currentTime)} / ${fmtDur(d)}`;
    });
    audio.addEventListener('ended', () => {
        audio.currentTime = 0;
        fill.style.width = '0%';
        durEl.textContent = fmtDur(totalDur());
        resetBtn();
        if (activeVoiceStop === stopThis)
            activeVoiceStop = null;
    });
    playBtn.onclick = () => {
        if (audio.paused) {
            if (activeVoiceStop && activeVoiceStop !== stopThis)
                activeVoiceStop();
            activeVoiceStop = stopThis;
            void audio.play().then(() => {
                playBtn.innerHTML = PAUSE_ICON;
                playBtn.setAttribute('aria-label', 'To‘xtatish');
                box.classList.add('playing');
            }).catch(() => {
                resetBtn();
                showToast('Ovozli xabarni ochib bo‘lmadi', 'error');
            });
        }
        else {
            stopThis();
            if (activeVoiceStop === stopThis)
                activeVoiceStop = null;
        }
    };
    track.onclick = e => {
        const rect = track.getBoundingClientRect();
        const d = totalDur();
        if (rect.width <= 0 || d <= 0)
            return;
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        audio.currentTime = ratio * d;
        fill.style.width = `${ratio * 100}%`;
    };
    track.onkeydown = e => {
        const d = totalDur();
        if (d <= 0)
            return;
        if (e.key === 'ArrowRight')
            audio.currentTime = Math.min(d, audio.currentTime + 5);
        if (e.key === 'ArrowLeft')
            audio.currentTime = Math.max(0, audio.currentTime - 5);
    };
    box.append(playBtn, mid);
    return box;
};
const STICKERS = [
    { id: 'pingvin-salom', src: 'img/pingvin.png', caption: 'Salom!', anim: 'wave' },
    { id: 'pingvin-sogindim', src: 'img/pingvin.png', caption: 'Sog‘indim 🥺', anim: 'pulse' },
    { id: 'pingvin-quchoq', src: 'img/pingvin.png', caption: 'Quchoq! 🤗', anim: 'bounce' },
    { id: 'bembi-salom', src: 'img/bembi.png', caption: 'Yaxshimisiz?', anim: 'wave' },
    { id: 'bembi-sevgi', src: 'img/bembi.png', caption: 'Sevaman ❤️', anim: 'heartbeat' },
    { id: 'bembi-rahmat', src: 'img/bembi.png', caption: 'Rahmat ✨', anim: 'float' },
    { id: 'bembi-xursand', src: 'img/bembi.png', caption: 'Hihihi 😊', anim: 'bounce' },
    { id: 'logo-bampin', src: 'img/logo.png', caption: 'Biz ikkimiz 💕', anim: 'heartbeat' },
    { id: 'logo-shirin', src: 'img/logo.png', caption: 'Yoningdaman', anim: 'float' },
];
const STICKER_MAP = Object.fromEntries(STICKERS.map(s => [s.id, s]));
const $ = (id) => document.getElementById(id);
const input = (id) => $(id);
const UZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
const pad2 = (n) => String(n).padStart(2, '0');
const fmtMoodDay = (iso) => {
    const sep = fmtDateSep(iso);
    if (sep === 'Bugun')
        return 'bugun';
    if (sep === 'Kecha')
        return 'kecha';
    return sep;
};
const fmtTime = (iso) => {
    const d = iso ? new Date(iso) : new Date();
    if (Number.isNaN(d.getTime()))
        return '';
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};
const dateKey = (iso) => {
    const d = iso ? new Date(iso) : new Date();
    if (Number.isNaN(d.getTime()))
        return '';
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
const fmtDateSep = (iso) => {
    const d = iso ? new Date(iso) : new Date();
    if (Number.isNaN(d.getTime()))
        return '';
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const target = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diff = Math.round((today - target) / 864e5);
    if (diff === 0)
        return 'Bugun';
    if (diff === 1)
        return 'Kecha';
    const base = `${d.getDate()}-${UZ_MONTHS[d.getMonth()]}`;
    return d.getFullYear() === now.getFullYear() ? base : `${base} ${d.getFullYear()}`;
};
let role = 'pingvin';
// public/img/pingvin.png va bembi.png qo'yilsa, chizma o'rniga o'shalar chiqadi
for (const name of ['pingvin', 'bembi']) {
    const img = new Image();
    img.onload = () => document.querySelectorAll(`img.pet.${name}`).forEach(el => { el.src = img.src; });
    img.src = `img/${name}.png`;
}
const picks = document.querySelectorAll('[data-role]');
function pick(next) {
    role = next;
    picks.forEach(x => x.classList.toggle('on', x.dataset.role === next));
    input('answer').placeholder = next === 'bembi' ? 'Pingvinchangiz sizni nima deb chaqiradi?' : 'Bembingiz sizni nima deb chaqiradi?';
}
picks.forEach(b => b.onclick = () => pick(b.dataset.role));
pick('bembi');
let toastTimer = null;
function showToast(text, kind = 'info') {
    const el = document.getElementById('toast');
    if (!el)
        return;
    el.textContent = text;
    el.className = `toast ${kind}`;
    el.hidden = false;
    if (toastTimer !== null)
        clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { el.hidden = true; }, 2800);
}
const SESSION_KEY = 'bampin_session';
const readSession = () => {
    try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (!raw)
            return null;
        const parsed = JSON.parse(raw);
        if ((parsed.role !== 'pingvin' && parsed.role !== 'bembi') || typeof parsed.token !== 'string' || !parsed.token) {
            localStorage.removeItem(SESSION_KEY);
            return null;
        }
        const exp = Number(parsed.token.split('.')[1] ?? parsed.expiresAt ?? 0);
        if (!Number.isFinite(exp) || Date.now() >= exp) {
            localStorage.removeItem(SESSION_KEY);
            return null;
        }
        return { token: parsed.token, role: parsed.role, expiresAt: exp };
    }
    catch {
        localStorage.removeItem(SESSION_KEY);
        return null;
    }
};
const saveSession = (token, r, expiresAt) => {
    try {
        const exp = Number.isFinite(expiresAt) ? Number(expiresAt) : Number(token.split('.')[1] ?? Date.now() + 30 * 864e5);
        const data = { token, role: r, expiresAt: exp };
        localStorage.setItem(SESSION_KEY, JSON.stringify(data));
    }
    catch { /* storage unavailable */ }
};
const clearSession = () => {
    try {
        localStorage.removeItem(SESSION_KEY);
    }
    catch { /* ignore */ }
};
let activeEntered = false;
const overlayStack = [];
let handlingPop = false;
let pendingProgrammaticPops = 0;
const pushOverlay = (id, close) => {
    if (overlayStack.some(o => o.id === id))
        return;
    overlayStack.push({ id, close });
    try {
        history.pushState({ bampinOverlay: id }, '');
    }
    catch { /* ignore history restrictions */ }
};
const removeOverlay = (id, fromPop = false) => {
    const idx = overlayStack.findIndex(o => o.id === id);
    if (idx === -1)
        return;
    overlayStack.splice(idx, 1);
    if (fromPop || handlingPop)
        return;
    const st = history.state;
    if (st && st.bampinOverlay === id) {
        pendingProgrammaticPops += 1;
        history.back();
    }
};
window.addEventListener('popstate', () => {
    if (pendingProgrammaticPops > 0) {
        pendingProgrammaticPops -= 1;
        return;
    }
    const top = overlayStack.pop();
    if (!top)
        return;
    handlingPop = true;
    try {
        top.close();
    }
    finally {
        handlingPop = false;
    }
});
// Password visibility toggle (Lucide eye / eye-off, preserves entered value & selection)
const pwInput = input('password');
const togglePwBtn = $('togglePw');
togglePwBtn.onclick = () => {
    const show = pwInput.type === 'password';
    const start = pwInput.selectionStart;
    const end = pwInput.selectionEnd;
    pwInput.type = show ? 'text' : 'password';
    togglePwBtn.setAttribute('aria-pressed', String(show));
    togglePwBtn.setAttribute('aria-label', show ? 'Parolni yashirish' : 'Parolni ko‘rsatish');
    const openIcon = togglePwBtn.querySelector('.eye-open');
    const offIcon = togglePwBtn.querySelector('.eye-off');
    if (openIcon)
        openIcon.toggleAttribute('hidden', show);
    if (offIcon)
        offIcon.toggleAttribute('hidden', !show);
    pwInput.focus({ preventScroll: true });
    try {
        if (start !== null && end !== null)
            pwInput.setSelectionRange(start, end);
    }
    catch { /* ignore on browsers disallowing selection on password */ }
};
$('form').onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('loginBtn');
    const prev = btn.textContent ?? 'Kirish';
    const errEl = $('error');
    errEl.textContent = '';
    btn.disabled = true;
    btn.classList.add('loading');
    btn.textContent = 'Kirilmoqda...';
    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role, answer: input('answer').value, password: pwInput.value }),
        });
        let data = {};
        try {
            data = await res.json();
        }
        catch { /* non-JSON error */ }
        if (res.ok && data.token && (data.role === 'pingvin' || data.role === 'bembi')) {
            saveSession(data.token, data.role, data.expiresAt);
            pwInput.type = 'password';
            togglePwBtn.setAttribute('aria-pressed', 'false');
            togglePwBtn.setAttribute('aria-label', 'Parolni ko‘rsatish');
            const openIcon = togglePwBtn.querySelector('.eye-open');
            const offIcon = togglePwBtn.querySelector('.eye-off');
            if (openIcon)
                openIcon.toggleAttribute('hidden', false);
            if (offIcon)
                offIcon.toggleAttribute('hidden', true);
            return enter(data.token, data.role);
        }
        if (res.status === 401) {
            fail(`Siz ${role === 'bembi' ? 'Bembicha' : 'Pingvincha'} emassiz! Javob yoki parolni tekshiring.`);
            pwInput.focus({ preventScroll: true });
        }
        else if (res.status === 429) {
            fail('Juda ko‘p urinish. 15 daqiqadan keyin qayta urinib ko‘ring.');
        }
        else {
            fail('Kirishda xatolik yuz berdi. Qayta urinib ko‘ring.');
        }
    }
    catch {
        fail('Serverga ulanib bo‘lmadi. Internetni tekshirib qayta urinib ko‘ring.');
    }
    finally {
        btn.disabled = false;
        btn.classList.remove('loading');
        btn.textContent = prev;
    }
};
function fail(text) { const el = $('error'); el.textContent = text; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
const UZ_EMOJI_I18N = {
    categoriesLabel: 'Kategoriyalar',
    emojiUnsupportedMessage: 'Brauzeringiz rangli emojilarni qo‘llab-quvvatlamaydi.',
    favoritesLabel: 'Sevimlilar',
    loadingMessage: 'Yuklanmoqda...',
    networkErrorMessage: 'Emojilar yuklanmadi.',
    regionLabel: 'Emoji tanlagich',
    searchDescription: 'Natijalar chiqqanda yuqori/pastki tugma bilan tanlab Enter bosing.',
    searchLabel: 'Qidirish',
    searchResultsLabel: 'Qidiruv natijalari',
    skinToneDescription: 'Teri rangini tanlash uchun yuqori/pastki tugma va Enter bosing.',
    skinToneLabel: 'Teri rangini tanlang (hozirgi: {skinTone})',
    skinTonesLabel: 'Teri ranglari',
    skinTones: ['Odatiy', 'Och', 'O‘rtacha och', 'O‘rtacha', 'O‘rtacha to‘q', 'To‘q'],
    categories: {
        custom: 'Maxsus',
        'smileys-emotion': 'Tabassum va hissiyotlar',
        'people-body': 'Odamlar va imo-ishoralar',
        'animals-nature': 'Hayvonlar va tabiat',
        'food-drink': 'Taom va ichimliklar',
        'travel-places': 'Sayohat va joylar',
        activities: 'Faoliyatlar',
        objects: 'Buyumlar',
        symbols: 'Belgilar',
        flags: 'Bayroqlar',
    },
};
function enter(token, me) {
    if (activeEntered)
        return;
    activeEntered = true;
    $('login').hidden = true;
    $('world').hidden = false;
    $('hello').textContent = `Salom, ${me === 'bembi' ? 'bembicham' : 'pingvincham'}`;
    const other = me === 'bembi' ? 'Pingvincha' : 'Bembicha';
    const otherRole = me === 'bembi' ? 'pingvin' : 'bembi';
    const socket = io({ auth: { token } });
    const connBanner = $('connBanner');
    let wasDisconnected = false;
    const setBanner = (text, mode) => {
        if (!mode) {
            connBanner.hidden = true;
            return;
        }
        connBanner.textContent = text;
        connBanner.className = `conn-banner ${mode}`;
        connBanner.hidden = false;
    };
    socket.on('connect', () => {
        if (wasDisconnected) {
            wasDisconnected = false;
            setBanner('', null);
            showToast('Qayta ulandi!', 'ok');
            if (isChatVisible())
                markRead();
        }
        else {
            setBanner('', null);
        }
    });
    socket.on('disconnect', () => {
        wasDisconnected = true;
        setBanner(navigator.onLine ? 'Aloqa uzildi. Qayta ulanilmoqda...' : 'Internet aloqasi yo‘q', navigator.onLine ? 'warn' : 'err');
    });
    socket.on('connect_error', err => {
        if (err?.message === 'auth') {
            showToast('Sessiya tugadi, qayta kiring', 'error');
            logout(true);
            return;
        }
        wasDisconnected = true;
        setBanner('Server bilan aloqa yo‘q. Qayta ulanilmoqda...', 'err');
    });
    const onOnline = () => { if (wasDisconnected)
        setBanner('Internet qaytdi, ulanilmoqda...', 'warn'); };
    const onOffline = () => { wasDisconnected = true; setBanner('Internet aloqasi yo‘q', 'err'); };
    const onExpired = () => {
        showToast('Sessiya tugadi, qayta kiring', 'error');
        logout(true);
    };
    window.addEventListener('bampin:expired', onExpired);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const listEl = $('list');
    listEl.replaceChildren(make('div', 'Xabarlar yuklanmoqda...', 'load-more'));
    const chatEl = $('chat');
    const textEl = input('text');
    const replyBar = $('replyBar');
    const replyTitle = $('replyTitle');
    const replyText = $('replyText');
    const emojiPanel = $('emojiPanel');
    const lightbox = $('lightbox');
    const lightboxImg = $('lightboxImg');
    const chatBadge = $('chatBadge');
    const typingEl = $('chatSub');
    let unreadCount = 0;
    let partnerOnline = false;
    let partnerTyping = false;
    let hasMore = false;
    let loadingMore = false;
    let oldestIso = '';
    let replyTarget = null;
    let loadedMsgs = [];
    let typingTimer = null;
    let lastTypingSent = false;
    const isChatVisible = () => !document.hidden && (innerWidth >= 800 || chatEl.classList.contains('open'));
    const updateChatSub = () => {
        if (partnerTyping) {
            typingEl.textContent = `${other} yozmoqda...`;
            typingEl.classList.add('typing');
        }
        else {
            typingEl.textContent = partnerOnline ? 'online' : 'offline';
            typingEl.classList.remove('typing');
        }
    };
    const updateUnreadUI = () => {
        const has = unreadCount > 0;
        chatBadge.hidden = !has;
        chatBadge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
        $('bell').classList.toggle('new', has);
        $('bubble').textContent = has ? `${unreadCount} ta yangi xabar!` : 'Xabar yozing!';
        document.title = has ? `(${unreadCount}) Bampin` : 'Bampin';
    };
    const notify = (on) => {
        if (!on)
            unreadCount = 0;
        updateUnreadUI();
    };
    const markRead = () => {
        if (!isChatVisible())
            return;
        if (unreadCount > 0) {
            unreadCount = 0;
            updateUnreadUI();
        }
        socket.emit('read');
    };
    const scroll = (smooth = false) => {
        listEl.scrollTo({ top: listEl.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    };
    const msgPreview = (m) => {
        if (m.text)
            return m.text.slice(0, 80);
        if (m.sticker && STICKER_MAP[m.sticker])
            return `✨ Stiker: ${STICKER_MAP[m.sticker].caption}`;
        if (m.hasAudio)
            return '🎤 Ovozli xabar';
        if (m.hasImage)
            return '📷 Rasm';
        if (m.hasVideo)
            return '🎬 Video';
        return 'Xabar';
    };
    const clearReply = () => {
        replyTarget = null;
        replyBar.hidden = true;
    };
    const startReply = (m) => {
        if (!m.id)
            return;
        replyTarget = m;
        replyTitle.textContent = m.from === me ? 'Siz' : other;
        replyText.textContent = msgPreview({ text: m.text, hasImage: Boolean(m.image), hasVideo: Boolean(m.video), hasAudio: Boolean(m.audio), sticker: m.sticker });
        replyBar.hidden = false;
        textEl.focus();
    };
    $('cancelReply').onclick = clearReply;
    const openLightbox = (src) => {
        lightboxImg.src = src;
        if (!lightbox.open)
            lightbox.showModal();
        pushOverlay('lightbox', () => { if (lightbox.open)
            lightbox.close(); });
    };
    const closeLightbox = () => { if (lightbox.open)
        lightbox.close(); removeOverlay('lightbox'); };
    $('closeLightbox').onclick = closeLightbox;
    lightbox.onclose = () => removeOverlay('lightbox');
    lightbox.onclick = e => { if (e.target === lightbox)
        closeLightbox(); };
    const jumpToMessage = (id) => {
        const el = listEl.querySelector(`.msg[data-id="${id}"]`);
        if (!el)
            return;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.remove('flash');
        void el.offsetWidth;
        el.classList.add('flash');
    };
    const deleteDlg = $('deleteDlg');
    let pendingDeleteId = null;
    const openDeleteConfirm = (id) => {
        pendingDeleteId = id;
        if (!deleteDlg.open)
            deleteDlg.showModal();
        pushOverlay('deleteDlg', () => { if (deleteDlg.open)
            deleteDlg.close(); });
    };
    $('deleteCancel').onclick = () => { if (deleteDlg.open)
        deleteDlg.close(); removeOverlay('deleteDlg'); };
    deleteDlg.onclose = () => { pendingDeleteId = null; removeOverlay('deleteDlg'); };
    deleteDlg.onclick = e => { if (e.target === deleteDlg)
        deleteDlg.close(); };
    $('deleteConfirm').onclick = () => {
        const id = pendingDeleteId;
        if (!id)
            return;
        if (deleteDlg.open)
            deleteDlg.close();
        removeOverlay('deleteDlg');
        socket.emit('delete', id, ok => {
            if (!ok)
                showToast('Xabar o‘chirilmadi', 'error');
            else
                showToast('Xabar o‘chirildi', 'ok');
        });
    };
    const scrollDownBtn = $('scrollDown');
    const scrollDownCount = $('scrollDownCount');
    let scrolledUpUnread = 0;
    const updateScrollDownUI = () => {
        const dist = listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight;
        const show = dist > 180;
        scrollDownBtn.hidden = !show;
        if (!show) {
            scrolledUpUnread = 0;
            scrollDownCount.hidden = true;
        }
        else if (scrolledUpUnread > 0) {
            scrollDownCount.textContent = String(scrolledUpUnread);
            scrollDownCount.hidden = false;
        }
        else {
            scrollDownCount.hidden = true;
        }
    };
    scrollDownBtn.onclick = () => { scroll(true); scrolledUpUnread = 0; updateScrollDownUI(); };
    const buildMsgNode = (m) => {
        const stickerDef = m.sticker ? STICKER_MAP[m.sticker] : undefined;
        const div = document.createElement('div');
        div.className = m.from === me ? 'msg me' : 'msg';
        if (stickerDef)
            div.classList.add('is-sticker');
        if (m.id)
            div.dataset.id = m.id;
        if (m.replyTo) {
            const q = document.createElement('button');
            q.type = 'button';
            q.className = 'msg-reply';
            const who = document.createElement('strong');
            who.textContent = m.replyTo.from === me ? 'Siz' : other;
            const body = document.createElement('span');
            body.textContent = msgPreview(m.replyTo);
            q.append(who, body);
            q.onclick = () => { if (m.replyTo)
                jumpToMessage(m.replyTo.id); };
            div.append(q);
        }
        if (stickerDef) {
            const wrap = document.createElement('div');
            wrap.className = `sticker-bubble anim-${stickerDef.anim}`;
            const simg = new Image();
            simg.src = stickerDef.src;
            simg.alt = stickerDef.caption;
            const cap = document.createElement('span');
            cap.className = 'sticker-cap';
            cap.textContent = stickerDef.caption;
            wrap.append(simg, cap);
            div.append(wrap);
        }
        if (m.image) {
            const img = new Image();
            img.src = m.image;
            img.alt = 'Rasm';
            img.className = 'msg-photo';
            img.onclick = () => openLightbox(m.image);
            div.append(img);
        }
        if (m.video) {
            const v = document.createElement('video');
            v.src = m.video;
            v.controls = true;
            v.playsInline = true;
            div.append(v);
        }
        if (m.audio) {
            div.append(buildVoicePlayer(m.audio, m.audioDur ?? 0));
        }
        if (m.text) {
            const t = document.createElement('div');
            t.className = 'msg-text';
            t.textContent = m.text;
            div.append(t);
        }
        const meta = document.createElement('div');
        meta.className = 'msg-meta';
        const actions = document.createElement('span');
        actions.className = 'msg-actions';
        if (m.id) {
            const rBtn = document.createElement('button');
            rBtn.type = 'button';
            rBtn.className = 'msg-act';
            rBtn.title = 'Javob berish';
            rBtn.setAttribute('aria-label', 'Javob berish');
            rBtn.innerHTML = REPLY_ICON;
            rBtn.onclick = e => { e.stopPropagation(); startReply(m); };
            actions.append(rBtn);
            if (m.from === me) {
                const dBtn = document.createElement('button');
                dBtn.type = 'button';
                dBtn.className = 'msg-act del';
                dBtn.title = 'O‘chirish';
                dBtn.setAttribute('aria-label', 'O‘chirish');
                dBtn.innerHTML = TRASH_ICON;
                dBtn.onclick = e => {
                    e.stopPropagation();
                    if (m.id)
                        openDeleteConfirm(m.id);
                };
                actions.append(dBtn);
            }
        }
        const time = document.createElement('span');
        time.className = 'msg-time';
        time.textContent = fmtTime(m.createdAt);
        meta.append(actions, time);
        if (m.from === me) {
            const tick = document.createElement('span');
            tick.className = m.readAt ? 'msg-tick read' : 'msg-tick';
            tick.textContent = m.readAt ? '✓✓' : '✓';
            tick.title = m.readAt ? `O‘qildi: ${fmtTime(m.readAt)}` : 'Yuborildi';
            meta.append(tick);
        }
        div.append(meta);
        return div;
    };
    const renderAll = (preserveScroll) => {
        const frag = document.createDocumentFragment();
        if (hasMore || loadingMore) {
            const info = document.createElement('div');
            info.className = 'load-more';
            info.textContent = loadingMore ? 'Eski xabarlar yuklanmoqda...' : 'Eski xabarlarni ko‘rish uchun yuqoriga suring';
            frag.append(info);
        }
        let lastKey = '';
        for (const m of loadedMsgs) {
            const key = dateKey(m.createdAt);
            if (key && key !== lastKey) {
                lastKey = key;
                const sep = document.createElement('div');
                sep.className = 'date-sep';
                const span = document.createElement('span');
                span.textContent = fmtDateSep(m.createdAt);
                sep.append(span);
                frag.append(sep);
            }
            frag.append(buildMsgNode(m));
        }
        listEl.replaceChildren(frag);
        if (preserveScroll) {
            listEl.scrollTop = listEl.scrollHeight - preserveScroll.prevHeight + preserveScroll.prevTop;
        }
        else {
            scroll();
        }
        oldestIso = loadedMsgs[0]?.createdAt ?? '';
    };
    const appendMsg = (m) => {
        if (m.id && loadedMsgs.some(x => x.id === m.id))
            return;
        const wasNearBottom = listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight < 140;
        loadedMsgs.push(m);
        const key = dateKey(m.createdAt);
        const prevKey = loadedMsgs.length > 1 ? dateKey(loadedMsgs[loadedMsgs.length - 2].createdAt) : '';
        if (key && key !== prevKey) {
            const sep = document.createElement('div');
            sep.className = 'date-sep';
            const span = document.createElement('span');
            span.textContent = fmtDateSep(m.createdAt);
            sep.append(span);
            listEl.append(sep);
        }
        const node = buildMsgNode(m);
        const img = node.querySelector('img.msg-photo');
        if (img && wasNearBottom)
            img.onload = () => scroll();
        listEl.append(node);
        if (m.from === me || wasNearBottom) {
            scroll();
            scrolledUpUnread = 0;
        }
        else {
            scrolledUpUnread += 1;
        }
        updateScrollDownUI();
        if (!oldestIso)
            oldestIso = m.createdAt ?? '';
    };
    const loadOlder = () => {
        if (!hasMore || loadingMore || !oldestIso)
            return;
        loadingMore = true;
        const prevHeight = listEl.scrollHeight;
        const prevTop = listEl.scrollTop;
        const loader = listEl.querySelector('.load-more');
        if (loader)
            loader.textContent = 'Eski xabarlar yuklanmoqda...';
        socket.emit('more', oldestIso, res => {
            loadingMore = false;
            hasMore = res.hasMore;
            const seen = new Set(loadedMsgs.map(x => x.id).filter(Boolean));
            const fresh = res.messages.filter(x => !x.id || !seen.has(x.id));
            loadedMsgs = [...fresh, ...loadedMsgs];
            renderAll({ prevHeight, prevTop });
        });
    };
    listEl.addEventListener('scroll', () => {
        updateScrollDownUI();
        if (listEl.scrollTop < 70 && hasMore && !loadingMore)
            loadOlder();
    });
    socket.on('history', all => {
        loadedMsgs = all;
        renderAll();
        if (isChatVisible())
            markRead();
    });
    socket.on('hasMore', flag => {
        hasMore = flag;
        const existing = listEl.querySelector('.load-more');
        if (flag && !existing) {
            const info = document.createElement('div');
            info.className = 'load-more';
            info.textContent = 'Eski xabarlarni ko‘rish uchun yuqoriga suring';
            listEl.prepend(info);
        }
        else if (!flag && existing)
            existing.remove();
    });
    socket.on('unread', n => {
        if (isChatVisible()) {
            unreadCount = 0;
            socket.emit('read');
        }
        else
            unreadCount = n;
        updateUnreadUI();
    });
    socket.on('message', m => {
        appendMsg(m);
        if (m.from !== me) {
            if (isChatVisible()) {
                socket.emit('read');
            }
            else {
                unreadCount += 1;
                updateUnreadUI();
            }
        }
    });
    socket.on('read', data => {
        if (data.by !== otherRole)
            return;
        loadedMsgs = loadedMsgs.map(m => (m.from === me && !m.readAt ? { ...m, readAt: data.at } : m));
        listEl.querySelectorAll('.msg.me .msg-tick').forEach(tick => {
            tick.textContent = '✓✓';
            tick.classList.add('read');
            tick.title = `O‘qildi: ${fmtTime(data.at)}`;
        });
    });
    socket.on('deleted', data => {
        loadedMsgs = loadedMsgs.filter(m => m.id !== data.id);
        renderAll({ prevHeight: listEl.scrollHeight, prevTop: listEl.scrollTop });
    });
    socket.on('typing', data => {
        if (data.from !== otherRole)
            return;
        partnerTyping = data.typing;
        updateChatSub();
    });
    socket.on('online', r => {
        const pOn = r.includes('pingvin');
        const bOn = r.includes('bembi');
        partnerOnline = me === 'bembi' ? pOn : bOn;
        $('status').textContent = partnerOnline ? `${other} hozir online` : `${other} hozir offline`;
        const sp = document.getElementById('statusP');
        const sb = document.getElementById('statusB');
        if (sp)
            sp.classList.toggle('on', pOn);
        if (sb)
            sb.classList.toggle('on', bOn);
        updateChatSub();
    });
    // Full local emoji picker + Stickers tab
    const emojiTabPane = $('emojiTabPane');
    const stickerTabPane = $('stickerTabPane');
    const tabEmojiBtn = $('tabEmoji');
    const tabStickersBtn = $('tabStickers');
    const switchPickerTab = (tab) => {
        const isEmoji = tab === 'emoji';
        emojiTabPane.hidden = !isEmoji;
        stickerTabPane.hidden = isEmoji;
        tabEmojiBtn.classList.toggle('active', isEmoji);
        tabStickersBtn.classList.toggle('active', !isEmoji);
        tabEmojiBtn.setAttribute('aria-selected', String(isEmoji));
        tabStickersBtn.setAttribute('aria-selected', String(!isEmoji));
        if (isEmoji)
            ensureEmojiPicker();
    };
    tabEmojiBtn.onclick = () => switchPickerTab('emoji');
    tabStickersBtn.onclick = () => switchPickerTab('stickers');
    const stickerGrid = document.createElement('div');
    stickerGrid.className = 'sticker-grid';
    for (const s of STICKERS) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `sticker-item anim-${s.anim}`;
        const im = new Image();
        im.src = s.src;
        im.alt = s.caption;
        im.loading = 'lazy';
        const cap = document.createElement('span');
        cap.textContent = s.caption;
        b.append(im, cap);
        b.onclick = () => send({ sticker: s.id });
        stickerGrid.append(b);
    }
    stickerTabPane.replaceChildren(stickerGrid);
    const syncPickerTheme = (picker) => {
        const isLight = document.body.classList.contains('light');
        picker.classList.toggle('light', isLight);
        picker.classList.toggle('dark', !isLight);
    };
    let pickerEl = null;
    let pickerWaiting = false;
    const mountEmojiPicker = () => {
        if (pickerEl) {
            syncPickerTheme(pickerEl);
            return;
        }
        const el = document.createElement('emoji-picker');
        el.className = 'bampin-emoji-picker';
        el.dataSource = '/vendor/emoji-data/data.json';
        el.locale = 'uz';
        el.i18n = UZ_EMOJI_I18N;
        syncPickerTheme(el);
        el.addEventListener('emoji-click', (ev) => {
            const detail = ev.detail;
            const ch = detail?.unicode ?? '';
            if (!ch)
                return;
            const start = textEl.selectionStart ?? textEl.value.length;
            const end = textEl.selectionEnd ?? start;
            textEl.value = textEl.value.slice(0, start) + ch + textEl.value.slice(end);
            textEl.focus();
            const pos = start + ch.length;
            textEl.setSelectionRange(pos, pos);
        });
        emojiTabPane.replaceChildren(el);
        pickerEl = el;
    };
    const ensureEmojiPicker = () => {
        if (pickerEl) {
            syncPickerTheme(pickerEl);
            return;
        }
        if (typeof customElements !== 'undefined' && customElements.get('emoji-picker')) {
            mountEmojiPicker();
            return;
        }
        if (pickerWaiting)
            return;
        pickerWaiting = true;
        emojiTabPane.replaceChildren(make('div', 'Emojilar yuklanmoqda...', 'load-more'));
        const waitTimer = window.setTimeout(() => {
            if (!pickerEl) {
                pickerWaiting = false;
                emojiTabPane.replaceChildren(make('div', 'Emoji bo‘limi yuklanmadi. Serverni qayta ishga tushiring va sahifani yangilang.', 'load-more'));
            }
        }, 4000);
        if (typeof customElements !== 'undefined' && customElements.whenDefined) {
            void customElements.whenDefined('emoji-picker').then(() => {
                clearTimeout(waitTimer);
                pickerWaiting = false;
                mountEmojiPicker();
            });
        }
    };
    const themeObserver = new MutationObserver(() => { if (pickerEl)
        syncPickerTheme(pickerEl); });
    themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    $('emojiBtn').onclick = () => {
        emojiPanel.hidden = !emojiPanel.hidden;
        if (!emojiPanel.hidden && !emojiTabPane.hidden)
            ensureEmojiPicker();
    };
    textEl.addEventListener('focus', () => { if (innerWidth < 500)
        emojiPanel.hidden = true; });
    // Typing indicator emit
    const emitTyping = (on) => {
        if (lastTypingSent === on)
            return;
        lastTypingSent = on;
        socket.emit('typing', on);
    };
    textEl.addEventListener('input', () => {
        if (textEl.value.trim().length > 0) {
            emitTyping(true);
            if (typingTimer !== null)
                clearTimeout(typingTimer);
            typingTimer = window.setTimeout(() => emitTyping(false), 2200);
        }
        else {
            emitTyping(false);
        }
    });
    // Voice message recording (MediaRecorder, webm / mp4 for iPhone, max 60s)
    const MAX_VOICE_SEC = 60;
    const MAX_VOICE_BYTES = 2000000;
    const sendForm = $('send');
    const voiceBar = $('voiceBar');
    const voiceTimerEl = $('voiceTimer');
    const voiceRecFill = document.getElementById('voiceRecFill');
    const micBtn = $('micBtn');
    const cancelVoiceBtn = $('cancelVoice');
    const sendVoiceBtn = $('sendVoice');
    let recorder = null;
    let recStream = null;
    let recChunks = [];
    let recMime = '';
    let recStartedAt = 0;
    let recTick = null;
    let recCancelled = false;
    const closeRecUI = () => {
        if (recTick !== null) {
            clearInterval(recTick);
            recTick = null;
        }
        recStream?.getTracks().forEach(t => t.stop());
        recStream = null;
        recorder = null;
        recChunks = [];
        voiceBar.hidden = true;
        sendForm.hidden = false;
        voiceTimerEl.textContent = '00:00';
        if (voiceRecFill)
            voiceRecFill.style.width = '0%';
    };
    const cancelVoiceRec = () => {
        recCancelled = true;
        if (recorder && recorder.state !== 'inactive') {
            try {
                recorder.stop();
            }
            catch {
                closeRecUI();
            }
        }
        else {
            closeRecUI();
        }
    };
    const finishVoiceRec = () => {
        if (!recorder || recorder.state === 'inactive')
            return;
        recCancelled = false;
        recorder.stop();
    };
    const startVoiceRec = async () => {
        if (recorder)
            return;
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
            showToast('Bu brauzerda ovoz yozish qo‘llab-quvvatlanmaydi', 'error');
            return;
        }
        const chosen = pickAudioMime();
        try {
            recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }
        catch {
            showToast('Mikrofonga ruxsat berilmadi', 'error');
            return;
        }
        try {
            recMime = chosen;
            const options = chosen ? { mimeType: chosen, audioBitsPerSecond: 48000 } : { audioBitsPerSecond: 48000 };
            const mr = new MediaRecorder(recStream, options);
            recorder = mr;
            recChunks = [];
            recCancelled = false;
            recStartedAt = Date.now();
            mr.ondataavailable = e => { if (e.data && e.data.size > 0)
                recChunks.push(e.data); };
            mr.onstop = () => {
                const wasCancelled = recCancelled;
                const rawType = (mr.mimeType || recMime || 'audio/webm').split(';')[0];
                const mime = rawType === 'audio/mp4' ? 'audio/mp4' : 'audio/webm';
                const durSec = Math.max(1, Math.min(MAX_VOICE_SEC, Math.round((Date.now() - recStartedAt) / 1000)));
                const blob = new Blob(recChunks, { type: mime });
                closeRecUI();
                if (wasCancelled || blob.size === 0)
                    return;
                if (blob.size > MAX_VOICE_BYTES) {
                    showToast('Ovozli xabar 2 MB dan katta bo‘ldi', 'error');
                    return;
                }
                showToast('Ovozli xabar yuborilmoqda...', 'info');
                const reader = new FileReader();
                reader.onload = () => {
                    const b64 = String(reader.result).split(',')[1] ?? '';
                    if (!b64) {
                        showToast('Ovozli xabarni o‘qib bo‘lmadi', 'error');
                        return;
                    }
                    send({ audio: `data:${mime};base64,${b64}`, audioDur: durSec });
                };
                reader.onerror = () => showToast('Ovozli xabarni o‘qib bo‘lmadi', 'error');
                reader.readAsDataURL(blob);
            };
            mr.start(250);
            emojiPanel.hidden = true;
            sendForm.hidden = true;
            voiceBar.hidden = false;
            voiceTimerEl.textContent = '00:00';
            recTick = window.setInterval(() => {
                const elapsedMs = Date.now() - recStartedAt;
                const elapsed = Math.floor(elapsedMs / 1000);
                voiceTimerEl.textContent = fmtDur(elapsed);
                if (voiceRecFill)
                    voiceRecFill.style.width = `${Math.min(100, (elapsedMs / (MAX_VOICE_SEC * 1000)) * 100)}%`;
                if (elapsed >= MAX_VOICE_SEC) {
                    showToast('Maksimal 60 soniya to‘ldi — yuborilmoqda', 'info');
                    finishVoiceRec();
                }
            }, 200);
        }
        catch {
            closeRecUI();
            showToast('Ovoz yozishni boshlab bo‘lmadi', 'error');
        }
    };
    micBtn.onclick = () => { void startVoiceRec(); };
    cancelVoiceBtn.onclick = cancelVoiceRec;
    sendVoiceBtn.onclick = finishVoiceRec;
    const onVis = () => { if (isChatVisible())
        markRead(); };
    const onResize = () => { if (isChatVisible())
        markRead(); updateScrollDownUI(); };
    const onVvResize = () => {
        const vv = window.visualViewport;
        if (!vv || innerWidth >= 800 || !chatEl.classList.contains('open')) {
            chatEl.style.height = '';
            return;
        }
        chatEl.style.height = `${vv.height}px`;
        if (listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight < 160)
            scroll();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onVvResize);
    let cleanupExtras = () => { };
    const logout = (expired = false) => {
        if (!activeEntered)
            return;
        activeEntered = false;
        clearSession();
        overlayStack.length = 0;
        emitTyping(false);
        cleanupExtras();
        window.removeEventListener('bampin:expired', onExpired);
        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
        document.removeEventListener('visibilitychange', onVis);
        window.removeEventListener('resize', onResize);
        window.visualViewport?.removeEventListener('resize', onVvResize);
        chatEl.style.height = '';
        themeObserver.disconnect();
        if (typingTimer !== null)
            clearTimeout(typingTimer);
        cancelVoiceRec();
        if (activeVoiceStop) {
            activeVoiceStop();
            activeVoiceStop = null;
        }
        setBanner('', null);
        socket.disconnect();
        $('world').hidden = true;
        $('login').hidden = false;
        chatEl.classList.remove('open');
        input('password').value = '';
        pwInput.type = 'password';
        togglePwBtn.setAttribute('aria-pressed', 'false');
        $('error').textContent = expired ? 'Sessiyangiz tugadi. Iltimos, qayta kiring.' : '';
        document.title = 'Bampin';
    };
    cleanupExtras = extras(socket, me, { onLogout: () => logout(false) });
    const sendBtn = $('sendBtn');
    let sending = false;
    const send = (data) => {
        if (sending)
            return;
        sending = true;
        sendBtn.disabled = true;
        let settled = false;
        const ackTimer = window.setTimeout(() => {
            if (settled)
                return;
            settled = true;
            sending = false;
            sendBtn.disabled = false;
            showToast('Server javob bermadi. Qayta urinib ko‘ring', 'error');
        }, 12000);
        const payload = replyTarget?.id ? { ...data, replyToId: replyTarget.id } : data;
        socket.emit('send', payload, ok => {
            if (settled)
                return;
            settled = true;
            clearTimeout(ackTimer);
            sending = false;
            sendBtn.disabled = false;
            if (!ok)
                showToast('Xabar yuborilmadi, qayta urinib ko‘ring', 'error');
            else {
                if (data.text !== undefined && data.text === textEl.value)
                    textEl.value = '';
                clearReply();
                emitTyping(false);
                emojiPanel.hidden = true;
            }
        });
    };
    $('send').onsubmit = e => {
        e.preventDefault();
        if (!textEl.value.trim())
            return;
        send({ text: textEl.value });
    };
    input('file').onchange = async () => {
        const file = input('file').files?.[0];
        if (!file)
            return;
        if (file.type.startsWith('video/')) {
            if (file.size > 5e6)
                showToast('Video 5 MB dan kichik bo‘lsin', 'error');
            else {
                showToast('Video tayyorlanmoqda...', 'info');
                const r = new FileReader();
                r.onload = () => send({ video: String(r.result) });
                r.onerror = () => showToast('Videoni o‘qib bo‘lmadi', 'error');
                r.readAsDataURL(file);
            }
            input('file').value = '';
            return;
        }
        try {
            showToast('Rasm yuborilmoqda...', 'info');
            const bmp = await createImageBitmap(file);
            const k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
            const c = document.createElement('canvas');
            c.width = bmp.width * k;
            c.height = bmp.height * k;
            c.getContext('2d')?.drawImage(bmp, 0, 0, c.width, c.height);
            send({ image: c.toDataURL('image/jpeg', 0.7) });
        }
        catch {
            showToast('Bu rasmni ochib bo‘lmadi', 'error');
        }
        input('file').value = '';
    };
    const closeChatDrawer = () => {
        chatEl.classList.remove('open');
        emojiPanel.hidden = true;
        removeOverlay('chat');
    };
    const openChatDrawer = () => {
        chatEl.classList.add('open');
        notify(false);
        markRead();
        scroll();
        if (innerWidth < 800)
            pushOverlay('chat', closeChatDrawer);
    };
    $('openChat').onclick = openChatDrawer;
    $('bubble').onclick = () => {
        if (innerWidth < 800)
            openChatDrawer();
        else
            textEl.focus();
    };
    $('closeChat').onclick = closeChatDrawer;
    const mood = $('mood');
    const renderMoods = (all) => {
        const partnerMood = all[otherRole];
        const myMood = all[me];
        const card = $('moodCard');
        card.replaceChildren();
        if (partnerMood) {
            const top = document.createElement('div');
            top.className = 'mood-partner';
            const emo = document.createElement('span');
            emo.className = 'mood-emoji';
            emo.textContent = partnerMood.emoji;
            const info = document.createElement('div');
            info.className = 'mood-text';
            const main = document.createElement('strong');
            main.textContent = `${other} ${fmtMoodDay(partnerMood.updatedAt)} ${partnerMood.phrase}`;
            const sub = document.createElement('small');
            sub.textContent = `Yangilangan vaqt: ${fmtTime(partnerMood.updatedAt)}`;
            info.append(main, sub);
            top.append(emo, info);
            card.append(top);
        }
        else {
            const main = document.createElement('strong');
            main.textContent = `${other} hali kayfiyatini tanlamagan`;
            card.append(main);
        }
        const mine = document.createElement('small');
        mine.className = 'mood-mine';
        mine.textContent = myMood
            ? `Sizning kayfiyatingiz: ${myMood.emoji} ${myMood.phrase} (${fmtTime(myMood.updatedAt)})`
            : 'O‘z kayfiyatingizni tanlash uchun bosing';
        card.append(mine);
        mood.querySelectorAll('button[data-mood]').forEach(b => {
            b.classList.toggle('active', myMood?.key === b.dataset.mood);
        });
    };
    socket.on('moods', renderMoods);
    const openMoodDlg = () => {
        if (!mood.open)
            mood.showModal();
        pushOverlay('mood', () => { if (mood.open)
            mood.close(); });
    };
    $('openMood').onclick = $('moodCard').onclick = openMoodDlg;
    $('closeMood').onclick = () => { if (mood.open)
        mood.close(); removeOverlay('mood'); };
    mood.onclose = () => removeOverlay('mood');
    mood.onclick = e => { if (e.target === mood)
        mood.close(); };
    mood.querySelectorAll('button[data-mood]').forEach(b => b.onclick = () => {
        const key = b.dataset.mood;
        if (!key)
            return;
        socket.emit('mood', key, ok => {
            if (!ok)
                showToast('Kayfiyat saqlanmadi, qayta urinib ko‘ring', 'error');
            else {
                mood.close();
                showToast('Kayfiyat saqlandi', 'ok');
            }
        });
    });
    $('gift').onclick = $('bell').onclick = () => quiz(token);
}
const make = (tag, text, cls = '') => { const el = document.createElement(tag); el.textContent = text; el.className = cls; return el; };
function burst(chars) {
    for (let i = 0; i < 24; i++) {
        const el = make('span', chars[i % chars.length], 'throw');
        el.style.left = `${Math.random() * 90}vw`;
        el.style.animationDelay = `${Math.random()}s`;
        el.onanimationend = () => el.remove();
        $('quiz').append(el);
    }
}
function letters(list, at = 0) {
    const body = $('quizBody');
    body.replaceChildren(make('small', `💌 ${at + 1} / ${list.length}`), make('p', list[at], at >= 7 ? 'letter big' : 'letter'));
    if (at === 4)
        burst(['💋', '😘', '❤️']);
    if (at >= 7)
        burst(['🎉', '🎂', '❤️', '✨']);
    const next = make('button', at + 1 < list.length ? 'Keyingi xatcha 💌' : 'Boshidan o‘qish', 'main');
    next.onclick = () => letters(list, (at + 1) % list.length);
    body.append(next);
    $('quiz').scrollTop = 0;
}
async function quiz(token) {
    const dialog = $('quiz'), body = $('quizBody');
    const headers = { Authorization: token, 'Content-Type': 'application/json' };
    let data;
    try {
        data = await (await fetch('/api/quiz', { headers })).json();
    }
    catch {
        showToast('Ulanib bo‘lmadi', 'error');
        return;
    }
    dialog.showModal();
    pushOverlay('quiz', () => { if (dialog.open)
        dialog.close(); });
    if (!data.questions) {
        body.textContent = '🎁 Sovg‘a 29-dekabrda ochiladi.';
        return;
    }
    const list = data.questions, answers = [];
    let todo = list.map((_, i) => i), note = '';
    const setQuizProgress = (done, total) => {
        const bar = document.getElementById('quizProgress');
        const fill = document.getElementById('quizProgressFill');
        if (!bar || !fill)
            return;
        bar.hidden = total <= 0;
        fill.style.width = `${total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0}%`;
    };
    setQuizProgress(0, 0);
    const answer = async (value, btnEl) => {
        answers[todo[0]] = value;
        todo = todo.slice(1);
        note = '';
        if (todo.length) {
            setQuizProgress(list.length - todo.length, list.length);
            return step();
        }
        if (btnEl)
            btnEl.disabled = true;
        try {
            const res = await (await fetch('/api/quiz', { method: 'POST', headers, body: JSON.stringify({ answers }) })).json();
            if (res.greeting) {
                setQuizProgress(1, 1);
                return letters(res.greeting);
            }
            todo = res.wrong;
            note = `${todo.length} ta javob xato. Yana bir urinib ko‘ring, hihi`;
            setQuizProgress(list.length - todo.length, list.length);
            step();
        }
        catch {
            showToast('Ulanib bo‘lmadi', 'error');
        }
        finally {
            if (btnEl)
                btnEl.disabled = false;
        }
    };
    const step = () => {
        const item = list[todo[0]];
        setQuizProgress(list.length - todo.length, list.length);
        body.replaceChildren(make('small', note), make('p', item.q));
        if (item.options) {
            item.options.forEach((text, i) => { const b = make('button', text, 'main'); b.onclick = () => { void answer(i, b); }; body.append(b); });
        }
        else {
            const field = document.createElement('input');
            field.placeholder = item.placeholder ?? '';
            const ok = make('button', 'Yuborish', 'main');
            ok.onclick = () => { void answer(field.value, ok); };
            field.onkeydown = e => { if (e.key === 'Enter') {
                e.preventDefault();
                void answer(field.value, ok);
            } };
            body.append(field, ok);
        }
    };
    // Kirish savoli: "Noto‘g‘ri" tugmasi qochib ketadi
    const yes = make('button', 'To‘g‘ri', 'main'), no = make('button', 'Noto‘g‘ri');
    yes.onclick = step;
    no.tabIndex = -1;
    no.onpointerenter = no.onpointerdown = () => { no.classList.add('gone'); no.onanimationend = () => { no.replaceWith(make('p', 'Hihi, qochib ketdi! Iloj yo‘q 😜')); }; };
    body.replaceChildren(make('p', '🐧 Sizga pingvinchadan xabar bor!\n\nBizning birinchi yozishmalarimiz, to‘liq tanishuvimiz bo‘lgan sanalarga ham yaqinlashdik, to‘g‘rimi?'), yes, no);
}
const quizDlg = $('quiz');
$('closeQuiz').onclick = () => { if (quizDlg.open)
    quizDlg.close(); removeOverlay('quiz'); };
quizDlg.addEventListener('close', () => removeOverlay('quiz'));
quizDlg.addEventListener('click', e => { if (e.target === quizDlg)
    quizDlg.close(); });
// Restore valid authenticated session across refreshes & browser Back navigation
(() => {
    const saved = readSession();
    if (!saved)
        return;
    role = saved.role;
    pick(saved.role);
    enter(saved.token, saved.role);
    // Silently verify token with backend; only clear if server explicitly returns 401
    void fetch('/api/me', { headers: { Authorization: saved.token } }).then(res => {
        if (res.status === 401) {
            clearSession();
            window.dispatchEvent(new Event('bampin:expired'));
        }
    }).catch(() => { });
})();
