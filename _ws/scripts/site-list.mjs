// Writes a web shelf listing every article on a site, from the site's own contents pages,
// or every full-length video on a YouTube channel, under the channel's own playlists (needs yt-dlp).
// Usage: node _ws/scripts/site-list.mjs <ibcc|deranged-physiology|https://www.youtube.com/@channel> <new note.md>
// A podcast doesn't need this: give its note a `feed:` and use the refresh button in Web Shelves.
// It won't overwrite a note, because the note holds what has been read.
import { execFile } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…' };
const text = html => html.replace(/<[^>]+>/g, '')
    .replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : ENTITIES[name] ?? all)
    .replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').replace(/\s+/g, ' ').trim();

async function page(url, tries = 3) {
    await sleep(1000);
    try {
        const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
        if (!response.ok) throw new Error(`${response.status} from ${url}`);
        return await response.text();
    } catch (error) {
        if (tries === 1) throw error;
        return page(url, tries - 1);
    }
}

/** Headings and links in page order. */
function* outline(html, base) {
    for (const [, level, heading, href, label] of html.matchAll(/<h([1-6])[^>]*>(.*?)<\/h\1>|<a [^>]*?href="([^"]+)"[^>]*>(.*?)<\/a>/gs)) {
        if (level) yield { level: Number(level), text: text(heading) };
        else if (URL.canParse(text(href), base)) yield { url: new URL(text(href), base), text: text(label) };
    }
}

const SITES = {
    ibcc: {
        url: 'https://emcrit.org/ibcc/toc/',
        async read() {
            const names = { intro: 'Introduction', 'heme/onc': 'Hematology & Oncology' };
            const rows = [];
            let section = '', group = '';
            for (const item of outline(await page(this.url), this.url)) {
                if (item.level === 6) {
                    const name = item.text.replace(/\(back to contents\)/i, '').trim();
                    section = names[name] ?? name[0].toUpperCase() + name.slice(1);
                    group = '';
                } else if (item.level) group = item.text.replace(/\.$/, '');
                else if (section && item.text && /^\/ibcc\/(?!toc)[^/]+/.test(item.url.pathname)) rows.push({ section, group, ...item });
            }
            return rows;
        },
    },
    'deranged-physiology': {
        url: 'https://derangedphysiology.com/main/home',
        async read() {
            const rows = [];
            const topics = new Map();
            let last;
            for (const { url, text: name } of outline(await page(this.url), this.url)) {
                if (!url) continue;
                if (/^\/main\/(topic|cicm-primary-exam\/required-reading)\/./.test(url.pathname) && !topics.has(url.pathname)) topics.set(url.pathname, last = { url, name, exam: last?.exam ?? 'Primary' });
                // Each topic is followed by a link to its exam questions, which says which exam it belongs to.
                else if (last && url.pathname.startsWith('/main/cicm-')) last.exam = url.pathname.includes('fellowship') ? 'Fellowship' : 'Primary';
            }
            for (const topic of topics.values()) {
                const html = await page(topic.url);
                const section = `${topic.exam} · ${topic.name}`;
                for (const item of outline(html, topic.url)) {
                    if (item.url && item.text && /derangedphysiology\.com$/.test(item.url.host) && /\/(Chapter|required-reading)\b/i.test(decodeURI(item.url.pathname))) rows.push({ section, group: '', ...item });
                }
            }
            return rows;
        },
    },
};

async function youtubeList(url) {
    const { stdout } = await promisify(execFile)('yt-dlp', ['-J', '--flat-playlist', url], { maxBuffer: 2 ** 28 });
    return JSON.parse(stdout);
}

const youtube = channel => ({
    url: channel,
    async read() {
        const all = await youtubeList(`${channel}/videos`);
        // A channel's UULF list is its full-length videos: no Shorts, no live streams.
        this.feed = `https://www.youtube.com/feeds/videos.xml?playlist_id=${all.channel_id.replace(/^UC/, 'UULF')}`;
        const playlists = await youtubeList(`${channel}/playlists`).then(list => list.entries, error => { console.warn(`No playlists read, so every video goes in one section. ${error.stderr ?? error}`); return []; });
        const unlisted = new Map(all.entries.map(video => [video.id, video]));
        const own = new Set(unlisted.keys());
        const rows = [];
        const add = (section, video) => rows.push({ section, group: '', text: video.title, url: new URL(`https://www.youtube.com/watch?v=${video.id}`) });
        for (const playlist of playlists) {
            for (const video of (await youtubeList(playlist.url)).entries.filter(({ id }) => own.has(id))) {
                add(playlist.title, video);
                unlisted.delete(video.id);
            }
        }
        for (const video of unlisted.values()) add('Not in a playlist', video);
        return rows;
    },
});

const [name, file] = process.argv.slice(2);
const site = /^https:\/\/www\.youtube\.com\/@[^/]+$/.test(name) ? youtube(name) : SITES[name];
if (!site || !file) throw new Error('Usage: site-list.mjs <ibcc|deranged-physiology|https://www.youtube.com/@channel> <new note.md>');
if (existsSync(file)) throw new Error(`${file} already exists. It holds what has been read, so move it first.`);

const now = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16).replace('T', ' ');
const rows = await site.read();
const lines = ['---', 'Type: info-shelf', `Date Created: ${now}`, `Last Updated: ${now}`, 'Tags: []', 'Status: 🤖', `url: ${site.url}`, ...(site.feed ? [`feed: ${site.feed}`] : []), '---'];
const seen = new Set();
let section, group;
for (const row of rows) {
    const link = `- [ ] [${row.text.replace(/[[\]\\<`#$]/g, '\\$&')}](${row.url.href.replace(/#top$/, '').replace(/\(/g, '%28').replace(/\)/g, '%29')})`;
    if (seen.has(row.section + link)) continue;
    seen.add(row.section + link);
    if (row.section !== section) { lines.push('', `## ${section = row.section}`, ''); group = ''; }
    if (row.group !== group) lines.push(...(lines.at(-1) === '' ? [] : ['']), `### ${group = row.group}`, '');
    lines.push(link);
}
if (!seen.size) throw new Error('No articles found: the contents page has probably changed.');
writeFileSync(file, lines.join('\n') + '\n');
console.log(`${seen.size} rows written to ${file}`);
