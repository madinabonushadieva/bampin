"use strict";
function weatherMeta(code, isDay) {
    if (code === 0)
        return { kind: 'clear', label: 'Ochiq osmon', emoji: isDay ? '☀️' : '🌙' };
    if (code <= 3)
        return { kind: 'cloudy', label: code === 1 ? 'Kam bulutli' : 'Bulutli', emoji: isDay ? '⛅' : '☁️' };
    if (code === 45 || code === 48)
        return { kind: 'fog', label: 'Tuman', emoji: '🌫️' };
    if ((code >= 71 && code <= 77) || code === 85 || code === 86)
        return { kind: 'snow', label: 'Qor yog‘moqda', emoji: '❄️' };
    if (code >= 95)
        return { kind: 'storm', label: 'Momaqaldiroq', emoji: '⛈️' };
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82))
        return { kind: 'rain', label: 'Yomg‘ir', emoji: '🌧️' };
    return { kind: 'cloudy', label: 'O‘zgaruvchan', emoji: '🌤️' };
}
function seasonMeta(month) {
    if (month < 2 || month === 11)
        return { id: 'winter', label: 'Qish' };
    if (month < 5)
        return { id: 'spring', label: 'Bahor' };
    if (month < 8)
        return { id: 'summer', label: 'Yoz' };
    return { id: 'autumn', label: 'Kuz' };
}
function haversineKm(a, b) {
    const rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad;
    const dLon = (b.lon - a.lon) * rad;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}
