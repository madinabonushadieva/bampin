import { setServers } from 'dns';
setServers(['8.8.8.8', '1.1.1.1']);
import express from 'express';
import { createServer } from 'http';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import path from 'path';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import { questions, greeting } from './content';

type Role = 'pingvin' | 'bembi';
const env = (k: string): string => { const v = process.env[k]; if (!v) throw new Error(`${k} yo‘q`); return v; };
['PINGVIN_ANSWER', 'PINGVIN_PASSWORD', 'BEMBI_ANSWER', 'BEMBI_PASSWORD'].forEach(env);
const secret = env('TOKEN_SECRET');
const same = (a: string, b: string) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
const sign = (s: string) => createHmac('sha256', secret).update(s).digest('hex');
const makeToken = (r: Role) => { const body = `${r}.${Date.now() + 30 * 864e5}`; return `${body}.${sign(body)}`; };
const readToken = (t: unknown): Role | null => {
  const [r, exp, sig] = String(t).split('.');
  return (r === 'pingvin' || r === 'bembi') && sig && same(sig, sign(`${r}.${exp}`)) && Date.now() < Number(exp) ? r : null;
};

const STICKER_CAPTIONS: Record<string, string> = {
  'pingvin-salom': 'Salom!',
  'pingvin-sogindim': 'Sog‘indim 🥺',
  'pingvin-quchoq': 'Quchoq! 🤗',
  'bembi-salom': 'Yaxshimisiz?',
  'bembi-sevgi': 'Sevaman ❤️',
  'bembi-rahmat': 'Rahmat ✨',
  'bembi-xursand': 'Hihihi 😊',
  'logo-bampin': 'Biz ikkimiz 💕',
  'logo-shirin': 'Yoningdaman',
};
interface ReplySnapshot {
  id: string;
  from: Role;
  text: string;
  hasImage: boolean;
  hasVideo: boolean;
  hasAudio?: boolean;
  sticker?: string;
}
interface MessageLean {
  _id: mongoose.Types.ObjectId;
  from?: string | null;
  text?: string | null;
  image?: string | null;
  video?: string | null;
  audio?: string | null;
  audioDur?: number | null;
  sticker?: string | null;
  replyTo?: {
    id?: string | null;
    from?: string | null;
    text?: string | null;
    hasImage?: boolean | null;
    hasVideo?: boolean | null;
    hasAudio?: boolean | null;
    sticker?: string | null;
  } | null;
  readAt?: Date | null;
  createdAt?: Date;
}
interface SerializedMessage {
  id: string;
  from: Role;
  text: string;
  image: string;
  video: string;
  audio: string;
  audioDur: number;
  sticker: string;
  replyTo: ReplySnapshot | null;
  readAt: string | null;
  createdAt: string;
}
const toRole = (v: unknown): Role => (v === 'bembi' ? 'bembi' : 'pingvin');
const serializeMessage = (m: MessageLean): SerializedMessage => ({
  id: String(m._id),
  from: toRole(m.from),
  text: m.text ?? '',
  image: m.image ?? '',
  video: m.video ?? '',
  audio: m.audio ?? '',
  audioDur: typeof m.audioDur === 'number' && Number.isFinite(m.audioDur) ? m.audioDur : 0,
  sticker: m.sticker && STICKER_CAPTIONS[m.sticker] ? m.sticker : '',
  replyTo: m.replyTo && m.replyTo.id
    ? {
      id: m.replyTo.id,
      from: toRole(m.replyTo.from),
      text: (m.replyTo.text ?? '').slice(0, 140),
      hasImage: Boolean(m.replyTo.hasImage),
      hasVideo: Boolean(m.replyTo.hasVideo),
      hasAudio: Boolean(m.replyTo.hasAudio),
      sticker: m.replyTo.sticker && STICKER_CAPTIONS[m.replyTo.sticker] ? m.replyTo.sticker : '',
    }
    : null,
  readAt: m.readAt ? new Date(m.readAt).toISOString() : null,
  createdAt: (m.createdAt ? new Date(m.createdAt) : new Date()).toISOString(),
});

