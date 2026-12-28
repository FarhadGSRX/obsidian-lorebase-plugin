/** Reads and edits a shelf note: `## Section`, `### Subsection`, then `- [ ] [Title](address)`. */

export interface Entry {
    key: string;
    title: string;
    url: string;
    done: boolean;
    /** YYYY-MM-DD, or null when the entry was ticked without a date. */
    doneOn: string | null;
    /** Link path of the user's own note about the entry. */
    note: string | null;
}
export interface EntryGroup { title: string; entries: Entry[] }
export interface ShelfSection { title: string; groups: EntryGroup[] }

const BULLET = /^(\s*(?:[-*+]|\d+[.)])\s+)(?:\[(.)\]\s+)?(.*)$/;
const MARKDOWN_LINK = /(?<!!)\[((?:\\.|\[[^\]]*\]|[^[\]\\])*)\]\(<?(https?:\/\/(?:\\.|\([^()\s]*\)|[^()\s\\>])+)>?(?:\s+"[^"]*")?\)/i;
const BARE_LINK = /<?(https?:\/\/[^\s<>]*[^\s<>.,;:!?)])>?/i;
const NOTE_LINK = /\s*(?<!!)\[\[([^\]|#]+)[^\]]*\]\]/;
const DONE_STAMP = /\s*✅\s*(\d{4}-\d{2}-\d{2})/u;
const BLOCK_ID = /\s+\^[\w-]+\s*$/;

interface EntryLine { prefix: string; box: string; done: boolean; body: string; link: { title: string; url: string; start: number; end: number } }

/** Two links into one page are one entry, so the fragment is dropped unless it holds the route. */
export function entryKey(url: string): string {
    try {
        const { host, pathname, search, hash } = new URL(url);
        return host.replace(/^www\./, '') + pathname.replace(/\/+$/, '') + search + (/^#[/!]/.test(hash) ? hash : '');
    } catch {
        return url;
    }
}

const unescape = (text: string): string => text.replace(/\\([!-/:-@[-`{-~])/g, '$1');

function readLink(body: string): EntryLine['link'] | null {
    const markdown = MARKDOWN_LINK.exec(body);
    if (markdown) {
        const url = unescape(markdown[2]);
        return { title: unescape(markdown[1]).trim() || url, url, start: markdown.index, end: markdown.index + markdown[0].length };
    }
    const bare = BARE_LINK.exec(body);
    if (!bare) return null;
    const around = body.replace(bare[0], ' ').replace(DONE_STAMP, '').replace(NOTE_LINK, '').replace(BLOCK_ID, '');
    return { title: around.replace(/^[\s.,:–—-]+|[\s.,:–—-]+$/g, '') || bare[1], url: bare[1], start: bare.index, end: bare.index + bare[0].length };
}

function readEntryLine(line: string): EntryLine | null {
    const bullet = BULLET.exec(line);
    const link = bullet && readLink(bullet[3]);
    return link ? { prefix: bullet[1], box: bullet[2] ? `[${bullet[2]}] ` : '', done: bullet[2]?.toLowerCase() === 'x', body: bullet[3], link } : null;
}

/** Calls back for each line outside the frontmatter and code blocks. A returned string replaces the line. */
function mapLines(content: string, visit: (line: string) => string | void): string {
    const lines = content.split('\n');
    let fence = '';
    let frontmatter = lines[0].trimEnd() === '---';
    return lines.map((raw, index) => {
        const ending = raw.endsWith('\r') ? '\r' : '';
        const line = ending ? raw.slice(0, -1) : raw;
        if (frontmatter) {
            if (index && line.trimEnd() === '---') frontmatter = false;
            return raw;
        }
        const mark = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
        if (fence) {
            if (mark?.startsWith(fence)) fence = '';
            return raw;
        }
        if (mark) {
            fence = mark;
            return raw;
        }
        const next = visit(line);
        return typeof next === 'string' ? next + ending : raw;
    }).join('\n');
}

const entriesIn = (sections: readonly ShelfSection[]): Entry[] =>
    sections.flatMap(section => section.groups.flatMap(group => group.entries));

export function parseShelf(content: string): ShelfSection[] {
    const sections: ShelfSection[] = [];
    let section = '';
    let group = '';
    mapLines(content, line => {
        const heading = /^(#{1,6})\s+(.*?)\s*#*$/.exec(line);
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
        const rest = body.slice(0, link.start) + body.slice(link.end);
        list.entries.push({
            key: entryKey(link.url), title: link.title, url: link.url, done: found.done,
            doneOn: found.done ? DONE_STAMP.exec(rest)?.[1] ?? null : null,
            note: NOTE_LINK.exec(rest)?.[1].trim() ?? null,
        });
    });

    const merged = new Map<string, Pick<Entry, 'done' | 'doneOn' | 'note'>>();
    for (const entry of entriesIn(sections)) {
        const seen = merged.get(entry.key);
        merged.set(entry.key, {
            done: entry.done || Boolean(seen?.done),
            doneOn: seen?.doneOn ?? entry.doneOn,
            note: seen?.note ?? entry.note,
        });
    }
    for (const entry of entriesIn(sections)) Object.assign(entry, merged.get(entry.key));
    return sections;
}

export function countEntries(sections: readonly ShelfSection[]): { total: number; done: number } {
    const states = new Map(entriesIn(sections).map(entry => [entry.key, entry.done]));
    return { total: states.size, done: [...states.values()].filter(Boolean).length };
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

/** Applies an edit to the words around the link, so the link itself never changes. */
function editAround({ body, link }: EntryLine, edit: (text: string) => string): string {
    return edit(body.slice(0, link.start)) + body.slice(link.start, link.end) + edit(body.slice(link.end));
}

export function setEntryDone(content: string, key: string, done: boolean, today: string): string {
    return editEntry(content, key, line => {
        if (line.done === done) return null;
        const body = editAround(line, text => text.replace(DONE_STAMP, ''));
        return `${line.prefix}[${done ? 'x' : ' '}] ${done ? append(body, `✅ ${today}`) : body}`;
    });
}

/** `noteLink` is a complete wikilink, or null to remove the one that is there. */
export function linkEntryNote(content: string, key: string, noteLink: string | null): string {
    let written = false;
    return editEntry(content, key, line => {
        let body = editAround(line, text => text.replace(NOTE_LINK, ''));
        if (noteLink && !written) {
            const stamp = DONE_STAMP.exec(body)?.[0].trim();
            if (stamp) body = append(append(body.replace(DONE_STAMP, ''), noteLink), stamp);
            else body = append(body, noteLink);
            written = true;
        }
        return line.prefix + line.box + body;
    });
}
