/** Reads and edits a shelf note: `## Section`, `### Subsection`, then `- [ ] [Title](address)`. */

import type { FeedItem } from './feed';

export type EntryState = 'todo' | 'done' | 'skipped';
export interface Entry {
    key: string;
    title: string;
    url: string;
    state: EntryState;
    /** YYYY-MM-DD, or null when the entry was ticked without a date. */
    doneOn: string | null;
    /** Link path of the user's own note about the entry. */
    note: string | null;
    /** Path of a note elsewhere in the vault that names this page. Found again at each load, never written down. */
    foundNote?: string | null;
}
export interface EntryGroup { title: string; entries: Entry[] }
export interface ShelfSection { title: string; groups: EntryGroup[] }

const HEADING = /^(#{1,6})\s+(.*?)\s*#*$/;
const BULLET = /^((?:\s*>)*\s*(?:[-*+]|\d+[.)])\s+)(?:\[(.)\]\s+)?(.*)$/;
const MARKDOWN_LINK = /(?<!!)\[((?:\\.|\[[^\]]*\]|[^[\]\\])*)\]\(<?(https?:\/\/(?:\\.|\((?:[^()\s]|\([^()\s]*\))*\)|[^()\s\\>])+)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/i;
const BARE_LINK = /<?(https?:\/\/[^\s<>]*[^\s<>.,;:!?)])>?/i;
/** The linked note comes straight after the entry's own link. A wikilink anywhere else is the user's own text. */
const NOTE_LINK = /^\s*\[\[([^\]|#]+)[^\]]*\]\]/;
/** Only the date that ends the line is the entry's own. */
const DONE_STAMP = /\s*✅\s*(\d{4}-\d{2}-\d{2})(?=\s*(?:\^[\w-]+\s*)?$)/u;
const BLOCK_ID = /\s+\^[\w-]+\s*$/;
const FENCE_OPEN = /^((?:\s|>|[-*+]\s|\d+[.)]\s)*)(`{3,}(?!.*`)|~{3,})/;
const FENCE_CLOSE = /^[\s>]*(`{3,}|~{3,})\s*$/;
/** A comment over several lines has to start its line, so that a stray %% in a sentence hides nothing. */
const COMMENT_OPEN = /^[\s>]*(%%|<!--)/;
const MARKS: Record<EntryState, string> = { todo: ' ', done: 'x', skipped: '-' };

interface EntryLine { prefix: string; box: string; state: EntryState; body: string; link: { title: string; url: string; end: number } }

/** Two links into one page are one entry, so the fragment is dropped unless it holds the route. */
export function entryKey(url: string): string {
    try {
        const { host, pathname, search, searchParams, hash } = new URL(url);
        const video = host === 'youtu.be' ? pathname.split('/')[1]
            : /(^|\.)youtube\.com$/.test(host) ? /^\/(?:live|shorts|embed)\/([\w-]+)/.exec(pathname)?.[1] ?? (pathname === '/watch' && searchParams.get('v')) : null;
        if (video) return `youtube.com/watch?v=${video}`;
        const query = search.slice(1).split('&').filter(part => part && !/^utm_/i.test(part)).join('&');
        return host.replace(/^www\./, '') + pathname.replace(/\/+$/, '') + (query && `?${query}`) + (/^#[/!]/.test(hash) ? hash : '');
    } catch {
        return url;
    }
}

/** Blanks out comments within the line. The length stays the same, so positions still fit the original. */
const hideComments = (line: string): string => line.replace(/%%.*?%%|<!--.*?-->/g, comment => ' '.repeat(comment.length));
const unescape = (text: string): string => text.replace(/\\([!-/:-@[-`{-~])/g, '$1');

function readLink(body: string): EntryLine['link'] | null {
    const markdown = MARKDOWN_LINK.exec(body);
    if (markdown) {
        const url = unescape(markdown[2]);
        return { title: unescape(markdown[1]).trim() || url, url, end: markdown.index + markdown[0].length };
    }
    const bare = BARE_LINK.exec(body);
    // An address in link syntax that wasn't read above can't be edited around safely.
    if (!bare || /\]\($/.test(body.slice(0, bare.index)) || bare[1].includes('](')) return null;
    const after = body.slice(bare.index + bare[0].length).replace(NOTE_LINK, '');
    const around = `${body.slice(0, bare.index)} ${after}`.replace(DONE_STAMP, '').replace(BLOCK_ID, '');
    return { title: around.replace(/^[\s.,:–—-]+|[\s.,:–—-]+$/g, '') || bare[1], url: bare[1], end: bare.index + bare[0].length };
}