interface MoodDef { key: string; emoji: string; button: string; phrase: string }
const MOODS: Record<string, MoodDef> = {
  xursand: { key: 'xursand', emoji: '😊', button: 'Xursandman', phrase: 'xursand' },
  sogindim: { key: 'sogindim', emoji: '🥺', button: 'Seni sog‘indim', phrase: 'seni sog‘ingan' },
  xafa: { key: 'xafa', emoji: '😔', button: 'Xafa / kayfiyatim yo‘q', phrase: 'xafa' },
  hafaman: { key: 'hafaman', emoji: '😤', button: 'Hafaman', phrase: 'hafa' },
  quchoq: { key: 'quchoq', emoji: '🤗', button: 'Quchoq kerak', phrase: 'quchoq istayapti' },
  charchadim: { key: 'charchadim', emoji: '😴', button: 'Charchadim', phrase: 'charchagan' },
  sevgi: { key: 'sevgi', emoji: '🥰', button: 'Oshiqman', phrase: 'juda baxtli' },
};
interface MoodLean { role: string; key: string; emoji: string; phrase: string; updatedAt: Date }
interface SerializedMood { key: string; emoji: string; phrase: string; updatedAt: string }
const Mood = mongoose.model('Mood', new mongoose.Schema({
  role: { type: String, required: true, unique: true },
  key: { type: String, required: true },
  emoji: { type: String, required: true },
  phrase: { type: String, required: true },
  updatedAt: { type: Date, default: Date.now },
}));
const loadMoods = async (): Promise<Partial<Record<Role, SerializedMood>>> => {
  const docs = await Mood.find().lean<MoodLean[]>();
  const out: Partial<Record<Role, SerializedMood>> = {};
  for (const d of docs) {
    const r = toRole(d.role);
    out[r] = { key: d.key, emoji: d.emoji, phrase: d.phrase, updatedAt: new Date(d.updatedAt).toISOString() };
  }
  return out;
};

interface SnowLean {
  key: string;
  stage: number;
  lastBy: string;
  throws?: { pingvin?: number; bembi?: number } | null;
  updatedAt: Date;
}
interface SerializedSnow {
  stage: number;
  lastBy: Role | null;
  throws: { pingvin: number; bembi: number };
  updatedAt: string;
}
const Snow = mongoose.model('Snow', new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  stage: { type: Number, default: 0 },
  lastBy: { type: String, default: '' },
  throws: {
    pingvin: { type: Number, default: 0 },
    bembi: { type: Number, default: 0 },
  },
  updatedAt: { type: Date, default: Date.now },
}));
const serializeSnow = (doc: SnowLean | null): SerializedSnow => ({
  stage: Math.max(0, Math.min(6, doc?.stage ?? 0)),
  lastBy: doc?.lastBy === 'bembi' || doc?.lastBy === 'pingvin' ? doc.lastBy : null,
  throws: { pingvin: doc?.throws?.pingvin ?? 0, bembi: doc?.throws?.bembi ?? 0 },
  updatedAt: (doc?.updatedAt ? new Date(doc.updatedAt) : new Date()).toISOString(),
});
const loadSnow = async (): Promise<SerializedSnow> => {
  const doc = await Snow.findOne({ key: 'main' }).lean<SnowLean | null>();
  return serializeSnow(doc);
};

interface PlaceLean { role: string; lat: number; lon: number; updatedAt: Date }
interface SerializedPlace { lat: number; lon: number; updatedAt: string }
const Place = mongoose.model('Place', new mongoose.Schema({
  role: { type: String, required: true, unique: true },
  lat: { type: Number, required: true },
  lon: { type: Number, required: true },
  updatedAt: { type: Date, default: Date.now },
}));
const loadPlaces = async (): Promise<Partial<Record<Role, SerializedPlace>>> => {
  const docs = await Place.find().lean<PlaceLean[]>();
  const out: Partial<Record<Role, SerializedPlace>> = {};
  for (const d of docs) {
    out[toRole(d.role)] = { lat: d.lat, lon: d.lon, updatedAt: new Date(d.updatedAt).toISOString() };
  }
  return out;
};

