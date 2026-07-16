/**
 * ═══════════════════════════════════════════════════════════════
 *  PREMIUM MUSIC BOT — Kazagumo + Shoukaku (Lavalink)
 *  discord.js v14 • CommonJS • by enuisho
 * ═══════════════════════════════════════════════════════════════
 *  UPDATE:
 *   - Prefix case-insensitive (GO!play / Go!Play / go!PLAY semua jalan)
 *   - SEMUA balasan bot pakai embed dengan skema warna (lihat COLORS)
 * ═══════════════════════════════════════════════════════════════
 *  .env: DISCORD_TOKEN, SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET,
 *        LAVALINK_URL, LAVALINK_AUTH, LAVALINK_SECURE, PREFIX
 * ═══════════════════════════════════════════════════════════════
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client, GatewayIntentBits, EmbedBuilder, PermissionsBitField, ActivityType, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');
const { Kazagumo } = require('kazagumo');
const KazagumoSpotify = require('kazagumo-spotify');
const { Connectors } = require('shoukaku');

/* ═══════════════════════════════════════════════════════════════
 *  🎨 EMOJI  (ganti sesukamu, custom Discord: '<:nama:123>' / '<a:nama:123>')
 * ═══════════════════════════════════════════════════════════════ */
const EMOJI = {
  play:      '<:play:1524111184851243069>',
  pause:     '<:pause:1524111421804253275>',
  resume:    '<:resume:1524111424975278241>',
  skip:      '<:skip:1524111452091453592>',
  back:      '<:back:1524110983516127423>',
  stop:      '<:stop:1524111212042915872>',
  music:     '<:music:1524111397531815957>',
  note:      '<:note:1524111459926147315>',
  disc:      '<:disc:1524111010930364576>',
  queue:     '<:queue:1524111098918338731>',
  playlist:  '<:playlist:1524111435599319285>',
  loopOff:   '<:loopOff:1524111157248659628>',
  loopOne:   '<:loopOne:1524111170921959508>',
  loopAll:   '<:loopAll:1524111080966586500>',
  shuffle:   '<:shuffle:1524111438682263672>',
  volUp:     '<:volUp:1524111225422745704>',
  volDown:   '<:volDown:1524111130153455757>',
  mute:      '<:mute:1524111445820969101>',
  add:       '<:add:1524110969624723586>',
  insert:    '<:insert:1524111053187846244>',
  remove:    '<:remove:1524111113661321346>',
  clear:     '<:clear:1524110997202407425>',
  move:      '<:move:1524111094912647328>',
  jump:      '<:jump:1524111418897600713>',
  seek:      '<:seek:1524111449704763442>',
  autoplay:  '<:autoplay:1524111405442273471>',
  filter:    '<:filter:1524111367760646304>',
  owner:     '<:owner:1524111474103025784>',
  transfer:  '<:transfer:1524111391747739861>',
  history:   '<:history:1524111024708386868>',
  search:    '<:search:1524111198382198814>',
  stay:      '<:stay:1524111465819279561>',
  live:      '<:live:1524111381425684494>',
  link:      '<:link:1524111067372851411>',
  time:      '<:time:1524111463416074412>',
  ping:      '<:ping:1524111411339329647>',
  lyric:     '<:lyric:1524111432382283897>',
  info:      '<:info:1524111039048712313>',
  success:   '<:success:1524111479979245722>',
  error:     '<:error:1524111354057981992>',
  warn:      '<:warn:1524111477554806991>',
  deny:      '<:deny:1524111143394607255>',
};

/* ═══════════════════════════════════════════════════════════════
 *  🎨 WARNA EMBED  <-- GANTI DI SINI
 *  Catatan: 0x000000 (hitam murni) dianggap "no color" oleh Discord,
 *  jadi hitam pakai 0x0A0A0A biar tetap kelihatan gelap.
 * ═══════════════════════════════════════════════════════════════ */
const COLORS = {
  grey:   0x99AAB5,   // help, ping, queue, history, info umum (default)
  black:  0x0A0A0A,   // now playing / play music
  green:  0x57F287,   // aksi sukses (skip, pause, add, volume, dll)
  red:    0xED4245,   // error
  yellow: 0xFEE75C,   // peringatan
};

/* ═══════════════════════════════════════════════════════════════
 *  🎨 TEMA
 * ═══════════════════════════════════════════════════════════════ */
const THEME = {
  footer: 'Premium Music • enuisho',
};

/* ═══════════════════════════════════════════════════════════════
 *  ⚙️ PREFIX
 * ═══════════════════════════════════════════════════════════════ */
const DEFAULT_PREFIX = process.env.PREFIX || 'go!';
// ── Sistem prefix: prefix server (bisa banyak) + prefix self per-user (lintas server) ──
const PREFIX_FILE = path.join(__dirname, 'prefixes.json');
let prefixStore = { servers: {}, users: {} }; // servers[guildId]=[..] ; users[userId]={prefixes:[..],combine:bool}
try {
  const loaded = JSON.parse(fs.readFileSync(PREFIX_FILE, 'utf8'));
  prefixStore = { servers: loaded.servers || {}, users: loaded.users || {} };
} catch { prefixStore = { servers: {}, users: {} }; }
function savePrefixes() {
  try { fs.writeFileSync(PREFIX_FILE, JSON.stringify(prefixStore, null, 2)); }
  catch (e) { console.error('[Prefix] gagal simpan:', e?.message || e); }
}
// Prefix utama buat ditampilkan di pesan/help
const getPrimaryPrefix = (guildId) => (prefixStore.servers[guildId]?.[0]) || DEFAULT_PREFIX;
// Semua prefix yang berlaku buat user tertentu di server tertentu
function resolvePrefixes(guildId, userId) {
  const server = prefixStore.servers[guildId]?.length ? prefixStore.servers[guildId] : [DEFAULT_PREFIX];
  const u = prefixStore.users[userId];
  if (u && u.prefixes?.length) {
    return u.combine === false ? u.prefixes : [...new Set([...u.prefixes, ...server])];
  }
  return server;
}

/* ═══════════════════════════════════════════════════════════════
 *  ⚙️ PENGATURAN SERVER (announce) — disimpan di settings.json
 *     Tanpa native module, aman buat VPS phone-only. File otomatis
 *     kebikin di folder yang sama dengan gomusic.js.
 * ═══════════════════════════════════════════════════════════════ */
const SETTINGS_FILE = path.join(__dirname, 'settings.json');
const DEFAULT_SETTINGS = {
  textAnnounce: true,                 // kirim pesan "Now Playing" atau tidak
  textAnnounceExtended: false,        // info lebih lengkap (sumber, antrean, volume)
  textAnnounceAutoDelete: false,      // hapus pesan Now Playing saat ganti lagu
  voiceStatusAnnounce: true,          // update status voice channel
  voiceStatusTemplate: '🎵 {title}',  // placeholder: {title} {artist} {duration}
  voiceStatusDefault: '',             // status VC saat tidak ada lagu
};
let settingsStore = {};
try { settingsStore = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')); } catch { settingsStore = {}; }
function saveSettings() {
  try { fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settingsStore, null, 2)); }
  catch (e) { console.error('[Settings] gagal simpan:', e?.message || e); }
}
function getSettings(guildId) {
  return { ...DEFAULT_SETTINGS, ...(settingsStore[guildId] || {}) };
}
function setSetting(guildId, key, value) {
  if (!settingsStore[guildId]) settingsStore[guildId] = {};
  settingsStore[guildId][key] = value;
  saveSettings();
}
// Ganti placeholder di template status VC
function applyTemplate(tpl, track) {
  return String(tpl || '')
    .replace(/\{title\}/gi, track.title || '')
    .replace(/\{artist\}/gi, track.author || '')
    .replace(/\{author\}/gi, track.author || '')
    .replace(/\{duration\}/gi, track.isStream ? 'LIVE' : formatDuration(track.length))
    .slice(0, 100);
}

/* ═══════════════════════════════════════════════════════════════
 *  🤖 CLIENT
 * ═══════════════════════════════════════════════════════════════ */
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

/* ═══════════════════════════════════════════════════════════════
 *  🎧 LAVALINK NODES
 * ═══════════════════════════════════════════════════════════════ */
const Nodes = [{
  name: 'Premium-Node-1',
  url: process.env.LAVALINK_URL || 'localhost:2333',
  auth: process.env.LAVALINK_AUTH || 'youshallnotpass',
  secure: (process.env.LAVALINK_SECURE || 'false') === 'true',
}];

/* ═══════════════════════════════════════════════════════════════
 *  🎵 KAZAGUMO
 * ═══════════════════════════════════════════════════════════════ */
client.manager = new Kazagumo({
  defaultSearchEngine: 'youtube',
  plugins: [
    new KazagumoSpotify({
      clientId: process.env.SPOTIFY_CLIENT_ID,
      clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
      playlistPageLimit: 5,
      albumPageLimit: 5,
    }),
  ],
  send: (guildId, payload) => {
    const guild = client.guilds.cache.get(guildId);
    if (guild) guild.shard.send(payload);
  },
}, new Connectors.DiscordJS(client), Nodes);

/* ═══════════════════════════════════════════════════════════════
 *  🛠️ HELPER EMBED & BALASAN
 * ═══════════════════════════════════════════════════════════════ */
const makeEmbed = (color = COLORS.grey) => new EmbedBuilder().setColor(color);

// Balas teks biasa dalam bentuk embed
const say     = (msg, text, color = COLORS.grey) => msg.reply({ embeds: [makeEmbed(color).setDescription(text)] }).catch(() => {});
const sayOk   = (msg, text) => say(msg, text, COLORS.green);
const sayWarn = (msg, text) => say(msg, text, COLORS.yellow);
const sayErr  = (msg, text) => say(msg, text, COLORS.red);