function readEntryLine(line: string): EntryLine | null {
    const bullet = BULLET.exec(line);
    const link = bullet && readLink(hideComments(bullet[3]));
    if (!link) return null;
    const mark = bullet[2]?.toLowerCase();
    const state = mark === MARKS.done ? 'done' : mark === MARKS.skipped ? 'skipped' : 'todo';
    return { prefix: bullet[1], box: bullet[2] ? `[${bullet[2]}] ` : '', state, body: bullet[3], link };
}

/** Calls back for each line outside the frontmatter, code blocks and comments. A returned string replaces the line. */
function mapLines(content: string, visit: (line: string, index: number) => string | void): string {
    const lines = content.split('\n');
    const frontmatterEnd = lines[0].trimEnd() === '---' ? lines.findIndex((line, index) => index > 0 && line.trimEnd() === '---') : -1;
    let fence: { mark: string; endsBefore: (line: string) => boolean } | null = null;
    let commentEnd = '';
    return lines.map((raw, index) => {
        const ending = raw.endsWith('\r') ? '\r' : '';
        const line = ending ? raw.slice(0, -1) : raw;
        if (index <= frontmatterEnd) return raw;
        if (fence && !fence.endsBefore(line)) {
            if (FENCE_CLOSE.exec(line)?.[1].startsWith(fence.mark)) fence = null;
            return raw;
        }
        fence = null;
        if (commentEnd) {
            if (line.includes(commentEnd)) commentEnd = '';
            return raw;
        }
        const opening = FENCE_OPEN.exec(line);
        if (opening) {
            fence = { mark: opening[2], endsBefore: containerEnd(opening[1]) };
            return raw;
        }
        const comment = COMMENT_OPEN.exec(hideComments(line));
        if (comment) commentEnd = comment[1] === '%%' ? '%%' : '-->';
        const next = visit(line, index);
        return typeof next === 'string' ? next + ending : raw;
    }).join('\n');
}

/** A code block inside a quote or a list item ends with it, even when nothing closes it. */
function containerEnd(prefix: string): (line: string) => boolean {
    if (prefix.includes('>')) return line => !/^\s*>/.test(line);
    const width = (text: string): number => text.replace(/\t/g, '    ').length;
    return /\S/.test(prefix) ? line => /\S/.test(line) && width(/^\s*/.exec(line)![0]) < width(prefix) : () => false;
}

export const entriesIn = (sections: readonly ShelfSection[]): Entry[] =>
    sections.flatMap(section => section.groups.flatMap(group => group.entries));

export function parseShelf(content: string): ShelfSection[] {
    const sections: ShelfSection[] = [];
    let section = '';
    let group = '';
    mapLines(content, line => {
        const heading = HEADING.exec(line);
        if (heading) {
            if (heading[1].length <= 2) { section = heading[1].length === 2 ? heading[2] : ''; group = ''; }
            else group = heading[2];
            return;
        }
        const found = readEntryLine(line);
        if (!found) return;
        let target = sections[sections.length - 1];
        if (target?.title !== section) sections.push(target = { title: section, groups: [] });
        let list = target.groups[target.groups.length - 1];
        if (list?.title !== group) target.groups.push(list = { title: group, entries: [] });
        const { body, link } = found;
        const after = body.slice(link.end);
        list.entries.push({
            key: entryKey(link.url), title: link.title, url: link.url, state: found.state,
            doneOn: found.state === 'done' ? DONE_STAMP.exec(after)?.[1] ?? null : null,
            note: NOTE_LINK.exec(after)?.[1].trim() ?? null,
        });
    });

    const merged = new Map<string, Pick<Entry, 'state' | 'doneOn' | 'note'>>();
    for (const entry of entriesIn(sections)) {
        const seen = merged.get(entry.key);
        merged.set(entry.key, {
            state: (['done', 'skipped'] as const).find(state => entry.state === state || seen?.state === state) ?? 'todo',
            doneOn: seen?.doneOn ?? entry.doneOn,
            note: seen?.note ?? entry.note,
        });
    }
    for (const entry of entriesIn(sections)) Object.assign(entry, merged.get(entry.key));
    return sections;
}

export interface EntryCount {
    /** Everything but the skipped entries. */
    total: number;
    done: number;
    skipped: number;
}

export function countEntries(sections: readonly ShelfSection[]): EntryCount {
    const states = [...new Map(entriesIn(sections).map(entry => [entry.key, entry.state])).values()];
    const count = (state: EntryState): number => states.filter(other => other === state).length;
    return { total: states.length - count('skipped'), done: count('done'), skipped: count('skipped') };
}

function editEntry(content: string, key: string, edit: (line: EntryLine) => string | null): string {
    return mapLines(content, line => {
        const found = readEntryLine(line);
        return found && entryKey(found.link.url) === key ? edit(found) ?? undefined : undefined;
    });
}

