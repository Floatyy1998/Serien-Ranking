const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');

const CARD_W = 1280;
const CARD_H = 720;
const DESIGN_VERSION = 1;
const MARGIN = 64;
const LOGO_MAX_W = 600;
const LOGO_MAX_H = 250;
const LOGO_AREA = 82000;
const TMDB_IMG = 'https://image.tmdb.org/t/p';
const FONT_BOLD = path.join(__dirname, 'assets', 'PlusJakartaSans-700.ttf');
const FONT_HEAVY = path.join(__dirname, 'assets', 'PlusJakartaSans-800.ttf');
const MARK = path.join(__dirname, 'assets', 'tv-logo.svg');

const LANGUAGES = ['de', 'en', null];

function pickArtwork(detail) {
  const images = detail.images || {};
  const backdrops = images.backdrops || [];
  const textless = backdrops.filter((b) => !b.iso_639_1);
  const preferred =
    textless.find((b) => b.file_path === detail.backdrop_path) || textless[0] || null;
  const backdrop = preferred ? preferred.file_path : detail.backdrop_path || null;
  const logos = images.logos || [];
  let logo = null;
  for (const lang of LANGUAGES) {
    const hit = logos.find((l) => (l.iso_639_1 || null) === lang);
    if (hit) {
      logo = hit.file_path;
      break;
    }
  }
  const labelled = backdrops.some((b) => b.file_path === backdrop && b.iso_639_1);
  return { backdrop, logo, labelled };
}

function cardVersion(card) {
  return crypto
    .createHash('sha1')
    .update(JSON.stringify([DESIGN_VERSION, card]))
    .digest('hex')
    .slice(0, 10);
}

function formatRuntime(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h} Std.` : '', m ? `${m} Min.` : ''].filter(Boolean).join(' ');
}

function titleCard(kind, detail) {
  const year = String(detail.first_air_date || detail.release_date || '').slice(0, 4);
  const seasons = Number(detail.number_of_seasons) || 0;
  const extra =
    kind === 'movie'
      ? detail.runtime > 0
        ? formatRuntime(detail.runtime)
        : ''
      : seasons > 0
        ? `${seasons} ${seasons === 1 ? 'Staffel' : 'Staffeln'}`
        : '';
  return {
    ...pickArtwork(detail),
    title: detail.name || detail.title || '',
    line: [kind === 'movie' ? 'Film' : 'Serie', year, extra].filter(Boolean).join('  ·  '),
  };
}

function episodeCard(series, detail, season, episode) {
  const art = pickArtwork(series);
  const still = detail && detail.still_path;
  return {
    ...art,
    backdrop: still || art.backdrop,
    labelled: still ? false : art.labelled,
    title: series.name || '',
    line: `Staffel ${season}  ·  Folge ${episode}`,
  };
}

async function fetchImage(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Bild ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

const escapeMarkup = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function renderText(text, { size, font, family, color = '#ffffff', width }) {
  return sharp({
    text: {
      text: `<span foreground="${color}">${escapeMarkup(text)}</span>`,
      font: `${family} ${size}`,
      fontfile: font,
      rgba: true,
      ...(width ? { width, wrap: 'word' } : {}),
      dpi: 72,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
}

async function isDark(buffer) {
  const { data, info } = await sharp(buffer)
    .resize(160, 160, { fit: 'inside' })
    .ensureAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  let weight = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    const a = data[i + 3];
    sum += (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) * a;
    weight += a;
  }
  return weight > 0 && sum / weight < 70;
}

async function whiten(buffer) {
  const { data, info } = await sharp(buffer)
    .ensureAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) data[i] = data[i + 1] = data[i + 2] = 255;
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer();
}

async function loadLogo(filePath) {
  const source = await fetchImage(`${TMDB_IMG}/original${filePath}`);
  const trimmed = await sharp(source)
    .resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer()
    .then((b) => sharp(b).trim().png().toBuffer({ resolveWithObject: true }));
  const ratio = trimmed.info.width / trimmed.info.height;
  const width = Math.min(LOGO_MAX_W, LOGO_MAX_H * ratio, Math.sqrt(LOGO_AREA * ratio));
  const resized = await sharp(trimmed.data)
    .resize({ width: Math.round(width) })
    .png()
    .toBuffer();
  const data = (await isDark(resized)) ? await whiten(resized) : resized;
  const { width: w, height: h } = await sharp(data).metadata();
  return { data, info: { width: w, height: h } };
}

async function renderTitle(title) {
  const size = title.length > 34 ? 54 : title.length > 18 ? 68 : 88;
  const text = title.length > 80 ? `${title.slice(0, 79).trimEnd()}…` : title;
  return renderText(text, {
    size,
    font: FONT_HEAVY,
    family: 'Plus Jakarta Sans ExtraBold',
    width: 640,
  });
}

const scrim = Buffer.from(
  `<svg width="${CARD_W}" height="${CARD_H}"><defs>` +
    `<linearGradient id="l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#140b17" stop-opacity="0.88"/><stop offset="0.35" stop-color="#140b17" stop-opacity="0.6"/><stop offset="0.72" stop-color="#140b17" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="b" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#140b17" stop-opacity="0.8"/><stop offset="0.5" stop-color="#140b17" stop-opacity="0"/></linearGradient>` +
    `</defs><rect width="100%" height="100%" fill="url(#l)"/><rect width="100%" height="100%" fill="url(#b)"/></svg>`
);

async function renderTitleCard(card) {
  if (!card.backdrop) return null;
  const heading = card.logo && !card.labelled ? loadLogo(card.logo).catch(() => null) : null;
  const [source, logo, mark, wordmark, line] = await Promise.all([
    fetchImage(`${TMDB_IMG}/w1280${card.backdrop}`),
    heading,
    sharp(MARK, { density: 200 }).resize(76, 76).png().toBuffer(),
    renderText('TV-RANK', { size: 38, font: FONT_HEAVY, family: 'Plus Jakarta Sans ExtraBold' }),
    renderText(card.line, {
      size: 34,
      font: FONT_BOLD,
      family: 'Plus Jakarta Sans Bold',
      color: '#f3e6ee',
    }),
  ]);
  const title = logo || (card.labelled ? null : await renderTitle(card.title));

  const lineTop = CARD_H - MARGIN - line.info.height;
  const layers = [
    { input: scrim, left: 0, top: 0 },
    { input: mark, left: MARGIN - 6, top: 48 },
    { input: wordmark.data, left: MARGIN + 86, top: Math.round(90 - wordmark.info.height / 2) },
    { input: line.data, left: MARGIN, top: lineTop },
  ];
  if (title) {
    layers.push({
      input: title.data,
      left: MARGIN,
      top: Math.max(150, lineTop - 38 - title.info.height),
    });
  }
  const base = await sharp(source).resize(CARD_W, CARD_H, { fit: 'cover' }).toBuffer();
  return sharp(base).composite(layers).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
}

module.exports = { CARD_W, CARD_H, titleCard, episodeCard, cardVersion, renderTitleCard };