// Edit sebuah pesan jadi embed (dipakai buat status "Mencari...")
const editSay = (msg, text, color = COLORS.grey) => msg.edit({ embeds: [makeEmbed(color).setDescription(text)] }).catch(() => {});

// Kirim embed ke sebuah channel (dipakai di event, bukan reply)
const sendEmbed = (channelId, text, color = COLORS.grey) => {
  const ch = client.channels.cache.get(channelId);
  ch?.send({ embeds: [makeEmbed(color).setDescription(text)] }).catch(() => {});
};

/* ═══════════════════════════════════════════════════════════════
 *  🛠️ HELPER LAIN
 * ═══════════════════════════════════════════════════════════════ */
function formatDuration(ms) {
  if (!ms || ms < 0 || !isFinite(ms)) return '00:00';
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${p(h)}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}

function parseTime(str) {
  if (!str) return null;
  if (/^\d+$/.test(str)) return parseInt(str, 10) * 1000;
  const parts = str.split(':').map(Number);
  if (parts.some((n) => isNaN(n))) return null;
  if (parts.length === 2) return (parts[0] * 60 + parts[1]) * 1000;
  if (parts.length === 3) return (parts[0] * 3600 + parts[1] * 60 + parts[2]) * 1000;
  return null;
}

function progressBar(current, total, size = 22) {
  if (!total) return `${EMOJI.live} LIVE`;
  const ratio = Math.min(Math.max(current / total, 0), 1);
  const pos = Math.round(size * ratio);
  let bar = '';
  for (let i = 0; i < size; i++) bar += i === pos ? '🔘' : '▬';
  return bar;
}

const loopMeta = {
  none:  { emoji: EMOJI.loopOff, label: 'MATI' },
  track: { emoji: EMOJI.loopOne, label: 'LAGU INI' },
  queue: { emoji: EMOJI.loopAll, label: 'SATU QUEUE' },
};

// Validasi umum. Mengembalikan string peringatan (null = lolos)
function guard(message, player, opts = {}) {
  const { voice = true, exist = true, same = true } = opts;
  const memberVC = message.member?.voice?.channel;
  if (voice && !memberVC) return `${EMOJI.warn} Join voice channel dulu ya.`;
  if (exist && (!player || !player.queue.current)) return `${EMOJI.warn} Lagi nggak ada musik yang diputar.`;
  if (same && player && memberVC && memberVC.id !== player.voiceId) {
    return `${EMOJI.warn} Kamu harus di voice channel yang sama dengan bot.`;
  }
  return null;
}

async function setVCStatus(channelId, text) {
  // discord.js belum punya method setVoiceStatus, jadi kita panggil REST API langsung.
  const vc = client.channels.cache.get(channelId);
  if (!vc || !vc.isVoiceBased?.()) return;
  try {
    await client.rest.put(`/channels/${channelId}/voice-status`, {
      body: { status: text ? String(text).slice(0, 500) : null },
    });
  } catch (e) {
    // Kalau muncul "Missing Permissions", bot belum punya izin "Set Voice Channel Status".
    console.error('[VC Status] gagal set status:', e?.rawError?.message || e?.message || e);
  }
}

/* ═══════════════════════════════════════════════════════════════
 *  🎤 LIRIK (LRCLIB — gratis, tanpa API key, tanpa dependency)
 * ═══════════════════════════════════════════════════════════════ */