/** Adds text after the line's own words, ahead of a block id, which has to stay last. */
function append(body: string, text: string): string {
    const id = BLOCK_ID.exec(body)?.[0] ?? '';
    return body.slice(0, body.length - id.length).trimEnd() + ` ${text}` + id;
}

export function setEntryState(content: string, key: string, state: EntryState, today: string): string {
    return editEntry(content, key, ({ prefix, body, link, state: before }) => {
        if (before === state) return null;
        const undated = before === 'done' ? body.slice(0, link.end) + body.slice(link.end).replace(DONE_STAMP, '') : body;
        return `${prefix}[${MARKS[state]}] ${state === 'done' ? append(body, `✅ ${today}`) : undated}`;
    });
}

/**
 * `noteLink` is a complete wikilink, or null to remove the one that is there.
 * Changes one row only: the one whose note the entry shows, or else its first.
 */
export function linkEntryNote(content: string, key: string, noteLink: string | null): string {
    const hasNote = entriesIn(parseShelf(content)).some(entry => entry.key === key && entry.note);
    let changed = false;
    return editEntry(content, key, ({ prefix, box, body, link }) => {
        const after = body.slice(link.end);
        if (changed || (hasNote && !NOTE_LINK.test(after))) return null;
        changed = true;
        return prefix + box + body.slice(0, link.end) + (noteLink ? ` ${noteLink}` : '') + after.replace(NOTE_LINK, '');
    });
}

/** The address is changed only when it wouldn't read back as it is. */
function newRow({ title, url }: FeedItem): string {
    const start = `- [ ] [${title.replace(/[\\[\]<`*#$~=]|(?<=<)!|%(?=%)|(?<=%)%/g, '\\$&')}](`;
    const row = `${start}${url})`;
    return readEntryLine(row)?.link.url === url ? row : `${start}${url.replace(/[\s()<>\\]|%(?=%)|(?<=%)%/g, char => `%${char.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`)})`;
}

const keyOfRow = (row: string): string => entryKey(readEntryLine(row)!.link.url);

/** Adds the items the note doesn't list yet to a `## 2026` section for their year, in the order given. Nothing else in the note changes. */
export function addEntries(content: string, items: readonly FeedItem[]): { content: string; added: number } {
    const known = new Set(entriesIn(parseShelf(content)).map(entry => entry.key));
    const years = new Map<string, string[]>();
    let added = 0;
    for (const item of items) {
        const row = newRow(item);
        const key = keyOfRow(row);
        if (known.has(key)) continue;
        known.add(key);
        added++;
        years.set(item.year, [...years.get(item.year) ?? [], row]);
    }
    let next = content;
    for (const [year, rows] of years) next = addToYear(next, year, rows);
    // Rows that can't be read back would be added again at every check.
    const readable = new Set(entriesIn(parseShelf(next)).map(entry => entry.key));
    if ([...known].some(key => !readable.has(key))) throw new Error('The end of the note is inside a code block or a comment.');
    return { content: next, added };
}

function addToYear(original: string, year: string, rows: readonly string[]): string {
    const ending = original.includes('\r\n') ? '\r' : '';
    const content = !original || original.endsWith('\n') ? original : `${original}${ending}\n`;
    const lines = content.split('\n');
    let own = -1;
    let ownList: 'none' | 'other' | number = 'none';
    let below = -1;
    let inOwn = false;
    mapLines(content, (line, index) => {
        const heading = HEADING.exec(line);
        if (heading) {
            const [, { length: level }, title] = heading;
            inOwn = own < 0 && level === 2 && title === year;
            if (inOwn) own = index;
            else if (below < 0 && level === 2 && !(/^\d{4}$/.test(title) && title > year)) below = index;
        } else if (inOwn && ownList === 'none' && /^[-*+]\s/.test(line)) ownList = readEntryLine(line) ? index : 'other';
    });
    const insert = (at: number, added: readonly string[]): string =>
        [...lines.slice(0, at), ...added.map(line => line + ending), ...lines.slice(at)].join('\n');
    if (own >= 0) return typeof ownList === 'number' ? insert(ownList, rows) : insert(own + 1, ['', ...rows, '']);
    const section = [`## ${year}`, '', ...rows];
    if (below >= 0) return insert(below, [...(below > 0 && lines[below - 1].trim() ? [''] : []), ...section, '']);
    const text = content.replace(/[\r\n]+$/, '');
    const gap = text ? `${ending}\n${ending}\n` : '';
    return text + gap + section.join(`${ending}\n`) + `${ending}\n`;
}