function fmtLocalClock(tz) {
    try {
        return new Intl.DateTimeFormat('uz-UZ', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    }
    catch {
        const d = new Date();
        return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
}
const SNOW_STAGES = [
    'Qor uyumini boshing — birinchi shar tayyorlaymiz!',
    'Pastki katta qor shari tayyor',
    'O‘rta qor shari qo‘yildi',
    'Qorboboning boshi qo‘yildi',
    'Ko‘zlar va sabzi burun qo‘yildi',
    'Sharf va qo‘llar taqildi',
    'Shlyapa qo‘yildi — qorbobo tayyor! 🎉',
];
let audioCtx = null;
function playTone(kind) {
    if (localStorage.getItem('sound') === 'off')
        return;
    try {
        if (!audioCtx) {
            const Ctor = window.AudioContext || window.webkitAudioContext;
            if (!Ctor)
                return;
            audioCtx = new Ctor();
        }
        if (audioCtx.state === 'suspended')
            void audioCtx.resume();
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        if (kind === 'msg') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(660, now);
            osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
            osc.start(now);
            osc.stop(now + 0.19);
        }
        else if (kind === 'snowball') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(340, now);
            osc.frequency.exponentialRampToValueAtTime(140, now + 0.12);
            gain.gain.setValueAtTime(0.09, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
            osc.start(now);
            osc.stop(now + 0.15);
        }
        else {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(523, now);
            osc.frequency.setValueAtTime(659, now + 0.07);
            osc.frequency.setValueAtTime(784, now + 0.14);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
            osc.start(now);
            osc.stop(now + 0.31);
        }
    }
    catch { /* sound unavailable */ }
}
let deferredInstall = null;
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => { });
    });
}
window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstall = e;
    const btn = document.getElementById('installApp');
    if (btn)
        btn.hidden = false;
});
window.addEventListener('appinstalled', () => {
    deferredInstall = null;
    const btn = document.getElementById('installApp');
    if (btn)
        btn.hidden = true;
});
function extras(socket, me, opts) {
    const installBtn = document.getElementById('installApp');
    if (installBtn) {
        installBtn.hidden = !deferredInstall;
        installBtn.onclick = async () => {
            if (!deferredInstall)
                return;
            await deferredInstall.prompt();
            await deferredInstall.userChoice.catch(() => null);
            deferredInstall = null;
            installBtn.hidden = true;
        };
    }
    const say = (text) => {
        if (!text)
            return;
        const toast = document.getElementById('toast');
        if (toast && typeof showToast === 'function') {
            showToast(text, 'info');
            return;
        }
        const el = document.getElementById('info');
        if (el) {
            el.textContent = text;
            el.hidden = false;
        }
    };
    const other = me === 'bembi' ? 'Pingvincha' : 'Bembicha';
    // Theme
    const applyTheme = (mode) => {
        document.body.classList.toggle('light', mode === 'light');
        localStorage.setItem('theme', mode);
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta)
            meta.content = mode === 'light' ? '#bfe0ff' : '#0f0a18';
        const themeToggle = document.getElementById('setTheme');
        if (themeToggle)
            themeToggle.checked = mode === 'light';
        const themeLabel = document.getElementById('setThemeLabel');
        if (themeLabel)
            themeLabel.textContent = mode === 'light' ? 'Yorug‘' : 'Tungi';
    };
    applyTheme(localStorage.getItem('theme') === 'light' ? 'light' : 'dark');
    // Sound
    const applySound = (on) => {
        localStorage.setItem('sound', on ? 'on' : 'off');
        const sw = document.getElementById('setSound');
        if (sw)
            sw.checked = on;
        const lbl = document.getElementById('setSoundLabel');
        if (lbl)
            lbl.textContent = on ? 'Yoqilgan' : 'O‘chirilgan';
    };
    applySound(localStorage.getItem('sound') !== 'off');
    // Notifications
    const isNotifyEnabled = () => localStorage.getItem('notifyEnabled') !== 'off' && 'Notification' in window && Notification.permission === 'granted';
    const updateNotifyUI = (msg) => {
        const sw = document.getElementById('setNotify');
        const lbl = document.getElementById('setNotifyLabel');
        const supported = 'Notification' in window && 'serviceWorker' in navigator;
        if (!supported) {
            if (sw) {
                sw.checked = false;
                sw.disabled = true;
            }
            if (lbl)
                lbl.textContent = msg ?? 'Qo‘llab-quvvatlanmaydi';
            return;
        }
        const granted = Notification.permission === 'granted';
        const on = granted && localStorage.getItem('notifyEnabled') !== 'off';
        if (sw)
            sw.checked = on;
        if (lbl)
            lbl.textContent = msg ?? (Notification.permission === 'denied' ? 'Brauzerda bloklangan' : on ? 'Yoqilgan' : 'O‘chirilgan');
    };
    const toggleNotify = async (wantOn) => {
        if (!('Notification' in window) || !('serviceWorker' in navigator)) {
            updateNotifyUI('Qo‘llab-quvvatlanmaydi');
            say('Bu qurilmada bildirishnoma ishlamaydi');
            return;
        }
        const turnOn = wantOn ?? !isNotifyEnabled();
        if (!turnOn) {
            localStorage.setItem('notifyEnabled', 'off');
            updateNotifyUI('O‘chirilgan');
            say('Bildirishnoma o‘chirildi');
            return;
        }
        try {
            await navigator.serviceWorker.register('sw.js');
            const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
            if (perm === 'granted') {
                localStorage.setItem('notifyEnabled', 'on');
                updateNotifyUI('Yoqilgan');
                say('Bildirishnoma yoqildi');
            }
            else {
                localStorage.setItem('notifyEnabled', 'off');
                updateNotifyUI('Ruxsat berilmadi');
                say('Ruxsat berilmadi');
            }
        }
        catch {
            updateNotifyUI('Ishlamaydi');
            say('Bu qurilmada bildirishnoma ishlamaydi');
        }
    };
    updateNotifyUI();
    socket.on('message', async (m) => {
        if (m.from === me)
            return;
        playTone('msg');
        if (!document.hidden || !isNotifyEnabled())
            return;
        try {
            const reg = await navigator.serviceWorker.ready;
            await reg.showNotification('Bampin', {
                body: m.text ? `${other}: ${m.text.slice(0, 80)}` : `${other}dan yangi xabar`,
                icon: 'img/icon-192.png',
            });
        }
        catch { /* ignore notification error */ }
    });
    // Season particles (festive override on birthdays!)
    const BIRTHDAYS = [
        { month: 12, day: 29, name: 'Bembicha', title: 'Bembichaning tug‘ilgan kuni' },
        { month: 1, day: 22, name: 'Pingvincha', title: 'Pingvinchaning tug‘ilgan kuni' },
    ];
    const getNextBirthday = (b, now) => {
        const isToday = now.getMonth() + 1 === b.month && now.getDate() === b.day;
        let target = new Date(now.getFullYear(), b.month - 1, b.day, 0, 0, 0, 0);
        if (!isToday && target.getTime() <= now.getTime()) {
            target = new Date(now.getFullYear() + 1, b.month - 1, b.day, 0, 0, 0, 0);
        }
        return { target, isToday, msLeft: Math.max(0, target.getTime() - now.getTime()) };
    };
    const month = new Date().getMonth();
    const baseIcon = month < 2 || month === 11 ? '❄' : month < 5 ? '🌸' : month < 8 ? '✨' : '🍂';
    const festiveIcons = ['🎉', '✨', '🎈', '🎂', '💖'];
    const isBirthdayToday = () => {
        const now = new Date();
        return BIRTHDAYS.some(b => now.getMonth() + 1 === b.month && now.getDate() === b.day);
    };
    const drop = (char, cls) => {
        const el = document.createElement('span');
        el.className = cls;
        el.textContent = char;
        el.style.left = `${Math.random() * 95}vw`;
        document.body.append(el);
        el.onanimationend = () => el.remove();
    };
    const particleTimer = window.setInterval(() => {
        if (document.hidden || $('world').hidden)
            return;
        const ch = isBirthdayToday() ? festiveIcons[Math.floor(Math.random() * festiveIcons.length)] : baseIcon;
        drop(ch, 'fall');
    }, 850);
    // Snow play screen (real-time snowball fight + collaborative snowman)
    const snowDialog = document.getElementById('snowDialog');
    const openSnow = document.getElementById('openSnow');
    const closeSnow = document.getElementById('closeSnow');
    const snowStageEl = document.getElementById('snowStage');
    const snowCountEl = document.getElementById('snowCount');
    const snowFeedEl = document.getElementById('snowFeed');
    const snowScoreEl = document.getElementById('snowScore');
    const snowArena = document.getElementById('snowArena');
    const buildBtn = document.getElementById('buildSnowman');
    const resetBtn = document.getElementById('resetSnowman');
    const throwBtn = document.getElementById('throwSnowball');
    const otherRole = me === 'bembi' ? 'pingvin' : 'bembi';
    const renderSnow = (s) => {
        const sm = document.getElementById('snowmanSvg');
        if (sm)
            sm.dataset.stage = String(s.stage);
        if (snowCountEl)
            snowCountEl.textContent = `${s.stage} / 6 qism`;
        if (snowStageEl) {
            const who = s.lastBy ? (s.lastBy === me ? 'Siz' : other) : '';
            snowStageEl.textContent = s.stage > 0 && who
                ? `${SNOW_STAGES[s.stage]} (${who})`
                : SNOW_STAGES[s.stage];
        }
        if (snowScoreEl) {
            snowScoreEl.textContent = `Qor otishlar — Siz: ${s.throws[me]} • ${other}: ${s.throws[otherRole]}`;
        }
        if (buildBtn) {
            buildBtn.disabled = s.stage >= 6;
            buildBtn.textContent = s.stage >= 6 ? 'Qorbobo tayyor!' : 'Qism qo‘shish';
        }
        if (resetBtn)
            resetBtn.hidden = s.stage === 0;
    };
    const animateSnowball = (from) => {
        playTone('snowball');
        if (!snowArena) {
            for (let i = 0; i < 8; i++)
                drop('⚪', 'throw');
            return;
        }
        const ball = document.createElement('span');
        ball.className = from === 'pingvin' ? 'fly-ball from-left' : 'fly-ball from-right';
        ball.textContent = '⚪';
        snowArena.append(ball);
        ball.onanimationend = () => {
            ball.remove();
            const targetPet = snowArena.querySelector(from === 'pingvin' ? '.snow-pet.right' : '.snow-pet.left');
            if (targetPet) {
                targetPet.classList.remove('hit');
                void targetPet.offsetWidth;
                targetPet.classList.add('hit');
            }
            const splat = document.createElement('span');
            splat.className = from === 'pingvin' ? 'splat right' : 'splat left';
            splat.textContent = '❄️';
            snowArena.append(splat);
            splat.onanimationend = () => splat.remove();
        };
    };
    let prevStage = -1;
    const celebrateSnowman = () => {
        const emojis = ['🎉', '✨', '❄️', '💖', '⛄'];
        for (let i = 0; i < 14; i++) {
            const el = document.createElement('span');
            el.className = 'throw';
            el.textContent = emojis[i % emojis.length];
            el.style.left = `${8 + Math.random() * 84}vw`;
            el.style.animationDelay = `${Math.random() * 0.4}s`;
            el.onanimationend = () => el.remove();
            document.body.append(el);
        }
    };
    socket.on('snow:state', s => {
        renderSnow(s);
        if (prevStage >= 0 && s.stage > prevStage) {
            playTone('snowman');
            if (s.stage === 6) {
                if (snowFeedEl)
                    snowFeedEl.textContent = 'Tabriklaymiz! Birgalikda qorbobo yasadingiz! 🎉';
                celebrateSnowman();
            }
            else if (snowFeedEl)
                snowFeedEl.textContent = `${s.lastBy === me ? 'Siz' : other} qorboboga qism qo‘shdi!`;
        }
        else if (prevStage > 0 && s.stage === 0 && snowFeedEl) {
            snowFeedEl.textContent = `${s.lastBy === me ? 'Siz' : other} yangi qorbobo boshladi`;
        }
        prevStage = s.stage;
    });
    socket.on('snow:throw', d => {
        animateSnowball(d.from);
        if (snowFeedEl) {
            snowFeedEl.textContent = d.from === me ? `Siz ${other}ga qor otdingiz!` : `${other} sizga qor otdi! ❄️`;
        }
        if (d.from !== me && snowDialog && !snowDialog.open) {
            say(`${other} sizga qor otdi! ❄️`);
        }
    });
    socket.on('play', kind => {
        if (kind === 'snowball')
            animateSnowball(otherRole);
        if (kind === 'snowman')
            playTone('snowman');
    });
    if (openSnow && snowDialog) {
        openSnow.onclick = () => { if (!snowDialog.open)
            snowDialog.showModal(); pushOverlay('snowDialog', () => { if (snowDialog.open)
            snowDialog.close(); }); };
        snowDialog.onclose = () => removeOverlay('snowDialog');
        snowDialog.onclick = e => { if (e.target === snowDialog)
            snowDialog.close(); };
    }
    if (closeSnow && snowDialog)
        closeSnow.onclick = () => { if (snowDialog.open)
            snowDialog.close(); removeOverlay('snowDialog'); };
    if (throwBtn)
        throwBtn.onclick = () => socket.emit('snow:throw');
    if (buildBtn)
        buildBtn.onclick = () => socket.emit('snow:build');
    let resetArmed = false;
    let resetTimer = null;
    if (resetBtn) {
        resetBtn.onclick = () => {
            if (!resetArmed) {
                resetArmed = true;
                resetBtn.textContent = 'Tasdiqlash uchun yana bosing';
                resetBtn.classList.add('armed');
                if (resetTimer !== null)
                    clearTimeout(resetTimer);
                resetTimer = window.setTimeout(() => {
                    resetArmed = false;
                    resetBtn.textContent = 'Yangi qorbobo boshlash';
                    resetBtn.classList.remove('armed');
                }, 3500);
                return;
            }
            resetArmed = false;
            if (resetTimer !== null)
                clearTimeout(resetTimer);
            resetBtn.textContent = 'Yangi qorbobo boshlash';
            resetBtn.classList.remove('armed');
            socket.emit('snow:reset');
        };
    }
    if (snowArena) {
        const partnerImg = snowArena.querySelector(otherRole === 'pingvin' ? '.snow-pet.left' : '.snow-pet.right');
        if (partnerImg)
            partnerImg.onclick = () => socket.emit('snow:throw');
    }
    // Location on/off
    let watch = null;
    const updateGeoUI = (on, note) => {
        const sw = document.getElementById('setGeo');
        const lbl = document.getElementById('setGeoLabel');
        if (sw)
            sw.checked = on;
        if (lbl)
            lbl.textContent = note ?? (on ? 'Yoqilgan' : 'O‘chirilgan');
    };
    const stopGeo = () => {
        if (watch !== null) {
            navigator.geolocation.clearWatch(watch);
            watch = null;
        }
        localStorage.setItem('geoEnabled', 'off');
        socket.emit('geo', null);
        updateGeoUI(false);
        say('Lokatsiya o‘chirildi');
    };
    const startGeo = () => {
        if (!('geolocation' in navigator)) {
            updateGeoUI(false, 'Qo‘llab-quvvatlanmaydi');
            say('Bu qurilmada lokatsiya ishlamaydi');
            return;
        }
        if (watch !== null)
            return;
        localStorage.setItem('geoEnabled', 'on');
        updateGeoUI(true, 'Aniqlanmoqda...');
        say('Lokatsiya aniqlanmoqda...');
        watch = navigator.geolocation.watchPosition(p => {
            updateGeoUI(true, 'Yoqilgan');
            socket.emit('geo', { lat: p.coords.latitude, lon: p.coords.longitude });
        }, () => {
            updateGeoUI(false, 'Ruxsat berilmadi');
            localStorage.setItem('geoEnabled', 'off');
            watch = null;
            say('Lokatsiyaga ruxsat berilmadi');
        }, { enableHighAccuracy: false, maximumAge: 60000 });
    };
    if (localStorage.getItem('geoEnabled') === 'on')
        startGeo();
    else
        updateGeoUI(false);
    // City & real weather (Open-Meteo) + distance + dynamic season/weather scene
    let latestPlaces = {};
    let cachedWeather = {};
    let cityLoading = false;
    let cityError = '';
    const cityDialog = document.getElementById('cityDialog');
    const openCity = document.getElementById('openCity');
    const closeCity = document.getElementById('closeCity');
    const cityScene = document.getElementById('cityScene');
    const citySceneLabel = document.getElementById('citySceneLabel');
    const cityDistance = document.getElementById('cityDistance');
    const cityCards = document.getElementById('cityCards');
    const cityEnableBtn = document.getElementById('cityEnableGeo');
    const cityDisableBtn = document.getElementById('cityDisableGeo');
    const cityRefreshBtn = document.getElementById('cityRefresh');
    const fetchCityWeather = async (g) => {
        const [wRes, cRes] = await Promise.all([
            fetch(`https://api.open-meteo.com/v1/forecast?latitude=${g.lat.toFixed(3)}&longitude=${g.lon.toFixed(3)}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day,relative_humidity_2m&timezone=auto`),
            fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${g.lat.toFixed(3)}&longitude=${g.lon.toFixed(3)}&localityLanguage=uz`).catch(() => null),
        ]);
        if (!wRes.ok)
            throw new Error('weather');
        const wData = await wRes.json();
        const cur = wData.current;
        const code = cur?.weather_code ?? 0;
        const isDay = (cur?.is_day ?? 1) === 1;
        const meta = weatherMeta(code, isDay);
        let city = `${g.lat.toFixed(2)}, ${g.lon.toFixed(2)}`;
        if (cRes && cRes.ok) {
            const cData = await cRes.json();
            city = cData.city || cData.locality || cData.principalSubdivision || cData.countryName || city;
        }
        return {
            city,
            temp: Math.round(cur?.temperature_2m ?? 0),
            feels: Math.round(cur?.apparent_temperature ?? 0),
            humidity: Math.round(cur?.relative_humidity_2m ?? 0),
            wind: Math.round(cur?.wind_speed_10m ?? 0),
            code,
            isDay,
            timezone: wData.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
            kind: meta.kind,
            label: meta.label,
            emoji: meta.emoji,
            updatedAt: g.updatedAt,
        };
    };
    const renderCity = () => {
        if (!cityCards || !cityScene || !citySceneLabel || !cityDistance)
            return;
        const mine = latestPlaces[me];
        const theirs = latestPlaces[otherRole];
        const myW = cachedWeather[me];
        const theirW = cachedWeather[otherRole];
        const lead = myW ?? theirW;
        const season = seasonMeta(new Date().getMonth());
        const weatherKind = lead?.kind ?? 'clear';
        const dayMode = lead ? (lead.isDay ? 'day' : 'night') : (new Date().getHours() >= 7 && new Date().getHours() < 19 ? 'day' : 'night');
        cityScene.dataset.season = season.id;
        cityScene.dataset.weather = weatherKind;
        cityScene.dataset.day = dayMode;
        citySceneLabel.textContent = lead
            ? `${season.label} • ${lead.label} • ${lead.isDay ? 'Kunduz' : 'Tun'}`
            : `${season.label} • ${dayMode === 'day' ? 'Kunduz' : 'Tun'}`;
        if (mine && theirs) {
            const km = haversineKm(mine, theirs);
            let distText = km < 0.3
                ? 'Yonma-yonsizlar! Uchrashyapsizlarmi? 🥹'
                : km < 1
                    ? `Oralaringiz: ${Math.round(km * 1000)} metr`
                    : `Oralaringiz: ${Math.round(km)} km`;
            if (myW && theirW) {
                const parseTzMins = (tz) => {
                    try {
                        const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date());
                        const get = (t) => Number(parts.find(p => p.type === t)?.value ?? 0);
                        return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute')) / 60000;
                    }
                    catch {
                        return null;
                    }
                };
                const m1 = parseTzMins(myW.timezone);
                const m2 = parseTzMins(theirW.timezone);
                if (m1 !== null && m2 !== null && Math.abs(m2 - m1) >= 30) {
                    const hrs = Math.round(Math.abs(m2 - m1) / 30) / 2;
                    distText += ` • Vaqt farqi: ${hrs} soat`;
                }
            }
            cityDistance.textContent = distText;
        }
        else if (!mine && !theirs) {
            cityDistance.textContent = 'Masofani ko‘rish uchun ikkingiz ham joylashuvni yoqing';
        }
        else {
            cityDistance.textContent = mine
                ? `${other} joylashuvini hali yoqmagan`
                : 'Masofani ko‘rish uchun o‘z joylashuvingizni yoqing';
        }
        if (cityEnableBtn)
            cityEnableBtn.hidden = Boolean(mine) || watch !== null;
        if (cityDisableBtn)
            cityDisableBtn.hidden = !mine && watch === null;
        const buildCard = (title, r) => {
            const card = document.createElement('div');
            card.className = 'city-card';
            const w = cachedWeather[r];
            const place = latestPlaces[r];
            const head = document.createElement('div');
            head.className = 'city-card-head';
            const titleWrap = document.createElement('div');
            titleWrap.className = 'city-card-id';
            const av = new Image();
            av.src = r === 'bembi' ? 'img/bembi.png' : 'img/pingvin.png';
            av.alt = r === 'bembi' ? 'Bembicha' : 'Pingvincha';
            av.className = 'city-avatar';
            const name = document.createElement('strong');
            name.textContent = title;
            titleWrap.append(av, name);
            const clock = document.createElement('span');
            clock.className = 'city-clock';
            clock.textContent = w ? fmtLocalClock(w.timezone) : '--:--';
            head.append(titleWrap, clock);
            card.append(head);
            if (!place) {
                const empty = document.createElement('p');
                empty.className = 'city-empty';
                empty.textContent = 'Joylashuv o‘chirilgan';
                card.append(empty);
            }
            else if (cityLoading && !w) {
                const loading = document.createElement('p');
                loading.className = 'city-empty';
                loading.textContent = 'Ob-havo yuklanmoqda...';
                card.append(loading);
            }
            else if (w) {
                const main = document.createElement('div');
                main.className = 'city-main';
                const temp = document.createElement('span');
                temp.className = 'city-temp';
                temp.textContent = `${w.emoji} ${w.temp}°C`;
                const placeName = document.createElement('span');
                placeName.className = 'city-name';
                placeName.textContent = w.city;
                main.append(temp, placeName);
                const desc = document.createElement('small');
                desc.className = 'city-desc';
                desc.textContent = `${w.label} • His qilinishi ${w.feels}°C`;
                const extra = document.createElement('small');
                extra.className = 'city-desc';
                extra.textContent = `Namlik ${w.humidity}% • Shamol ${w.wind} km/soat`;
                card.append(main, desc, extra);
            }
            else {
                const err = document.createElement('p');
                err.className = 'city-empty';
                err.textContent = cityError || 'Ob-havo yuklanmadi';
                card.append(err);
            }
            return card;
        };
        cityCards.replaceChildren(buildCard('Sizning shahringiz', me), buildCard(`${other} shahri`, otherRole));
    };
    const refreshWeather = async () => {
        const entries = [];
        if (latestPlaces[me])
            entries.push([me, latestPlaces[me]]);
        if (latestPlaces[otherRole])
            entries.push([otherRole, latestPlaces[otherRole]]);
        if (!entries.length) {
            cachedWeather = {};
            cityError = '';
            renderCity();
            return;
        }
        cityLoading = true;
        cityError = '';
        renderCity();
        try {
            const results = await Promise.all(entries.map(async ([r, g]) => [r, await fetchCityWeather(g)]));
            cachedWeather = {};
            for (const [r, w] of results)
                cachedWeather[r] = w;
            const parts = [];
            if (cachedWeather[me])
                parts.push(`${cachedWeather[me].temp}°C`);
            const cityHint = document.getElementById('cityHint');
            if (cityHint)
                cityHint.textContent = cachedWeather[me] ? `${cachedWeather[me].emoji} ${cachedWeather[me].temp}°C` : (cachedWeather[otherRole] ? `${cachedWeather[otherRole].emoji} ${cachedWeather[otherRole].temp}°C` : '');
            if (cachedWeather[otherRole])
                parts.push(`${other}da ${cachedWeather[otherRole].temp}°C`);
            if (latestPlaces[me] && latestPlaces[otherRole]) {
                const km = haversineKm(latestPlaces[me], latestPlaces[otherRole]);
                parts.push(km < 0.3 ? 'Uchrashyapsizlarmi? 🥹' : `${Math.round(km)} km`);
            }
            if (parts.length)
                say(parts.join(' • '));
        }
        catch {
            cityError = 'Ob-havo ma’lumotini yuklab bo‘lmadi';
            say('Ob-havo yuklanmadi');
        }
        finally {
            cityLoading = false;
            renderCity();
        }
    };
    socket.on('geo', all => {
        latestPlaces = all;
        void refreshWeather();
    });
    if (openCity && cityDialog) {
        openCity.onclick = () => {
            renderCity();
            if (!cityDialog.open)
                cityDialog.showModal();
            pushOverlay('cityDialog', () => { if (cityDialog.open)
                cityDialog.close(); });
            if (Object.keys(latestPlaces).length && !Object.keys(cachedWeather).length)
                void refreshWeather();
        };
        cityDialog.onclose = () => removeOverlay('cityDialog');
        cityDialog.onclick = e => { if (e.target === cityDialog)
            cityDialog.close(); };
    }
    if (closeCity && cityDialog)
        closeCity.onclick = () => { if (cityDialog.open)
            cityDialog.close(); removeOverlay('cityDialog'); };
    if (cityEnableBtn)
        cityEnableBtn.onclick = () => startGeo();
    if (cityDisableBtn)
        cityDisableBtn.onclick = () => stopGeo();
    if (cityRefreshBtn)
        cityRefreshBtn.onclick = () => { void refreshWeather(); };
    const clockTimer = window.setInterval(() => { if (cityDialog?.open)
        renderCity(); }, 15000);
    // Settings dialog wiring
    const settings = document.getElementById('settings');
    const openSettings = document.getElementById('openSettings');
    const closeSettings = document.getElementById('closeSettings');
    if (openSettings && settings) {
        openSettings.onclick = () => {
            updateNotifyUI();
            if (!settings.open)
                settings.showModal();
            pushOverlay('settings', () => { if (settings.open)
                settings.close(); });
        };
        settings.onclose = () => removeOverlay('settings');
        settings.onclick = e => { if (e.target === settings)
            settings.close(); };
    }
    if (closeSettings && settings)
        closeSettings.onclick = () => { if (settings.open)
            settings.close(); removeOverlay('settings'); };
    const setTheme = document.getElementById('setTheme');
    if (setTheme)
        setTheme.onchange = () => applyTheme(setTheme.checked ? 'light' : 'dark');
    const setNotify = document.getElementById('setNotify');
    if (setNotify)
        setNotify.onchange = () => { void toggleNotify(setNotify.checked); };
    const setGeo = document.getElementById('setGeo');
    if (setGeo)
        setGeo.onchange = () => { if (setGeo.checked)
            startGeo();
        else
            stopGeo(); };
    const setSound = document.getElementById('setSound');
    if (setSound)
        setSound.onchange = () => { applySound(setSound.checked); if (setSound.checked)
            playTone('msg'); };
    // Settings account card, start date, and explicit logout confirmation
    const accountAvatar = document.getElementById('accountAvatar');
    const accountName = document.getElementById('accountName');
    const accountMeta = document.getElementById('accountMeta');
    if (accountAvatar)
        accountAvatar.src = me === 'bembi' ? 'img/bembi.png' : 'img/pingvin.png';
    if (accountName)
        accountName.textContent = me === 'bembi' ? 'Bembicha' : 'Pingvincha';
    if (accountMeta) {
        const saved = readSession();
        if (saved) {
            const d = new Date(saved.expiresAt);
            const expText = !Number.isNaN(d.getTime())
                ? `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()} gacha faol`
                : 'Faol sessiya';
            accountMeta.textContent = `Sessiya: ${expText}`;
        }
        else {
            accountMeta.textContent = 'Faol sessiya';
        }
    }
    const startDateInput = document.getElementById('setStartDate');
    const saveStartDateBtn = document.getElementById('saveStartDate');
    if (saveStartDateBtn && startDateInput) {
        saveStartDateBtn.onclick = () => {
            const val = startDateInput.value.trim();
            saveStartDateBtn.disabled = true;
            socket.emit('meta:startDate', val || null, ok => {
                saveStartDateBtn.disabled = false;
                if (ok)
                    showToast(val ? 'Tanishgan sana saqlandi!' : 'Sana tozalandi', 'ok');
                else
                    showToast('Sana noto‘g‘ri kiritilgan', 'error');
            });
        };
    }
    const cleanup = () => {
        clearInterval(particleTimer);
        clearInterval(clockTimer);
        clearInterval(bdayTimer);
        if (resetTimer !== null)
            clearTimeout(resetTimer);
        if (watch !== null) {
            navigator.geolocation.clearWatch(watch);
            watch = null;
        }
    };
    const setLogout = document.getElementById('setLogout');
    const logoutConfirm = document.getElementById('logoutConfirm');
    const logoutCancel = document.getElementById('logoutCancel');
    const logoutConfirmBtn = document.getElementById('logoutConfirmBtn');
    if (setLogout && logoutConfirm) {
        setLogout.onclick = () => {
            logoutConfirm.hidden = false;
            setLogout.hidden = true;
        };
    }
    if (logoutCancel && logoutConfirm && setLogout) {
        logoutCancel.onclick = () => {
            logoutConfirm.hidden = true;
            setLogout.hidden = false;
        };
    }
    if (logoutConfirmBtn) {
        logoutConfirmBtn.onclick = () => {
            if (logoutConfirm)
                logoutConfirm.hidden = true;
            if (setLogout)
                setLogout.hidden = false;
            cleanup();
            if (settings?.open)
                settings.close();
            removeOverlay('settings');
            opts?.onLogout();
        };
    }
    // Birthdays (12-29, 01-22) with segmented live countdown & festive wallpaper
    const bdayBar = document.getElementById('birthdayBar');
    const bdayMain = document.getElementById('bdayMain');
    const bdayTimerRow = document.getElementById('bdayTimerRow');
    const bdaySub = document.getElementById('bdaySub');
    const renderBdaySegs = (ms) => {
        if (!bdayTimerRow)
            return;
        const total = Math.floor(ms / 1000);
        const d = Math.floor(total / 86400);
        const h = Math.floor((total % 86400) / 3600);
        const m = Math.floor((total % 3600) / 60);
        const s = total % 60;
        const p = (n) => String(n).padStart(2, '0');
        const items = d > 0
            ? [[String(d), 'kun'], [p(h), 'soat'], [p(m), 'daq'], [p(s), 'son']]
            : [[p(h), 'soat'], [p(m), 'daq'], [p(s), 'son']];
        const frag = document.createDocumentFragment();
        for (const [val, lbl] of items) {
            const box = document.createElement('span');
            box.className = 'bday-seg';
            const strong = document.createElement('b');
            strong.textContent = val;
            const small = document.createElement('em');
            small.textContent = lbl;
            box.append(strong, small);
            frag.append(box);
        }
        bdayTimerRow.replaceChildren(frag);
    };
    const updateBirthdays = () => {
        const now = new Date();
        const list = BIRTHDAYS.map(b => ({ ...b, ...getNextBirthday(b, now) }))
            .sort((a, b) => (a.isToday === b.isToday ? a.msLeft - b.msLeft : a.isToday ? -1 : 1));
        const next = list[0];
        const otherB = list[1];
        document.body.classList.toggle('birthday', next.isToday);
        document.body.classList.toggle('birthday-soon', !next.isToday && next.msLeft <= 3 * 864e5);
        if (!bdayBar || !bdayMain || !bdaySub)
            return;
        bdayBar.classList.toggle('festive', next.isToday);
        if (next.isToday) {
            bdayMain.textContent = `Bugun ${next.title}! Tug‘ilgan kuningiz muborak! 🎉`;
            if (bdayTimerRow)
                bdayTimerRow.hidden = true;
        }
        else {
            bdayMain.textContent = `🎂 ${next.title}`;
            if (bdayTimerRow) {
                bdayTimerRow.hidden = false;
                renderBdaySegs(next.msLeft);
            }
        }
        const otherDays = Math.ceil(otherB.msLeft / 864e5);
        bdaySub.textContent = otherB.isToday
            ? `🎉 ${otherB.title} ham bugun!`
            : `${otherB.title}: ${otherDays} kun qoldi (${String(otherB.day).padStart(2, '0')}.${String(otherB.month).padStart(2, '0')})`;
    };
    updateBirthdays();
    const bdayTimer = window.setInterval(updateBirthdays, 1000);
    // Days together (exact count from saved DB startDate, or respectful ~3 yil fallback from content.ts)
    const daysValue = document.getElementById('daysValue');
    const daysLabel = document.getElementById('daysLabel');
    const daysCard = document.getElementById('daysCard');
    const renderDaysTogether = (startDate) => {
        if (!daysValue || !daysLabel)
            return;
        if (!startDate) {
            daysValue.textContent = '~3 yil';
            daysLabel.textContent = 'Sanani belgilash';
            return;
        }
        const start = new Date(`${startDate}T00:00:00`);
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const diff = Math.max(0, Math.floor((today.getTime() - start.getTime()) / 864e5));
        daysValue.textContent = `${diff.toLocaleString('uz-UZ')} kun`;
        daysLabel.textContent = 'Birga bo‘ldik';
    };
    socket.on('meta', meta => {
        renderDaysTogether(meta?.startDate ?? null);
        const startInput = document.getElementById('setStartDate');
        if (startInput && document.activeElement !== startInput)
            startInput.value = meta?.startDate ?? '';
    });
    if (daysCard && settings) {
        daysCard.onclick = () => {
            updateNotifyUI();
            if (!settings.open)
                settings.showModal();
            pushOverlay('settings', () => { if (settings.open)
                settings.close(); });
            const startInput = document.getElementById('setStartDate');
            if (startInput)
                setTimeout(() => startInput.focus({ preventScroll: false }), 120);
        };
    }
    // Eventlar: public/events.json (tug‘ilgan kunlar faqat #birthdayBar kartasida ko‘rsatiladi)
    const eventPill = document.getElementById('eventPill');
    const eventTitle = document.getElementById('eventTitle');
    const eventSub = document.getElementById('eventSub');
    fetch('events.json').then(r => r.json()).then((list) => {
        const day = (s) => { const [m, d] = s.split('-').map(Number); const now = new Date(); const t = new Date(now.getFullYear(), m - 1, d); if (t.getTime() < new Date(now.toDateString()).getTime())
            t.setFullYear(t.getFullYear() + 1); return Math.round((t.getTime() - new Date(now.toDateString()).getTime()) / 864e5); };
        const next = list
            .filter(e => e.date !== '12-29' && e.date !== '01-22')
            .map(e => ({ ...e, left: day(e.date) }))
            .sort((a, b) => a.left - b.left)[0];
        if (next && eventPill && eventTitle && eventSub) {
            eventTitle.textContent = next.text;
            eventSub.textContent = next.left ? `${next.left} kun qoldi` : 'Bugun bayram! 🎉';
            eventPill.hidden = false;
        }
    }).catch(() => { });
    return cleanup;
}