// Bersihkan judul YouTube dari embel-embel biar match lirik lebih akurat
function cleanTitle(title) {
  return (title || '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\{[^}]*\}/g, '')
    .replace(/\b(official|music|video|lyrics?|audio|visualizer|mv|hd|hq|4k|remaster(?:ed)?|explicit|clip|performance)\b/gi, '')
    .replace(/[|].*/, '')
    .replace(/\s+/g, ' ')
    .trim();
}
function cleanArtist(author) {
  return (author || '')
    .replace(/\s*-\s*topic$/i, '')
    .replace(/\s*vevo$/i, '')
    .replace(/\s*official\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}
// Buang timestamp [00:12.34] dari lirik synced -> jadi teks biasa
function stripLrc(lrc) {
  return (lrc || '')
    .replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
// Ambil data lirik dari LRCLIB (beberapa fallback biar gampang ketemu)
async function fetchLyrics(title, artist, duration, rawQuery) {
  const base = 'https://lrclib.net/api';
  const headers = { 'User-Agent': 'gomusic Discord music bot' };
  const getJson = async (url) => {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await fetch(url, { headers, signal: ctrl.signal });
      if (!r.ok) return null;
      return await r.json();
    } catch { return null; } finally { clearTimeout(to); }
  };

  // 1) exact get (pakai durasi kalau ada -> paling akurat)
  if (artist && title) {
    const q = new URLSearchParams({ artist_name: artist, track_name: title });
    if (duration) q.set('duration', String(duration));
    const got = await getJson(`${base}/get?${q.toString()}`);
    if (got && (got.plainLyrics || got.syncedLyrics || got.instrumental)) return got;

    const q2 = new URLSearchParams({ artist_name: artist, track_name: title });
    const got2 = await getJson(`${base}/get?${q2.toString()}`);
    if (got2 && (got2.plainLyrics || got2.syncedLyrics || got2.instrumental)) return got2;
  }

  // 2) fuzzy search
  const searchQ = (rawQuery || `${artist} ${title}`.trim() || title).trim();
  if (searchQ) {
    const arr = await getJson(`${base}/search?q=${encodeURIComponent(searchQ)}`);
    if (Array.isArray(arr) && arr.length) return arr.find((x) => x.plainLyrics || x.syncedLyrics) || arr[0];
  }

  // 3) kalau judul formatnya "Artis - Judul", coba pisah
  if (title && title.includes(' - ')) {
    const [a, t] = title.split(' - ');
    const arr2 = await getJson(`${base}/search?artist_name=${encodeURIComponent(a.trim())}&track_name=${encodeURIComponent(t.trim())}`);
    if (Array.isArray(arr2) && arr2.length) return arr2.find((x) => x.plainLyrics || x.syncedLyrics) || arr2[0];
  }
  return null;
}
// Pecah lirik jadi halaman <= 3800 char (patah di baris)
function paginateLyrics(text, size = 3800) {
  const pages = [];
  let cur = '';
  for (const line of String(text).split('\n')) {
    if ((cur + line + '\n').length > size) {
      if (cur) pages.push(cur.trimEnd());
      cur = '';
      if (line.length > size) {
        for (let i = 0; i < line.length; i += size) pages.push(line.slice(i, i + size));
        continue;
      }
    }
    cur += line + '\n';
  }
  if (cur.trim()) pages.push(cur.trimEnd());
  return pages.length ? pages : ['(kosong)'];
}

/* ═══════════════════════════════════════════════════════════════
 *  🤖 AUTOPLAY
 * ═══════════════════════════════════════════════════════════════ */
async function runAutoplay(player) {
  const track = player.data.get('current');
  if (!track) return false;

  const requester = track.requester || client.user;
  const src = (track.sourceName || '').toLowerCase();
  const query = (src.includes('youtube') && track.identifier)
    ? `https://www.youtube.com/watch?v=${track.identifier}&list=RD${track.identifier}`
    : `${track.author || ''} ${track.title}`.trim();

  const res = await client.manager.search(query, { requester }).catch(() => null);
  if (!res || !res.tracks?.length) return false;

  const history = new Set(player.data.get('autoplayHistory') || []);
  if (track.identifier) history.add(track.identifier);

  const next = res.tracks.find((t) => t.identifier && !history.has(t.identifier))
    || res.tracks[Math.floor(Math.random() * res.tracks.length)];
  if (!next) return false;

  if (next.identifier) history.add(next.identifier);
  player.data.set('autoplayHistory', [...history].slice(-100));

  player.queue.add(next);
  if (!player.playing && !player.paused) player.play();
  return true;
}

/* ═══════════════════════════════════════════════════════════════
 *  📡 EVENT NODE LAVALINK
 * ═══════════════════════════════════════════════════════════════ */
client.manager.shoukaku.on('ready', (name) => console.log(`[Lavalink] ✅ Node "${name}" siap.`));
client.manager.shoukaku.on('error', (name, err) => console.error(`[Lavalink] ❌ Node "${name}":`, err?.message || err));
client.manager.shoukaku.on('close', (name, code) => console.warn(`[Lavalink] ⚠️  Node "${name}" tertutup (code ${code}).`));
client.manager.shoukaku.on('disconnect', (name) => console.warn(`[Lavalink] ⚠️  Node "${name}" terputus.`));
client.manager.shoukaku.on('reconnecting', (name) => console.warn(`[Lavalink] 🔄 Node "${name}" reconnect...`));

/* ═══════════════════════════════════════════════════════════════
 *  🎶 EVENT PLAYER
 * ═══════════════════════════════════════════════════════════════ */
client.manager.on('playerStart', (player, track) => {
  const t = player.data.get('emptyTimeout');
  if (t) { clearTimeout(t); player.data.delete('emptyTimeout'); }

  const prev = player.data.get('current');
  if (prev && prev.identifier !== track.identifier) {
    const hist = player.data.get('history') || [];
    hist.push(prev);
    player.data.set('history', hist.slice(-25));
  }
  player.data.set('current', track);

  const s = getSettings(player.guildId);

  // hapus pesan Now Playing sebelumnya kalau auto-delete aktif
  const oldMsg = player.data.get('npMessage');
  if (oldMsg && s.textAnnounceAutoDelete) { oldMsg.delete().catch(() => {}); player.data.delete('npMessage'); }

  if (s.textAnnounce) {
    const channel = client.channels.cache.get(player.textId);
    if (channel) {
      // Bersihkan judul & artis dari embel-embel (official video, lyrics, dll)
      let title = cleanTitle(track.title) || track.title || 'Unknown';
      const artist = cleanArtist(track.author) || track.author || '';
      if (artist) {
        const esc = artist.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        title = title.replace(new RegExp(`^\\s*${esc}\\s*[-–—:]\\s*`, 'i'), '').trim() || title;
      }

      let embed;
      if (s.textAnnounceExtended) {
        // Mode lengkap (kalau textextended ON)
        embed = makeEmbed(COLORS.black)
          .setAuthor({ name: 'Now Playing' })
          .setTitle(title.slice(0, 250))
          .setURL(track.uri || null)
          .addFields(
            { name: 'Artis',   value: (artist || 'Unknown').slice(0, 100), inline: true },
            { name: 'Durasi',  value: track.isStream ? `${EMOJI.live} LIVE` : formatDuration(track.length), inline: true },
            { name: 'Diminta', value: `<@${track.requester?.id || client.user.id}>`, inline: true },
            { name: 'Sumber',  value: track.sourceName || '-', inline: true },
            { name: 'Antrean', value: `${player.queue.length} lagu menunggu`, inline: true },
          );
        if (track.thumbnail) embed.setThumbnail(track.thumbnail);
      } else {
        // Mode minimal (default) — gaya seperti foto: "Started playing **Judul by Artis**"
        const label = artist ? `${title} by ${artist}` : title;
        const linked = track.uri ? `[${label}](${track.uri})` : label;
        embed = makeEmbed(COLORS.black).setDescription(`Started playing **${linked}**`);
      }

      channel.send({ embeds: [embed] })
        .then((m) => player.data.set('npMessage', m))
        .catch(() => {});
    }
  }

  if (s.voiceStatusAnnounce) setVCStatus(player.voiceId, applyTemplate(s.voiceStatusTemplate, track));
});

client.manager.on('playerEmpty', async (player) => {
  // Lagi muat playlist Spotify: queue kosong sesaat itu wajar, jangan kirim "selesai"/timer keluar
  if (player.data.get('loadingPlaylist')) return;
  if (player.data.get('autoplay')) {
    const ok = await runAutoplay(player).catch(() => false);
    if (ok) return;
    sendEmbed(player.textId, `${EMOJI.autoplay} Autoplay nggak nemu lagu terkait.`, COLORS.grey);
  }

  const s = getSettings(player.guildId);
  setVCStatus(player.voiceId, s.voiceStatusDefault || '');
  const oldMsg = player.data.get('npMessage');
  if (oldMsg && s.textAnnounceAutoDelete) { oldMsg.delete().catch(() => {}); player.data.delete('npMessage'); }
  if (player.data.get('247')) return;

  sendEmbed(player.textId, `${EMOJI.success} Antrean selesai. Bot keluar dalam 30 detik kalau nggak ada lagu baru.`, COLORS.grey);
  const timeout = setTimeout(() => {
    const p = client.manager.players.get(player.guildId);
    if (p && !p.queue.current && p.queue.length === 0 && !p.data.get('247')) p.destroy();
  }, 30000);
  player.data.set('emptyTimeout', timeout);
});

client.manager.on('playerException', (player, data) => {
  console.error('[Player] Exception:', data?.exception || data);
  sendEmbed(player.textId, `${EMOJI.error} Ada masalah pas mutar lagu ini, gue skip ya.`, COLORS.red);
  try { player.skip(); } catch { /* ignore */ }
});

client.manager.on('playerStuck', (player) => {
  sendEmbed(player.textId, `${EMOJI.warn} Lagu nyangkut, gue skip.`, COLORS.yellow);
  try { player.skip(); } catch { /* ignore */ }
});

/* ═══════════════════════════════════════════════════════════════
 *  🔊 AUTO-LEAVE
 * ═══════════════════════════════════════════════════════════════ */
client.on('voiceStateUpdate', (oldState) => {
  const player = client.manager.players.get(oldState.guild.id);
  if (!player) return;
  const vc = client.channels.cache.get(player.voiceId);
  if (!vc) return;

  const humans = vc.members.filter((m) => !m.user.bot).size;

  if (humans === 0 && !player.data.get('247')) {
    if (player.data.get('leaveTimeout')) return;
    const timeout = setTimeout(() => {
      const stillEmpty = vc.members.filter((m) => !m.user.bot).size === 0;
      if (stillEmpty && !player.data.get('247')) {
        sendEmbed(player.textId, `${EMOJI.info} VC kosong, gue keluar dulu buat hemat resource.`, COLORS.grey);
        player.destroy();
      }
    }, 30000);
    player.data.set('leaveTimeout', timeout);
  } else {
    const t = player.data.get('leaveTimeout');
    if (t) { clearTimeout(t); player.data.delete('leaveTimeout'); }
  }
});

/* ═══════════════════════════════════════════════════════════════
 *  🎛️ FILTER
 * ═══════════════════════════════════════════════════════════════ */
const FILTERS = {
  off:       {},
  bassboost: { equalizer: [
    { band: 0, gain: 0.6 }, { band: 1, gain: 0.55 }, { band: 2, gain: 0.45 },
    { band: 3, gain: 0.3 }, { band: 4, gain: 0.15 },
  ]},
  nightcore: { timescale: { speed: 1.2, pitch: 1.2, rate: 1 } },
  vaporwave: { timescale: { speed: 0.85, pitch: 0.9, rate: 1 }, tremolo: { depth: 0.3, frequency: 14 } },
  '8d':      { rotation: { rotationHz: 0.2 } },
  karaoke:   { karaoke: { level: 1, monoLevel: 1, filterBand: 220, filterWidth: 100 } },
  soft:      { lowPass: { smoothing: 20 } },
  treble:    { equalizer: [
    { band: 10, gain: 0.4 }, { band: 11, gain: 0.45 }, { band: 12, gain: 0.5 }, { band: 13, gain: 0.55 },
  ]},
};

/* ═══════════════════════════════════════════════════════════════
 *  🎧 RESOLUSI PLAYLIST/ALBUM SPOTIFY (via halaman EMBED, tanpa API/credential)
 *     Spotify (2026) memblokir akses isi playlist lewat Client Credentials API,
 *     jadi kita baca dari halaman embed publik. Jalan buat playlist PUBLIC.
 * ═══════════════════════════════════════════════════════════════ */
// Cari objek yang punya trackList di dalam JSON (tahan perubahan struktur)
function findEntity(obj, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 8) return null;
  if (Array.isArray(obj.trackList)) return obj;
  for (const k of Object.keys(obj)) {
    const f = findEntity(obj[k], depth + 1);
    if (f) return f;
  }
  return null;
}
let _spToken = { v: null, exp: 0 };
async function getSpotifyToken() {
  if (_spToken.v && Date.now() < _spToken.exp) return _spToken.v;
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) return null;
  const auth = Buffer.from(`${id}:${secret}`).toString('base64');
  const r = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  }).catch(() => null);
  const j = r && r.ok ? await r.json().catch(() => null) : null;
  if (!j?.access_token) return null;
  _spToken = { v: j.access_token, exp: Date.now() + ((j.expires_in || 3600) - 60) * 1000 };
  return _spToken.v;
}

// Metode 1: Spotify Web API resmi (paling reliable buat playlist buatan user)
async function fetchViaApi(type, id) {
  const token = await getSpotifyToken();
  if (!token) return { error: 'kredensial Spotify kosong/invalid di .env', items: [] };
  const headers = { Authorization: `Bearer ${token}` };
  let name = type[0].toUpperCase() + type.slice(1);
  const items = [];
  let totalMs = 0;
  let next = `https://api.spotify.com/v1/${type}s/${id}/tracks?limit=100`;
  let pages = 0;
  let httpErr = null;
  while (next && pages < 10) {
    const resp = await fetch(next, { headers }).catch(() => null);
    if (!resp) { httpErr = 'nggak bisa konek ke Spotify API'; break; }
    if (!resp.ok) {
      httpErr = `Spotify API balikin ${resp.status}` + (resp.status === 404 ? ' (playlist editorial/milik-Spotify diblokir API, atau ID salah)' : resp.status === 401 ? ' (token invalid)' : resp.status === 429 ? ' (kena rate limit)' : '');
      break;
    }
    const page = await resp.json().catch(() => null);
    if (!page) break;
    for (const it of (page.items || [])) {
      const t = it.track || it;
      if (!t || !t.name || t.is_local) continue;
      const artist = (t.artists || []).map((a) => a.name).join(', ');
      items.push(artist ? `${artist} - ${t.name}` : t.name);
      totalMs += t.duration_ms || 0;
    }
    next = page.next;
    pages++;
  }
  if (items.length) {
    const meta = await fetch(`https://api.spotify.com/v1/${type}s/${id}`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (meta?.name) name = meta.name;
    const image = meta?.images?.[0]?.url || null;
    return { name, items, totalMs, image };
  }
  return { error: httpErr || 'kosong dari API', items: [] };
}

// Metode 2: Embed scraping (fallback tanpa kredensial — buat playlist editorial)
async function fetchViaEmbed(type, id) {
  const html = await fetch(`https://open.spotify.com/embed/${type}/${id}`, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
  }).then((r) => (r.ok ? r.text() : null)).catch(() => null);
  if (!html) return { error: 'embed nggak bisa diakses', items: [] };
  const sc = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!sc) return { error: 'struktur embed Spotify berubah', items: [] };
  let data;
  try { data = JSON.parse(sc[1]); } catch { return { error: 'embed JSON gagal di-parse', items: [] }; }
  const entity = findEntity(data);
  if (!entity || !Array.isArray(entity.trackList)) return { error: 'daftar lagu nggak ketemu di embed', items: [] };
  const name = entity.name || (type[0].toUpperCase() + type.slice(1));
  const items = [];
  let totalMs = 0;
  for (const t of entity.trackList) {
    if (!t) continue;
    const title = t.title || t.name;
    if (!title) continue;
    const artist = t.subtitle || (Array.isArray(t.artists) ? t.artists.map((a) => a.name || a).join(', ') : '');
    items.push(artist ? `${artist} - ${title}` : title);
    totalMs += t.duration || 0;
  }
  const image = entity.coverArt?.sources?.[0]?.url || entity.images?.[0]?.url || null;
  return { name, items, totalMs, image };
}