interface ConfigLean { key: string; startDate?: string | null; updatedAt?: Date }
interface SerializedMeta { startDate: string | null }
const Config = mongoose.model('Config', new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  startDate: { type: String, default: null },
  updatedAt: { type: Date, default: Date.now },
}));
const START_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isValidStartDate = (s: unknown): s is string => {
  if (typeof s !== 'string' || !START_DATE_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00`);
  return !Number.isNaN(d.getTime()) && d.getTime() <= Date.now() + 864e5;
};
const loadMeta = async (): Promise<SerializedMeta> => {
  const doc = await Config.findOne({ key: 'relationship' }).lean<ConfigLean | null>();
  return { startDate: doc?.startDate && isValidStartDate(doc.startDate) ? doc.startDate : null };
};

const Message = mongoose.model('Message', new mongoose.Schema({
  from: String,
  text: String,
  image: String,
  video: String,
  audio: String,
  audioDur: Number,
  sticker: String,
  replyTo: {
    id: String,
    from: String,
    text: String,
    hasImage: Boolean,
    hasVideo: Boolean,
    hasAudio: Boolean,
    sticker: String,
  },
  readAt: { type: Date, default: null },
}, { timestamps: true }));
const PAGE_SIZE = 30;
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, '../public')));
app.use('/vendor/emoji-picker', express.static(path.join(__dirname, '../node_modules/emoji-picker-element')));
app.use('/vendor/emoji-data', express.static(path.join(__dirname, '../node_modules/emoji-picker-element-data/en/emojibase')));

const tries = new Map<string, { n: number; until: number }>();
app.post('/api/login', (req, res) => {
  const ip = req.ip ?? '';
  const t = tries.get(ip);
  if (t && t.n >= 5 && Date.now() < t.until) return void res.status(429).json({ error: '15 daqiqadan keyin urinib ko‘ring' });
  const role: Role = req.body?.role === 'bembi' ? 'bembi' : 'pingvin';
  const P = role.toUpperCase();
  const okA = same(String(req.body?.answer ?? '').trim().toLowerCase(), env(`${P}_ANSWER`).toLowerCase());
  const okP = same(String(req.body?.password ?? '').trim(), env(`${P}_PASSWORD`));
  if (!okA || !okP) {
    tries.set(ip, { n: t && Date.now() < t.until ? t.n + 1 : 1, until: Date.now() + 9e5 });
    return void res.status(401).json({ error: `Siz ${role === 'bembi' ? 'Bembicha' : 'Pingvincha'} emassiz!` });
  }
  tries.delete(ip);
  const token = makeToken(role);
  const exp = Number(token.split('.')[1]);
  res.json({ token, role, expiresAt: exp });
});

app.get('/api/me', (req, res) => {
  const raw = req.headers.authorization;
  const role = readToken(raw);
  if (!role) return void res.status(401).json({ error: 'Sessiya tugagan' });
  const exp = Number(String(raw).split('.')[1]);
  res.json({ role, expiresAt: Number.isFinite(exp) ? exp : null });
});

const giftOpen = () => Date.now() >= Date.parse(process.env.GIFT_FROM ?? '2026-12-29T00:00:00+05:00');
app.get('/api/quiz', (req, res) => {
  const role = readToken(req.headers.authorization);
  if (!role) return void res.sendStatus(401);
  if (role === 'bembi' && !giftOpen()) return void res.json({ locked: true });
  res.json({ questions: questions.map(({ q, options, placeholder }) => ({ q, options, placeholder })) });
});
app.post('/api/quiz', (req, res) => {
  const role = readToken(req.headers.authorization);
  if (!role || (role === 'bembi' && !giftOpen())) return void res.sendStatus(401);
  const a: unknown[] = Array.isArray(req.body.answers) ? req.body.answers : [];
  const wrong = questions.flatMap((x, i) => {
    const ok = x.options ? a[i] === x.correct : /^ha.*jonimdanortiq/.test(String(a[i]).toLowerCase().replace(/[^a-z]/g, ''));
    return ok ? [] : [i];
  });
  res.json(wrong.length ? { wrong } : { greeting });
});

const http = createServer(app);
const io = new Server(http, { maxHttpBufferSize: 8e6 });
const online = () => [...io.sockets.sockets.values()].map(s => s.data.role as Role);
io.use((s, next) => { const r = readToken(s.handshake.auth.token); if (!r) return next(new Error('auth')); s.data.role = r; next(); });
io.on('connection', async socket => {
  const me = socket.data.role as Role;
  const partner: Role = me === 'bembi' ? 'pingvin' : 'bembi';
  const MAX_AUDIO_BASE64_LEN = 2_800_000; // ~2 MB raw audio (60s voice is typically < 600 KB)
  const AUDIO_DATA_URL_RE = /^data:audio\/(webm|mp4)(?:;codecs=[a-zA-Z0-9.,_-]+)?;base64,[A-Za-z0-9+/=]+$/;
  socket.on('send', async (m: { text?: unknown; image?: unknown; video?: unknown; audio?: unknown; audioDur?: unknown; sticker?: unknown; replyToId?: unknown }, done?: (ok: boolean) => void) => {
    const text = typeof m?.text === 'string' ? m.text.trim().slice(0, 2000) : '';
    const image = typeof m?.image === 'string' && m.image.startsWith('data:image/jpeg;base64,') ? m.image : '';
    const video = typeof m?.video === 'string' && /^data:video\/(mp4|webm);base64,/.test(m.video) ? m.video : '';
    const rawAudio = typeof m?.audio === 'string' ? m.audio : '';
    const hasInvalidAudio = Boolean(rawAudio) && (rawAudio.length > MAX_AUDIO_BASE64_LEN || !AUDIO_DATA_URL_RE.test(rawAudio));
    if (hasInvalidAudio) return void done?.(false);
    const audio = rawAudio;
    const rawDur = typeof m?.audioDur === 'number' && Number.isFinite(m.audioDur) ? m.audioDur : 0;
    const audioDur = audio ? Math.max(0, Math.min(60, Math.round(rawDur))) : 0;
    const sticker = typeof m?.sticker === 'string' && STICKER_CAPTIONS[m.sticker] ? m.sticker : '';
    if (!text && !image && !video && !audio && !sticker) return void done?.(false);
    let replyTo: ReplySnapshot | null = null;
    if (typeof m?.replyToId === 'string' && mongoose.Types.ObjectId.isValid(m.replyToId)) {
      const target = await Message.findById(m.replyToId).lean<MessageLean | null>();
      if (target) {
        replyTo = {
          id: String(target._id),
          from: toRole(target.from),
          text: (target.text ?? '').slice(0, 140),
          hasImage: Boolean(target.image),
          hasVideo: Boolean(target.video),
          hasAudio: Boolean(target.audio),
          sticker: target.sticker && STICKER_CAPTIONS[target.sticker] ? target.sticker : '',
        };
      }
    }
    try {
      const created = await Message.create({ from: me, text, image, video, audio, audioDur, sticker, replyTo });
      io.emit('message', serializeMessage(created as unknown as MessageLean));
      done?.(true);
    } catch { done?.(false); }
  });
  socket.on('typing', (isTyping: unknown) => {
    socket.broadcast.emit('typing', { from: me, typing: Boolean(isTyping) });
  });
  socket.on('read', async () => {
    try {
      const now = new Date();
      const res = await Message.updateMany(
        { from: partner, $or: [{ readAt: null }, { readAt: { $exists: false } }] },
        { $set: { readAt: now } },
      );
      if (res.modifiedCount > 0) {
        io.emit('read', { by: me, at: now.toISOString() });
      }
      socket.emit('unread', 0);
    } catch (e) { console.error(e); }
  });
  socket.on('delete', async (id: unknown, done?: (ok: boolean) => void) => {
    if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) return void done?.(false);
    try {
      const deleted = await Message.findOneAndDelete({ _id: id, from: me });
      if (!deleted) return void done?.(false);
      io.emit('deleted', { id });
      done?.(true);
    } catch { done?.(false); }
  });
  socket.on('more', async (beforeIso: unknown, done?: (res: { messages: SerializedMessage[]; hasMore: boolean }) => void) => {
    const d = typeof beforeIso === 'string' ? new Date(beforeIso) : null;
    if (!d || Number.isNaN(d.getTime())) return void done?.({ messages: [], hasMore: false });
    try {
      const docs = await Message.find({ createdAt: { $lt: d } }).sort({ createdAt: -1 }).limit(PAGE_SIZE + 1).lean<MessageLean[]>();
      const hasMore = docs.length > PAGE_SIZE;
      const slice = hasMore ? docs.slice(0, PAGE_SIZE) : docs;
      done?.({ messages: slice.reverse().map(serializeMessage), hasMore });
    } catch { done?.({ messages: [], hasMore: false }); }
  });
  socket.on('meta:startDate', async (val: unknown, done?: (ok: boolean) => void) => {
    try {
      if (val === null || val === '') {
        await Config.findOneAndUpdate(
          { key: 'relationship' },
          { $set: { startDate: null, updatedAt: new Date() } },
          { upsert: true, new: true },
        );
      } else if (isValidStartDate(val)) {
        await Config.findOneAndUpdate(
          { key: 'relationship' },
          { $set: { startDate: val, updatedAt: new Date() } },
          { upsert: true, new: true },
        );
      } else {
        return void done?.(false);
      }
      io.emit('meta', await loadMeta());
      done?.(true);
    } catch { done?.(false); }
  });
  socket.on('mood', async (key: unknown, done?: (ok: boolean) => void) => {
    const def = typeof key === 'string' ? MOODS[key] : undefined;
    if (!def) return void done?.(false);
    try {
      await Mood.findOneAndUpdate(
        { role: socket.data.role },
        { role: socket.data.role, key: def.key, emoji: def.emoji, phrase: def.phrase, updatedAt: new Date() },
        { upsert: true, new: true },
      );
      io.emit('moods', await loadMoods());
      done?.(true);
    } catch { done?.(false); }
  });
  socket.on('snow:throw', async () => {
    try {
      const incField = me === 'bembi' ? 'throws.bembi' : 'throws.pingvin';
      const doc = await Snow.findOneAndUpdate(
        { key: 'main' },
        { $inc: { [incField]: 1 }, $set: { updatedAt: new Date() } },
        { upsert: true, new: true },
      ).lean<SnowLean>();
      io.emit('snow:throw', { from: me });
      io.emit('snow:state', serializeSnow(doc));
    } catch (e) { console.error(e); }
  });
  socket.on('snow:build', async () => {
    try {
      const cur = await Snow.findOne({ key: 'main' }).lean<SnowLean | null>();
      const nextStage = Math.min(6, (cur?.stage ?? 0) + 1);
      const doc = await Snow.findOneAndUpdate(
        { key: 'main' },
        { $set: { stage: nextStage, lastBy: me, updatedAt: new Date() } },
        { upsert: true, new: true },
      ).lean<SnowLean>();
      io.emit('snow:state', serializeSnow(doc));
    } catch (e) { console.error(e); }
  });
  socket.on('snow:reset', async () => {
    try {
      const doc = await Snow.findOneAndUpdate(
        { key: 'main' },
        { $set: { stage: 0, lastBy: me, updatedAt: new Date() } },
        { upsert: true, new: true },
      ).lean<SnowLean>();
      io.emit('snow:state', serializeSnow(doc));
    } catch (e) { console.error(e); }
  });
  socket.on('play', (k: unknown) => { if (k === 'snowball' || k === 'snowman') socket.broadcast.emit('play', k); });
  socket.on('geo', async (g: { lat?: unknown; lon?: unknown } | null) => {
    try {
      if (g && typeof g.lat === 'number' && typeof g.lon === 'number' && g.lat >= -90 && g.lat <= 90 && g.lon >= -180 && g.lon <= 180) {
        await Place.findOneAndUpdate(
          { role: me },
          { role: me, lat: g.lat, lon: g.lon, updatedAt: new Date() },
          { upsert: true, new: true },
        );
      } else {
        await Place.deleteOne({ role: me });
      }
      io.emit('geo', await loadPlaces());
    } catch (e) { console.error(e); }
  });
  socket.on('disconnect', () => {
    socket.broadcast.emit('typing', { from: me, typing: false });
    io.emit('online', online());
  });
  io.emit('online', online());
  try {
    socket.emit('meta', await loadMeta());
    socket.emit('moods', await loadMoods());
    socket.emit('snow:state', await loadSnow());
    socket.emit('geo', await loadPlaces());
    const [docs, unread] = await Promise.all([
      Message.find().sort({ createdAt: -1 }).limit(PAGE_SIZE + 1).lean<MessageLean[]>(),
      Message.countDocuments({ from: partner, $or: [{ readAt: null }, { readAt: { $exists: false } }] }),
    ]);
    const hasMore = docs.length > PAGE_SIZE;
    const slice = hasMore ? docs.slice(0, PAGE_SIZE) : docs;
    socket.emit('unread', unread);
    socket.emit('history', slice.reverse().map(serializeMessage));
    socket.emit('hasMore', hasMore);
  } catch (e) { console.error(e); }
});

http.listen(Number(process.env.PORT) || 3000, () => console.log('Sayt: http://localhost:' + (process.env.PORT || 3000)));
mongoose.connect(env('MONGO_URI'))
  .then(() => console.log('Baza ulandi'))
  .catch(e => { console.error('Baza ulanmadi:', e.message); process.exit(1); });