// Hybrid: coba API resmi dulu, kalau gagal baru embed. Kalau dua-duanya gagal, laporkan error asli.
async function fetchSpotifyList(url) {
  const m = url.match(/(playlist|album)[/:]([A-Za-z0-9]+)/i);
  if (!m) return { error: 'format link Spotify nggak dikenali', items: [] };
  const type = m[1].toLowerCase();
  const id = m[2];
  const viaApi = await fetchViaApi(type, id).catch(() => null);
  if (viaApi && viaApi.items.length) return viaApi;
  const viaEmbed = await fetchViaEmbed(type, id).catch(() => null);
  if (viaEmbed && viaEmbed.items.length) return viaEmbed;
  const err = (viaApi && viaApi.error) || (viaEmbed && viaEmbed.error) || 'playlist kosong / private / nggak bisa diakses';
  return { error: err, items: [] };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Panggil play() dengan aman — nggak bikin crash kalau player udah di-destroy
function safePlay(p) {
  try {
    const r = p.play();
    if (r && typeof r.catch === 'function') r.catch(() => {});
  } catch { /* player mungkin sudah destroyed */ }
}
// Player masih hidup (belum di-destroy)?
const isAlive = (guildId) => !!client.manager.players.get(guildId);

/* ═══════════════════════════════════════════════════════════════
 *  📖 DATA & RENDER HELP (paginated + select menu, gaya seperti foto)
 * ═══════════════════════════════════════════════════════════════ */
const HELP_CATEGORIES = [
  { name: 'Pemutaran', emoji: EMOJI.play, desc: 'Putar & kontrol lagu. Bisa pakai judul atau link.', cmds: [
    { u: 'play <judul/link>', a: 'p', d: 'Putar lagu / tambah ke antrean' },
    { u: 'insert <judul/link>', a: 'playnext', d: 'Sisipkan jadi lagu berikutnya' },
    { u: 'search <judul>', a: 'sc', d: 'Cari & pilih dari 5 hasil' },
    { u: 'pause', a: '', d: 'Jeda lagu' },
    { u: 'resume', a: 'unpause', d: 'Lanjutkan lagu' },
    { u: 'skip', a: 's, next', d: 'Lewati lagu sekarang' },
    { u: 'stop', a: 'leave, dc', d: 'Hentikan & keluar dari VC' },
    { u: 'seek <detik|mm:ss>', a: '', d: 'Lompat ke waktu tertentu' },
    { u: 'lyric [judul]', a: 'ly', d: 'Tampilkan lirik lagu' },
  ]},
  { name: 'Antrean', emoji: EMOJI.queue, desc: 'Kelola daftar antrean lagu.', cmds: [
    { u: 'queue [halaman]', a: 'q', d: 'Lihat antrean' },
    { u: 'nowplaying', a: 'np', d: 'Lagu yang sedang diputar' },
    { u: 'shuffle', a: '', d: 'Acak antrean' },
    { u: 'clear', a: '', d: 'Kosongkan antrean' },
    { u: 'remove <no>', a: 'rm', d: 'Hapus 1 lagu dari antrean' },
    { u: 'move <a> <b>', a: 'swap', d: 'Tukar posisi 2 lagu' },
    { u: 'jump <no>', a: 'skipto', d: 'Lompat ke lagu posisi tertentu' },
    { u: 'history', a: 'hist', d: 'Lagu yang baru diputar' },
  ]},
  { name: 'Kontrol', emoji: EMOJI.filter, desc: 'Volume, loop, filter, dan mode putar.', cmds: [
    { u: 'loop [off/track/queue]', a: 'repeat', d: 'Mode ulangi' },
    { u: 'autoplay', a: 'ap', d: 'Putar terus otomatis kalau queue habis' },
    { u: 'filter <nama>', a: 'fx', d: 'Efek audio (bassboost, nightcore, 8d, dll)' },
    { u: '247', a: 'stay', d: 'Mode tetap di VC (nggak keluar otomatis)' },
  ]},
  { name: 'Pengaturan', emoji: '⚙️', desc: 'Atur cara bot mengumumkan lagu (announce). Butuh Manage Server.', cmds: [
    { u: 'settings', a: 'setting', d: 'Lihat semua pengaturan server' },
    { u: 'set textannounce <on/off>', a: '', d: 'Aktif/matikan pesan Now Playing' },
    { u: 'set textextended <on/off>', a: '', d: 'Info lebih lengkap di pesan lagu' },
    { u: 'set textautodelete <on/off>', a: '', d: 'Hapus pesan lagu saat ganti lagu' },
    { u: 'set vcstatus <on/off>', a: '', d: 'Update status voice channel' },
    { u: 'set vctemplate <teks>', a: '', d: 'Template status VC ({title} {artist})' },
    { u: 'set vcdefault <teks>', a: '', d: 'Status VC saat tidak ada lagu' },
  ]},
  { name: 'Prefix', emoji: '🔤', desc: 'Atur prefix server & prefix pribadi kamu.', cmds: [
    { u: 'prefix list', a: '', d: 'Lihat semua prefix yang berlaku' },
    { u: 'prefix server add <prefix>', a: '', d: 'Tambah prefix server (Manage Server)' },
    { u: 'prefix server set <prefix>', a: '', d: 'Set 1 prefix server (hapus lainnya)' },
    { u: 'prefix server remove <prefix>', a: '', d: 'Hapus 1 prefix server' },
    { u: 'prefix server reset', a: '', d: 'Balik ke prefix default' },
    { u: 'prefix self add <prefix>', a: '', d: 'Tambah prefix pribadi (semua server)' },
    { u: 'prefix self set <prefix>', a: '', d: 'Set prefix pribadi kamu' },
    { u: 'prefix self remove <prefix>', a: '', d: 'Hapus prefix pribadi' },
    { u: 'prefix self reset', a: '', d: 'Hapus semua prefix pribadi' },
    { u: 'prefix self combine', a: '', d: 'Gabung prefix kamu + server (on/off)' },
  ]},
  { name: 'Lainnya', emoji: EMOJI.owner, desc: 'Perintah tambahan.', cmds: [
    { u: 'transfer @user', a: '', d: 'Pindah kuasa sesi musik' },
    { u: 'ping', a: '', d: 'Cek latency & status node' },
    { u: 'help', a: 'h', d: 'Tampilkan menu ini' },
  ]},
];

function buildHelpPage(i, prefix) {
  const cat = HELP_CATEGORIES[i];
  const lines = cat.cmds.map((c) => {
    const alias = c.a ? `  *(${c.a})*` : '';
    return `**\`${prefix}${c.u}\`**${alias}\n${c.d}`;
  }).join('\n\n');
  return makeEmbed(COLORS.grey)
    .setAuthor({ name: `Page ${i + 1}/${HELP_CATEGORIES.length}` })
    .setTitle(cat.name)
    .setDescription(`${cat.emoji} ${cat.desc}\n${'─'.repeat(22)}\n\n${lines}`);
}
function helpNavRow(i) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('help_prev').setEmoji('◀️').setStyle(ButtonStyle.Secondary).setDisabled(i === 0),
    new ButtonBuilder().setCustomId('help_page').setLabel(`${i + 1}/${HELP_CATEGORIES.length}`).setStyle(ButtonStyle.Secondary).setDisabled(true),
    new ButtonBuilder().setCustomId('help_next').setEmoji('▶️').setStyle(ButtonStyle.Secondary).setDisabled(i === HELP_CATEGORIES.length - 1),
  );
}
function helpSelectRow(i) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId('help_select')
    .setPlaceholder('Pilih kategori untuk info lebih lanjut')
    .addOptions(HELP_CATEGORIES.map((c, idx) => ({
      label: c.name,
      description: c.desc.slice(0, 90),
      value: String(idx),
      default: idx === i,
    })));
  return new ActionRowBuilder().addComponents(menu);
}

/* ═══════════════════════════════════════════════════════════════
 *  💬 COMMAND HANDLER
 * ═══════════════════════════════════════════════════════════════ */
client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;

  // ── Deteksi prefix: mention bot ATAU salah satu prefix (server/self, CASE-INSENSITIVE) ──
  const mentionRe = new RegExp(`^<@!?${client.user.id}>\\s*`);
  const configuredPrefix = getPrimaryPrefix(message.guild.id);
  const prefixes = resolvePrefixes(message.guild.id, message.author.id);
  const lower = message.content.toLowerCase();
  let matchedLen;
  if (mentionRe.test(message.content)) {
    matchedLen = message.content.match(mentionRe)[0].length;
  } else {
    // cek prefix terpanjang dulu biar prefix yang overlap match dengan benar
    const hit = [...prefixes].sort((a, b) => b.length - a.length).find((px) => lower.startsWith(px.toLowerCase()));
    if (hit) matchedLen = hit.length; else return;
  }

  const args = message.content.slice(matchedLen).trim().split(/ +/);
  const command = (args.shift() || '').toLowerCase();
  if (!command) {
    return say(message, `${EMOJI.music} Prefix di server ini: \`${configuredPrefix}\` — ketik \`${configuredPrefix}help\` buat lihat semua command. (huruf besar/kecil bebas)`, COLORS.grey);
  }

  const player = client.manager.players.get(message.guild.id);

  try {
    switch (command) {
      /* ───────── HELP ───────── */
      case 'help':
      case 'h':
      case 'commands': {
        let idx = 0;
        const sent = await message.reply({ embeds: [buildHelpPage(idx, configuredPrefix)], components: [helpNavRow(idx), helpSelectRow(idx)] });
        const collector = sent.createMessageComponentCollector({
          filter: (i) => i.user.id === message.author.id,
          time: 180000,
        });
        collector.on('collect', async (i) => {
          if (i.customId === 'help_prev') idx = Math.max(idx - 1, 0);
          else if (i.customId === 'help_next') idx = Math.min(idx + 1, HELP_CATEGORIES.length - 1);
          else if (i.customId === 'help_select') idx = Math.min(Math.max(parseInt(i.values?.[0], 10) || 0, 0), HELP_CATEGORIES.length - 1);
          await i.update({ embeds: [buildHelpPage(idx, configuredPrefix)], components: [helpNavRow(idx), helpSelectRow(idx)] }).catch(() => {});
        });
        collector.on('end', () => { sent.edit({ components: [] }).catch(() => {}); });
        return;
      }

      /* ───────── PING ───────── */
      case 'ping': {
        const nodeCount = client.manager.shoukaku.nodes.size;
        const embed = makeEmbed(COLORS.grey)
          .setTitle('Status')
          .setDescription(`${EMOJI.ping} Ping & status node`)
          .addFields(
            { name: 'WebSocket', value: `${Math.round(client.ws.ping)}ms`, inline: true },
            { name: 'Lavalink',  value: `${nodeCount} node`, inline: true },
            { name: 'Server',    value: `${client.guilds.cache.size}`, inline: true },
          );
        return message.reply({ embeds: [embed] }).catch(() => {});
      }

      /* ───────── PREFIX (server / self / list) ───────── */
      case 'prefix':
      case 'setprefix': {
        const sub = (args.shift() || '').toLowerCase();
        const gid = message.guild.id;
        const uid = message.author.id;

        // prefix list (atau prefix tanpa argumen)
        if (sub === '' || sub === 'list') {
          const server = prefixStore.servers[gid]?.length ? prefixStore.servers[gid] : [DEFAULT_PREFIX];
          const self = prefixStore.users[uid]?.prefixes || [];
          const combine = prefixStore.users[uid]?.combine ?? true;
          const embed = makeEmbed(COLORS.grey)
            .setAuthor({ name: 'Prefix' })
            .setDescription([
              `**Server:** ${server.map((x) => `\`${x}\``).join('  ')}`,
              `**Kamu (self):** ${self.length ? self.map((x) => `\`${x}\``).join('  ') : '*(belum ada)*'}`,
              self.length ? `**Combine:** ${combine ? 'ON — prefix kamu + server' : 'OFF — cuma prefix kamu'}` : '',
              '',
              `Kelola: \`${configuredPrefix}prefix server ...\` atau \`${configuredPrefix}prefix self ...\``,
              `Mention bot selalu bisa dipakai sebagai prefix.`,
            ].filter(Boolean).join('\n'));
          return message.reply({ embeds: [embed] }).catch(() => {});
        }

        // prefix server <add|set|reset|remove>
        if (sub === 'server') {
          if (!message.member.permissions.has(PermissionsBitField.Flags.ManageGuild)) {
            return sayErr(message, `${EMOJI.deny} Butuh permission **Manage Server** buat atur prefix server.`);
          }
          const act = (args.shift() || '').toLowerCase();
          const val = args.join(' ').trim();
          const list = prefixStore.servers[gid] || [];
          if (['add', 'set', 'remove'].includes(act) && !val) return sayWarn(message, `${EMOJI.warn} Contoh: \`${configuredPrefix}prefix server ${act} !\``);
          if (['add', 'set'].includes(act) && val.length > 10) return sayWarn(message, `${EMOJI.warn} Prefix maksimal 10 karakter.`);
          switch (act) {
            case 'add': {
              if (list.some((x) => x.toLowerCase() === val.toLowerCase())) return sayWarn(message, `${EMOJI.warn} Prefix \`${val}\` udah ada.`);
              if (list.length >= 10) return sayWarn(message, `${EMOJI.warn} Maksimal 10 prefix per server.`);
              list.push(val); prefixStore.servers[gid] = list; savePrefixes();
              return sayOk(message, `${EMOJI.success} Prefix server ditambah: \`${val}\``);
            }
            case 'set':
              prefixStore.servers[gid] = [val]; savePrefixes();
              return sayOk(message, `${EMOJI.success} Prefix server di-set jadi \`${val}\` (prefix lain dihapus).`);
            case 'reset':
              delete prefixStore.servers[gid]; savePrefixes();
              return sayOk(message, `${EMOJI.success} Prefix server direset ke default: \`${DEFAULT_PREFIX}\``);
            case 'remove': {
              const idx = list.findIndex((x) => x.toLowerCase() === val.toLowerCase());
              if (idx === -1) return sayWarn(message, `${EMOJI.warn} Prefix \`${val}\` nggak ketemu.`);
              list.splice(idx, 1);
              if (list.length) prefixStore.servers[gid] = list; else delete prefixStore.servers[gid];
              savePrefixes();
              return sayOk(message, `${EMOJI.success} Prefix server dihapus: \`${val}\``);
            }
            default:
              return sayWarn(message, `${EMOJI.warn} Aksi: \`add\`, \`set\`, \`reset\`, \`remove\`.`);
          }
        }

        // prefix self <add|set|reset|remove|combine>
        if (sub === 'self') {
          const act = (args.shift() || '').toLowerCase();
          const val = args.join(' ').trim();
          const entry = prefixStore.users[uid] || { prefixes: [], combine: true };
          if (['add', 'set', 'remove'].includes(act) && !val) return sayWarn(message, `${EMOJI.warn} Contoh: \`${configuredPrefix}prefix self ${act} ..\``);
          if (['add', 'set'].includes(act) && val.length > 10) return sayWarn(message, `${EMOJI.warn} Prefix maksimal 10 karakter.`);
          switch (act) {
            case 'add': {
              if (entry.prefixes.some((x) => x.toLowerCase() === val.toLowerCase())) return sayWarn(message, `${EMOJI.warn} Udah ada.`);
              if (entry.prefixes.length >= 10) return sayWarn(message, `${EMOJI.warn} Maksimal 10 prefix.`);
              entry.prefixes.push(val); prefixStore.users[uid] = entry; savePrefixes();
              return sayOk(message, `${EMOJI.success} Prefix kamu ditambah: \`${val}\` (berlaku di semua server).`);
            }
            case 'set':
              entry.prefixes = [val]; prefixStore.users[uid] = entry; savePrefixes();
              return sayOk(message, `${EMOJI.success} Prefix kamu di-set jadi \`${val}\`.`);
            case 'reset':
              delete prefixStore.users[uid]; savePrefixes();
              return sayOk(message, `${EMOJI.success} Prefix kamu direset (balik pakai prefix server).`);
            case 'remove': {
              const idx = entry.prefixes.findIndex((x) => x.toLowerCase() === val.toLowerCase());
              if (idx === -1) return sayWarn(message, `${EMOJI.warn} Nggak ketemu.`);
              entry.prefixes.splice(idx, 1);
              if (entry.prefixes.length || entry.combine === false) prefixStore.users[uid] = entry; else delete prefixStore.users[uid];
              savePrefixes();
              return sayOk(message, `${EMOJI.success} Prefix kamu dihapus: \`${val}\``);
            }
            case 'combine':
              entry.combine = !entry.combine; prefixStore.users[uid] = entry; savePrefixes();
              return sayOk(message, `${EMOJI.success} Combine: **${entry.combine ? 'ON' : 'OFF'}** — ${entry.combine ? 'prefix kamu + prefix server dipakai' : 'cuma prefix kamu yang dipakai'}.`);
            default:
              return sayWarn(message, `${EMOJI.warn} Aksi: \`add\`, \`set\`, \`reset\`, \`remove\`, \`combine\`.`);
          }
        }

        return sayWarn(message, `${EMOJI.warn} Sub-command: \`server\`, \`self\`, \`list\`. Ketik \`${configuredPrefix}prefix list\` buat lihat prefix aktif.`);
      }

      /* ───────── SETTINGS (lihat) ───────── */
      case 'settings':
      case 'setting': {
        const st = getSettings(message.guild.id);
        const onoff = (b) => (b ? `${EMOJI.success} ON` : `${EMOJI.error} OFF`);
        const embed = makeEmbed(COLORS.grey)
          .setTitle('⚙️ Pengaturan Server')
          .setDescription(`Ubah dengan \`${configuredPrefix}set <opsi> <nilai>\` (butuh **Manage Server**).\n${'─'.repeat(22)}`)
          .addFields(
            { name: '📢 Text Announce', value: [
              `\`textannounce\`: ${onoff(st.textAnnounce)} — pesan Now Playing`,
              `\`textextended\`: ${onoff(st.textAnnounceExtended)} — info lengkap`,
              `\`textautodelete\`: ${onoff(st.textAnnounceAutoDelete)} — hapus saat ganti lagu`,
            ].join('\n') },
            { name: '🎙️ Voice Status', value: [
              `\`vcstatus\`: ${onoff(st.voiceStatusAnnounce)} — update status VC`,
              `\`vctemplate\`: \`${st.voiceStatusTemplate || '-'}\``,
              `\`vcdefault\`: \`${st.voiceStatusDefault || '(kosong)'}\``,
            ].join('\n') },
          );
        return message.reply({ embeds: [embed] }).catch(() => {});
      }

      /* ───────── SET (ubah pengaturan) ───────── */
      case 'set': {
        if (!message.member.permissions.has(PermissionsBitField.Flags.ManageGuild)) {
          return sayErr(message, `${EMOJI.deny} Butuh permission **Manage Server** buat ubah pengaturan.`);
        }
        const key = (args.shift() || '').toLowerCase();
        const val = args.join(' ').trim();
        const gid = message.guild.id;
        const toBool = (v) => (['on', 'true', '1', 'ya', 'yes', 'aktif', 'enable'].includes(v.toLowerCase()) ? true
          : ['off', 'false', '0', 'tidak', 'no', 'mati', 'disable'].includes(v.toLowerCase()) ? false : null);

        switch (key) {
          case 'textannounce': {
            const b = toBool(val); if (b === null) return sayWarn(message, `${EMOJI.warn} Isi \`on\` atau \`off\`.`);
            setSetting(gid, 'textAnnounce', b); return sayOk(message, `${EMOJI.success} Text announce (pesan Now Playing): **${b ? 'ON' : 'OFF'}**`);
          }
          case 'textextended': {
            const b = toBool(val); if (b === null) return sayWarn(message, `${EMOJI.warn} Isi \`on\` atau \`off\`.`);
            setSetting(gid, 'textAnnounceExtended', b); return sayOk(message, `${EMOJI.success} Text extended (info lengkap): **${b ? 'ON' : 'OFF'}**`);
          }
          case 'textautodelete': {
            const b = toBool(val); if (b === null) return sayWarn(message, `${EMOJI.warn} Isi \`on\` atau \`off\`.`);
            setSetting(gid, 'textAnnounceAutoDelete', b); return sayOk(message, `${EMOJI.success} Auto-delete pesan Now Playing: **${b ? 'ON' : 'OFF'}**`);
          }
          case 'vcstatus': {
            const b = toBool(val); if (b === null) return sayWarn(message, `${EMOJI.warn} Isi \`on\` atau \`off\`.`);
            setSetting(gid, 'voiceStatusAnnounce', b); return sayOk(message, `${EMOJI.success} Voice status announce: **${b ? 'ON' : 'OFF'}**`);
          }
          case 'vctemplate': {
            if (!val) return sayWarn(message, `${EMOJI.warn} Isi templatenya. Placeholder: \`{title}\`, \`{artist}\`, \`{duration}\`. Contoh: \`{title} - {artist}\``);
            setSetting(gid, 'voiceStatusTemplate', val.slice(0, 100)); return sayOk(message, `${EMOJI.success} Template status VC di-set: \`${val.slice(0, 100)}\``);
          }
          case 'vcdefault': {
            const v = (['kosong', 'none', 'empty', '-'].includes(val.toLowerCase())) ? '' : val.slice(0, 100);
            setSetting(gid, 'voiceStatusDefault', v); return sayOk(message, `${EMOJI.success} Status VC default: \`${v || '(kosong)'}\``);
          }
          default:
            return sayWarn(message, `${EMOJI.warn} Opsi nggak dikenal. Ketik \`${configuredPrefix}settings\` buat lihat daftar.\nOpsi: \`textannounce\`, \`textextended\`, \`textautodelete\`, \`vcstatus\`, \`vctemplate\`, \`vcdefault\``);
        }
      }

      /* ───────── PLAY / INSERT ───────── */
      case 'play':
      case 'p':
      case 'insert':
      case 'playnext': {
        const err = guard(message, player, { exist: false });
        if (err) return sayWarn(message, err);

        let query = args.join(' ').trim();
        if (!query) return sayWarn(message, `${EMOJI.search} Kasih judul atau link lagunya dong.`);
        // Link Spotify: buang tracking param (?si=...&utm_source=...) biar terdeteksi
        const isSpotify = /open\.spotify\.com|spotify:/i.test(query);
        if (isSpotify) query = query.split('?')[0].trim();
        const isSpotifyList = /(?:open\.spotify\.com\/|spotify:)(?:playlist|album)/i.test(query);

        const memberVC = message.member.voice.channel;
        const perms = memberVC.permissionsFor(client.user);
        if (!perms?.has(PermissionsBitField.Flags.Connect) || !perms?.has(PermissionsBitField.Flags.Speak)) {
          return sayErr(message, `${EMOJI.error} Gue nggak punya izin Connect/Speak di VC itu.`);
        }

        const searching = await message.reply({ embeds: [makeEmbed(COLORS.grey).setDescription(`${EMOJI.search} ${isSpotifyList ? 'Memuat playlist Spotify...' : isSpotify ? 'Memuat dari Spotify...' : `Mencari \`${query.slice(0, 100)}\` ...`}`)] });

        // ═══ PLAYLIST / ALBUM SPOTIFY: resolusi kustom (bypass kazagumo-spotify) ═══
        if (isSpotifyList) {
          const list = await fetchSpotifyList(query);
          if (list.error) return editSay(searching, `${EMOJI.error} Gagal muat playlist Spotify: **${list.error}**`, COLORS.red);
          if (!list.items.length) return editSay(searching, `${EMOJI.error} Playlist ini nggak ada lagunya (semua unavailable/local).`, COLORS.red);

          let p = player;
          if (!p) {
            p = await client.manager.createPlayer({
              guildId: message.guild.id, textId: message.channel.id, voiceId: memberVC.id,
              volume: 100, deaf: true, shardId: message.guild.shardId,
            });
            p.data.set('owner', message.author.id);
          }

          const CAP = 100;
          const toLoad = list.items.slice(0, CAP);
          // Embed "Added Playlist" (seperti foto)
          const plEmbed = makeEmbed(COLORS.black)
            .setAuthor({ name: 'Added Playlist' })
            .addFields(
              { name: 'Playlist', value: `**${list.name}**` },
              { name: 'Playlist Length', value: formatDuration(list.totalMs || 0) },
              { name: 'Tracks', value: String(list.items.length) },
            )
            .setFooter({ text: `Requested by ${message.author.username}`, iconURL: message.author.displayAvatarURL() });
          if (list.image) plEmbed.setThumbnail(list.image);
          await searching.edit({ embeds: [plEmbed] }).catch(() => {});

          let started = !!p.queue.current;
          let added = 0;
          p.data.set('loadingPlaylist', true);
          for (const q of toLoad) {
            if (!isAlive(message.guild.id)) break; // player di-stop/keluar di tengah loading -> berhenti
            const r = await client.manager.search(q, { requester: message.author }).catch(() => null);
            const tr = r?.tracks?.[0];
            if (tr && isAlive(message.guild.id)) {
              p.queue.add(tr);
              added++;
              if (!started) { safePlay(p); started = true; }
            }
            await sleep(250); // throttle biar YouTube nggak kena rate limit
          }
          p.data.delete('loadingPlaylist');
          return;
        }

        const res = await client.manager.search(query, { requester: message.author }).catch(() => null);
        if (!res || !res.tracks?.length) {
          return editSay(searching, `${EMOJI.error} Nggak nemu hasil buat \`${query.slice(0, 100)}\`.`, COLORS.red);
        }

        let p = player;
        if (!p) {
          p = await client.manager.createPlayer({
            guildId: message.guild.id,
            textId: message.channel.id,
            voiceId: memberVC.id,
            volume: 100,
            deaf: true,
            shardId: message.guild.shardId,
          });
          p.data.set('owner', message.author.id);
        }

        const insert = command === 'insert' || command === 'playnext';
        const currentBefore = p.queue.current; // ada lagu yang lagi jalan sebelum ini?

        if (res.type === 'PLAYLIST') {
          for (const tr of res.tracks) p.queue.add(tr);
          await editSay(searching, `${EMOJI.playlist} Ditambahkan **${res.tracks.length}** lagu dari playlist${res.playlistName ? ` **${res.playlistName}**` : ''}.`, COLORS.green);
        } else {
          const track = res.tracks[0];
          if (insert) p.queue.unshift(track); else p.queue.add(track);

          if (!currentBefore) {
            // PLAY PERTAMA -> nggak usah pesan "ditambahkan", Now Playing bakal muncul sendiri
            searching.delete().catch(() => {});
          } else {
            // LAGU KE-2 dst -> embed "Added Track" seperti foto
            const posIndex = insert ? 0 : (p.queue.length - 1);
            const before = p.queue.slice(0, posIndex);
            const curRemain = currentBefore && !currentBefore.isStream ? Math.max((currentBefore.length || 0) - (p.position || 0), 0) : 0;
            const beforeMs = before.reduce((a, t) => a + (t.isStream ? 0 : (t.length || 0)), 0);
            const eta = curRemain + beforeMs;
            const upcomingPos = posIndex + 1;

            let title = cleanTitle(track.title) || track.title || 'Unknown';
            const artist = cleanArtist(track.author) || track.author || '';
            if (artist) {
              const esc = artist.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              title = title.replace(new RegExp(`^\\s*${esc}\\s*[-–—:]\\s*`, 'i'), '').trim() || title;
            }
            const label = artist ? `${title} by ${artist}` : title;

            const embed = makeEmbed(COLORS.black)
              .setAuthor({ name: 'Added Track' })
              .addFields(
                { name: 'Track', value: track.uri ? `**[${label}](${track.uri})**` : `**${label}**` },
                { name: 'Estimated time until played', value: eta > 0 ? formatDuration(eta) : 'Sekarang' },
                { name: 'Track Length', value: track.isStream ? `${EMOJI.live} LIVE` : formatDuration(track.length) },
                { name: 'Position in upcoming', value: upcomingPos === 1 ? 'Next' : String(upcomingPos) },
                { name: 'Position in queue', value: String(upcomingPos + 1) },
              )
              .setFooter({ text: `Requested by ${message.author.username}`, iconURL: message.author.displayAvatarURL() });
            if (track.thumbnail) embed.setThumbnail(track.thumbnail);
            await searching.edit({ embeds: [embed] }).catch(() => {});
          }
        }

        if (isAlive(message.guild.id) && !p.playing && !p.paused) safePlay(p);
        return;
      }

      /* ───────── SEARCH ───────── */
      case 'search':
      case 'sc': {
        const err = guard(message, player, { exist: false });
        if (err) return sayWarn(message, err);
        const query = args.join(' ').trim();
        if (!query) return sayWarn(message, `${EMOJI.search} Kasih judul lagunya dong.`);

        const res = await client.manager.search(query, { requester: message.author }).catch(() => null);
        if (!res || !res.tracks?.length) return sayErr(message, `${EMOJI.error} Nggak ketemu.`);

        const top = res.tracks.slice(0, 5);
        const list = top.map((t, i) => `**${i + 1}.** ${t.title} \`[${t.isStream ? 'LIVE' : formatDuration(t.length)}]\``).join('\n');
        await message.reply({ embeds: [makeEmbed(COLORS.grey).setTitle('Hasil Pencarian').setDescription(`${EMOJI.search} Pilih salah satu:\n\n${list}\n\nBalas angka **1-${top.length}** dalam 30 detik. Ketik \`batal\` untuk membatalkan.`)] }).catch(() => {});

        const filter = (m) => m.author.id === message.author.id && (/^[1-5]$/.test(m.content) || m.content.toLowerCase() === 'batal');
        const collected = await message.channel.awaitMessages({ filter, max: 1, time: 30000 }).catch(() => null);
        const choice = collected?.first();
        if (!choice || choice.content.toLowerCase() === 'batal') return say(message, `${EMOJI.info} Pencarian dibatalkan.`, COLORS.grey);

        const track = top[parseInt(choice.content, 10) - 1];
        if (!track) return;

        const memberVC = message.member.voice.channel;
        let p = client.manager.players.get(message.guild.id);
        if (!p) {
          p = await client.manager.createPlayer({
            guildId: message.guild.id,
            textId: message.channel.id,
            voiceId: memberVC.id,
            volume: 100,
            deaf: true,
            shardId: message.guild.shardId,
          });
          p.data.set('owner', message.author.id);
        }
        p.queue.add(track);
        if (isAlive(message.guild.id) && !p.playing && !p.paused) safePlay(p);
        return sayOk(message, `${EMOJI.add} Ditambahkan: **${track.title}**`);
      }

      /* ───────── PAUSE ───────── */
      case 'pause': {
        const err = guard(message, player);
        if (err) return sayWarn(message, err);
        if (player.paused) return sayWarn(message, `${EMOJI.warn} Musik udah di-pause.`);
        player.pause(true);
        return sayOk(message, `${EMOJI.pause} Musik dijeda.`);
      }

      /* ───────── RESUME ───────── */
      case 'resume':
      case 'unpause': {
        const err = guard(message, player);
        if (err) return sayWarn(message, err);
        if (!player.paused) return sayWarn(message, `${EMOJI.warn} Musik lagi jalan kok.`);
        player.pause(false);
        return sayOk(message, `${EMOJI.resume} Musik dilanjutkan.`);
      }

      /* ───────── SKIP ───────── */
      case 'skip':
      case 's':
      case 'next': {
        const err = guard(message, player);
        if (err) return sayWarn(message, err);
        const title = player.queue.current?.title || 'lagu ini';
        player.skip();
        return sayOk(message, `${EMOJI.skip} Skip: **${title}**`);
      }

      /* ───────── STOP / LEAVE ───────── */
      case 'stop':
      case 'leave':
      case 'dc':
      case 'disconnect': {
        const err = guard(message, player, { exist: false });
        if (err) return sayWarn(message, err);
        if (!player) return sayWarn(message, `${EMOJI.warn} Bot lagi nggak di voice channel.`);
        setVCStatus(player.voiceId, '');
        player.destroy();
        return say(message, `${EMOJI.stop} Musik dihentikan & bot keluar. Sampai jumpa!`, COLORS.grey);
      }

      /* ───────── QUEUE ───────── */
      case 'queue':
      case 'q': {
        if (!player || (!player.queue.current && player.queue.length === 0)) {
          return say(message, `${EMOJI.queue} Antrean kosong.`, COLORS.grey);
        }
        const perPage = 10;
        const upcoming = player.queue;
        const maxPage = Math.max(Math.ceil(upcoming.length / perPage), 1);
        const realPage = Math.min(Math.max(parseInt(args[0], 10) || 1, 1), maxPage);
        const start = (realPage - 1) * perPage;
        const slice = upcoming.slice(start, start + perPage);

        const cur = player.queue.current;
        const lines = slice.length
          ? slice.map((t, i) => `**${start + i + 1}.** ${t.title} \`[${t.isStream ? 'LIVE' : formatDuration(t.length)}]\``).join('\n')
          : '*(tidak ada lagu berikutnya)*';
        const totalMs = upcoming.reduce((a, t) => a + (t.isStream ? 0 : (t.length || 0)), 0);

        const embed = makeEmbed(COLORS.grey)
          .setAuthor({ name: `Halaman ${realPage}/${maxPage} • ${upcoming.length} lagu • total ${formatDuration(totalMs)}` })
          .setTitle('Antrean Lagu')
          .setDescription(
            `${EMOJI.note} **Sedang diputar:**\n${cur ? `${cur.title} \`[${cur.isStream ? 'LIVE' : formatDuration(cur.length)}]\`` : '-'}\n\n` +
            `**Berikutnya:**\n${lines}`,
          );
        return message.reply({ embeds: [embed] }).catch(() => {});
      }

      /* ───────── NOW PLAYING ───────── */
      case 'nowplaying':
      case 'np': {
        const err = guard(message, player, { voice: false });
        if (err) return sayWarn(message, err);
        const track = player.queue.current;
        const pos = player.position || 0;
        const dur = track.isStream ? 0 : (track.length || 0);
        const loop = loopMeta[player.loop || 'none'];

        const embed = makeEmbed(COLORS.black)
          .setAuthor({ name: 'Now Playing' })
          .setTitle((track.title || 'Unknown').slice(0, 250))
          .setURL(track.uri || null)
          .setDescription(`\n${progressBar(pos, dur)}\n\`${formatDuration(pos)} / ${track.isStream ? 'LIVE' : formatDuration(dur)}\``)
          .addFields(
            { name: 'Artis',    value: (track.author || 'Unknown').slice(0, 100), inline: true },
            { name: 'Loop',     value: `${loop.emoji} ${loop.label}`, inline: true },
            { name: 'Autoplay', value: player.data.get('autoplay') ? `${EMOJI.success} ON` : `${EMOJI.error} OFF`, inline: true },
            { name: 'Diminta',  value: `<@${track.requester?.id || client.user.id}>`, inline: true },
          );
        if (track.thumbnail) embed.setThumbnail(track.thumbnail);
        return message.reply({ embeds: [embed] }).catch(() => {});
      }

      /* ───────── LOOP ───────── */
      case 'loop':
      case 'repeat':
      case 'l': {
        const err = guard(message, player);
        if (err) return sayWarn(message, err);
        const modes = ['none', 'track', 'queue'];
        const a = (args[0] || '').toLowerCase();
        let mode;
        if (['off', 'none', '0'].includes(a)) mode = 'none';
        else if (['track', 'song', 'one', '1'].includes(a)) mode = 'track';
        else if (['queue', 'all', 'q', '2'].includes(a)) mode = 'queue';
        else mode = modes[(modes.indexOf(player.loop || 'none') + 1) % modes.length];
        player.setLoop(mode);
        const m = loopMeta[mode];
        return sayOk(message, `${m.emoji} Loop: **${m.label}**`);
      }

      /* ───────── SHUFFLE ───────── */
      case 'shuffle': {
        const err = guard(message, player);
        if (err) return sayWarn(message, err);
        if (!player.queue.length) return sayWarn(message, `${EMOJI.warn} Antrean kosong, nggak ada yang diacak.`);
        player.queue.shuffle();
        return sayOk(message, `${EMOJI.shuffle} Antrean diacak!`);
      }

      /* ───────── CLEAR ───────── */
      case 'clear': {
        const err = guard(message, player);
        if (err) return sayWarn(message, err);
        const n = player.queue.length;
        player.queue.splice(0, player.queue.length);
        return sayOk(message, `${EMOJI.clear} ${n} lagu dihapus dari antrean.`);
      }

      /* ───────── REMOVE ───────── */
      case 'remove':
      case 'rm': {
        const err = guard(message, player);
        if (err) return sayWarn(message, err);
        const pos = parseInt(args[0], 10);
        if (isNaN(pos) || pos < 1 || pos > player.queue.length) {
          return sayWarn(message, `${EMOJI.warn} Nomor nggak valid (1-${player.queue.length}).`);
        }
        const removed = player.queue.splice(pos - 1, 1)[0];
        return sayOk(message, `${EMOJI.remove} Dihapus: **${removed.title}**`);
      }

      /* ───────── MOVE / SWAP ───────── */
      case 'move':
      case 'swap': {
        const err = guard(message, player);
        if (err) return sayWarn(message, err);
        const a = parseInt(args[0], 10) - 1;
        const b = parseInt(args[1], 10) - 1;
        const len = player.queue.length;
        if (isNaN(a) || isNaN(b) || a < 0 || b < 0 || a >= len || b >= len) {
          return sayWarn(message, `${EMOJI.warn} Posisi nggak valid (1-${len}).`);
        }
        const tmp = player.queue[a];
        player.queue[a] = player.queue[b];
        player.queue[b] = tmp;
        return sayOk(message, `${EMOJI.move} Lagu posisi **${a + 1}** ditukar dengan **${b + 1}**.`);
      }

      /* ───────── JUMP / SKIPTO ───────── */
      case 'jump':
      case 'skipto': {
        const err = guard(message, player);
        if (err) return sayWarn(message, err);
        const pos = parseInt(args[0], 10);
        if (isNaN(pos) || pos < 1 || pos > player.queue.length) {
          return sayWarn(message, `${EMOJI.warn} Posisi nggak valid (1-${player.queue.length}).`);
        }
        player.queue.splice(0, pos - 1);
        player.skip();
        return sayOk(message, `${EMOJI.jump} Lompat ke lagu posisi **${pos}**.`);
      }

      /* ───────── SEEK ───────── */
      case 'seek': {
        const err = guard(message, player);
        if (err) return sayWarn(message, err);
        const track = player.queue.current;
        if (track.isStream) return sayWarn(message, `${EMOJI.warn} Nggak bisa seek di live stream.`);
        const ms = parseTime(args[0]);
        if (ms === null) return sayWarn(message, `${EMOJI.warn} Format: \`seek 90\` (detik) atau \`seek 1:30\`.`);
        if (ms > (track.length || 0)) return sayWarn(message, `${EMOJI.warn} Melebihi durasi lagu (${formatDuration(track.length)}).`);
        player.seek(ms);
        return sayOk(message, `${EMOJI.seek} Lompat ke \`${formatDuration(ms)}\`.`);
      }

      /* ───────── AUTOPLAY ───────── */
      case 'autoplay':
      case 'ap': {
        const err = guard(message, player);
        if (err) return sayWarn(message, err);
        const now = !player.data.get('autoplay');
        player.data.set('autoplay', now);
        return sayOk(message, `${EMOJI.autoplay} Autoplay sekarang: **${now ? 'AKTIF' : 'MATI'}**`);
      }

      /* ───────── HISTORY ───────── */
      case 'history':
      case 'hist':
      case 'recentlyplayed': {
        const arr = player?.data?.get('history') || [];
        if (!arr.length) return say(message, `${EMOJI.history} Belum ada lagu yang diputar sebelumnya.`, COLORS.grey);
        const list = arr.slice(-10).reverse().map((t, i) => `**${i + 1}.** ${t.title}`).join('\n');
        return message.reply({ embeds: [makeEmbed(COLORS.grey).setTitle('Baru Diputar').setDescription(`${EMOJI.history} Lagu yang baru diputar:\n\n${list}`)] }).catch(() => {});
      }

      /* ───────── FILTER ───────── */
      case 'filter':
      case 'fx':
      case 'effect': {
        const err = guard(message, player);
        if (err) return sayWarn(message, err);
        const name = (args[0] || '').toLowerCase();
        if (!name || !(name in FILTERS)) {
          return say(message, `${EMOJI.filter} Filter tersedia: ${Object.keys(FILTERS).map((f) => `\`${f}\``).join(', ')}`, COLORS.grey);
        }
        try {
          if (typeof player.shoukaku?.setFilters === 'function') {
            await player.shoukaku.setFilters(FILTERS[name]);
          } else if (typeof player.setFilters === 'function') {
            await player.setFilters(FILTERS[name]);
          } else {
            throw new Error('setFilters tidak tersedia');
          }
          return sayOk(message, `${EMOJI.filter} Filter di-set ke **${name}**.${name === 'off' ? '' : ' (butuh beberapa detik untuk terdengar)'}`);
        } catch (e) {
          console.error('Filter error:', e?.message || e);
          return sayErr(message, `${EMOJI.error} Gagal set filter — pastikan versi Lavalink mendukung filters.`);
        }
      }

      /* ───────── 24/7 ───────── */
      case '247':
      case '24/7':
      case 'stay': {
        const err = guard(message, player);
        if (err) return sayWarn(message, err);
        const now = !player.data.get('247');
        player.data.set('247', now);
        if (now) {
          for (const key of ['leaveTimeout', 'emptyTimeout']) {
            const t = player.data.get(key);
            if (t) { clearTimeout(t); player.data.delete(key); }
          }
        }
        return sayOk(message, `${EMOJI.stay} Mode 24/7: **${now ? 'AKTIF (bot nggak akan keluar otomatis)' : 'MATI'}**`);
      }

      /* ───────── TRANSFER ───────── */
      case 'transfer': {
        const err = guard(message, player, { same: false });
        if (err) return sayWarn(message, err);
        const owner = player.data.get('owner');
        const target = message.mentions.users.first();
        if (owner && message.author.id !== owner) {
          return sayErr(message, `${EMOJI.deny} Hanya Session Owner yang bisa mentransfer kuasa.`);
        }
        if (!target) return sayWarn(message, `${EMOJI.warn} Mention orang yang mau dijadikan owner. Contoh: \`transfer @user\``);
        player.data.set('owner', target.id);
        return sayOk(message, `${EMOJI.owner} Kuasa sesi musik ditransfer ke <@${target.id}>.`);
      }

      /* ───────── LIRIK ───────── */
      case 'lyric':
      case 'lyrics':
      case 'ly':
      case 'golyric': {
        const argQuery = args.join(' ').trim();
        let title, artist, duration;
        if (argQuery) {
          title = argQuery; artist = ''; duration = null;
        } else {
          if (!player || !player.queue.current) {
            return sayWarn(message, `${EMOJI.warn} Nggak ada lagu yang diputar. Kasih judul: \`${configuredPrefix}lyric <judul lagu>\``);
          }
          const track = player.queue.current;
          title = cleanTitle(track.title);
          artist = cleanArtist(track.author);
          duration = track.length ? Math.round(track.length / 1000) : null;
        }

        const searching = await message.reply({ embeds: [makeEmbed(COLORS.grey).setDescription(`${EMOJI.search} Nyari lirik...`)] });
        const data = await fetchLyrics(title, artist, duration, argQuery).catch(() => null);

        if (!data) return editSay(searching, `${EMOJI.error} Lirik nggak ketemu buat lagu ini.`, COLORS.red);
        if (data.instrumental) return editSay(searching, `${EMOJI.music} Lagu ini instrumental — nggak ada liriknya.`, COLORS.grey);

        const lyrics = data.plainLyrics || stripLrc(data.syncedLyrics);
        if (!lyrics || !lyrics.trim()) return editSay(searching, `${EMOJI.error} Lirik nggak ketemu buat lagu ini.`, COLORS.red);

        const pages = paginateLyrics(lyrics);
        const heading = `${data.trackName || title}${data.artistName ? ` — ${data.artistName}` : ''}`;
        const pageEmbed = (i) => makeEmbed(COLORS.grey)
          .setAuthor({ name: `Halaman ${i + 1}/${pages.length} • sumber: LRCLIB` })
          .setTitle(heading.slice(0, 250))
          .setDescription(pages[i]);

        const navRow = (i, disabled = false) => new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('ly_prev').setEmoji('◀️').setStyle(ButtonStyle.Secondary).setDisabled(disabled || i === 0),
          new ButtonBuilder().setCustomId('ly_page').setLabel(`${i + 1}/${pages.length}`).setStyle(ButtonStyle.Secondary).setDisabled(true),
          new ButtonBuilder().setCustomId('ly_next').setEmoji('▶️').setStyle(ButtonStyle.Secondary).setDisabled(disabled || i === pages.length - 1),
        );

        await searching.edit({ embeds: [pageEmbed(0)], components: pages.length > 1 ? [navRow(0)] : [] });
        if (pages.length <= 1) return;

        let idx = 0;
        const collector = searching.createMessageComponentCollector({
          filter: (i) => i.user.id === message.author.id && ['ly_prev', 'ly_next'].includes(i.customId),
          time: 180000,
        });
        collector.on('collect', async (i) => {
          idx = i.customId === 'ly_next' ? Math.min(idx + 1, pages.length - 1) : Math.max(idx - 1, 0);
          await i.update({ embeds: [pageEmbed(idx)], components: [navRow(idx)] }).catch(() => {});
        });
        collector.on('end', () => {
          searching.edit({ components: [navRow(idx, true)] }).catch(() => {});
        });
        return;
      }

      default:
        return; // command nggak dikenali -> diamkan
    }
  } catch (err) {
    console.error(`[Command Error] ${command}:`, err);
    sayErr(message, `${EMOJI.error} Waduh ada error pas jalanin \`${command}\`. Udah gue catat di log.`);
  }
});

/* ═══════════════════════════════════════════════════════════════
 *  🚀 LOGIN
 * ═══════════════════════════════════════════════════════════════ */
client.once('ready', () => {
  console.log(`✅ Login sebagai ${client.user.tag}`);
  client.user.setActivity(`${DEFAULT_PREFIX}help`, { type: ActivityType.Listening });
});

client.login(process.env.DISCORD_TOKEN);

process.on('unhandledRejection', (reason) => console.error('[UnhandledRejection]', reason));
process.on('uncaughtException', (err) => console.error('[UncaughtException]', err));
