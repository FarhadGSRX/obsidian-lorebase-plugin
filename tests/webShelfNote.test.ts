import { describe, expect, it } from 'vitest';
import { addEntries, entryKey, countEntries, linkEntryNote, parseShelf, setEntryState } from '../src/webShelves/note';

const NOTE = [
    '---', 'url: https://site.org/', '---',
    '- [Before any heading](https://site.org/intro)',
    '## Cardiology', '### Arrhythmia',
    '- [ ] [VT storm](https://site.org/storm/#top)',
    '- [x] [Torsade](https://site.org/torsade) ✅ 2026-12-01',
    '\t- [Nested](https://site.org/nested)',
    '## Neurology',
    '- [ ] [Storm, again](https://site.org/storm/#neuro)',
    '- 📝 A remark with no link',
    '```', '- [In a code block](https://site.org/code)', '```',
    '- [x] [Has a note](https://site.org/noted) [[Medicine/AF|AF]] ✅ 2026-12-02', '',
].join('\n');

const titles = (text: string) => parseShelf(text)
    .flatMap(section => section.groups.flatMap(group => group.entries.map(entry => entry.title)));
const find = (text: string, title: string) => parseShelf(text)
    .flatMap(section => section.groups.flatMap(group => group.entries)).find(entry => entry.title === title)!;

describe('parseShelf', () => {
    it('groups entries under their section and subsection, in order', () => {
        expect(parseShelf(NOTE).map(section => [section.title, section.groups.map(group => [group.title, group.entries.length])])).toEqual([
            ['', [['', 1]]], ['Cardiology', [['Arrhythmia', 3]]], ['Neurology', [['', 2]]],
        ]);
    });
    it('skips remarks, frontmatter and code blocks', () => {
        expect(titles(NOTE)).toEqual(['Before any heading', 'VT storm', 'Torsade', 'Nested', 'Storm, again', 'Has a note']);
    });
    it('reads the state, date and own note', () => {
        expect(find(NOTE, 'Torsade')).toMatchObject({ state: 'done', doneOn: '2026-12-01', note: null });
        expect(find(NOTE, 'VT storm')).toMatchObject({ state: 'todo', doneOn: null });
        expect(find(NOTE, 'Has a note')).toMatchObject({ state: 'done', note: 'Medicine/AF' });
        expect(find('- [-] [A](https://a.org/1) ✅ 2026-12-01', 'A')).toMatchObject({ state: 'skipped', doneOn: null });
        expect(find('- [/] [A](https://a.org/1)', 'A')).toMatchObject({ state: 'todo' });
    });
    it('reads addresses and titles with brackets, escapes and bare links', () => {
        const text = '- [ROX [index] a\\|b](https://a.org/S0012\\(24\\)05/x)\n- [Wiki](https://a.org/A_(b))\n- <https://a.org/bare>\n- Great review: https://a.org/plain.';
        expect(parseShelf(text)[0].groups[0].entries.map(a => [a.title, a.url])).toEqual([
            ['ROX [index] a|b', 'https://a.org/S0012(24)05/x'], ['Wiki', 'https://a.org/A_(b)'],
            ['https://a.org/bare', 'https://a.org/bare'], ['Great review', 'https://a.org/plain'],
        ]);
    });
    it('shows every listing of a page as done when one is ticked', () => {
        const text = '- [ ] [A](https://a.org/p#x)\n- [x] [B](https://a.org/p/#y) ✅ 2026-01-02';
        expect(find(text, 'A')).toMatchObject({ state: 'done', doneOn: '2026-01-02' });
    });
    it('shows every listing of a page as skipped when one is, unless one is ticked', () => {
        const text = '- [ ] [A](https://a.org/p)\n- [-] [B](https://a.org/p)';
        expect(find(text, 'A').state).toBe('skipped');
        expect(find(`${text}\n- [x] [C](https://a.org/p)`, 'A').state).toBe('done');
        expect(find(`- [x] [C](https://a.org/p)\n${text}`, 'B').state).toBe('done');
    });
    it('never treats another kind of link as an entry', () => {
        expect(titles('- [x](javascript:alert(1))\n- [[Note]]\n- [f](file:///c:/x)')).toEqual([]);
    });
});

describe('entryKey', () => {
    it('ignores the fragment, a last slash, the scheme and www', () => {
        expect(new Set(['https://a.org/p', 'http://www.a.org/p/', 'https://A.org/p/#top'].map(entryKey)).size).toBe(1);
    });
    it('knows a YouTube video by its id', () => {
        const same = ['https://www.youtube.com/watch?v=aB1', 'https://youtu.be/aB1?t=30', 'https://m.youtube.com/watch?list=PL1&v=aB1&t=9s', 'https://youtu.be/aB1/', 'https://www.youtube.com/live/aB1?si=x', 'https://www.youtube.com/shorts/aB1', 'https://music.youtube.com/watch?v=aB1'];
        expect(new Set(same.map(entryKey))).toEqual(new Set(['youtube.com/watch?v=aB1']));
        expect(entryKey('https://www.youtube.com/@StrongMed')).toBe('youtube.com/@StrongMed');
        expect(entryKey('https://notyoutube.com/watch?v=aB1')).toBe('notyoutube.com/watch?v=aB1');
    });
    it('ignores tracking parts only', () => {
        expect(entryKey('https://a.org/p?utm_source=x&id=2&utm_medium=y')).toBe('a.org/p?id=2');
        expect(entryKey('https://a.org/p?utm_source=x')).toBe('a.org/p');
    });
    it('keeps the query, the path case and routes held in the fragment', () => {
        expect(new Set(['https://a.org/p', 'https://a.org/p?x=1', 'https://a.org/P', 'https://a.org/p#/r', 'https://a.org/p#!r'].map(entryKey)).size).toBe(5);
    });
});

it('counts a page listed twice once', () => {
    expect(countEntries(parseShelf(NOTE))).toEqual({ total: 5, done: 2, skipped: 0 });
});
it('leaves skipped entries out of the total', () => {
    expect(countEntries(parseShelf(`${NOTE}- [-] [S](https://a.org/s)\n- [-] [S again](https://a.org/s)\n`))).toEqual({ total: 5, done: 2, skipped: 1 });
});

describe('setEntryState', () => {
    const storm = entryKey('https://site.org/storm');
    it('ticks every listing with the date and changes nothing else', () => {
        const next = setEntryState(NOTE, storm, 'done', '2026-12-27');
        const changed = next.split('\n').filter((line, i) => line !== NOTE.split('\n')[i]);
        expect(changed).toEqual(['- [x] [VT storm](https://site.org/storm/#top) ✅ 2026-12-27', '- [x] [Storm, again](https://site.org/storm/#neuro) ✅ 2026-12-27']);
    });
    it('goes back to exactly the note it started from', () => {
        expect(setEntryState(setEntryState(NOTE, storm, 'done', '2026-12-27'), storm, 'todo', '2026-12-28')).toBe(NOTE);
    });
    it('adds a checkbox to a plain bullet and keeps indent, line endings and block ids', () => {
        const text = 'a\r\n\t* [N](https://a.org/n) ^id1\r\nb';
        expect(setEntryState(text, entryKey('https://a.org/n'), 'done', '2026-12-27')).toBe('a\r\n\t* [x] [N](https://a.org/n) ✅ 2026-12-27 ^id1\r\nb');
    });
    it('keeps the first date when an entry is already done', () => {
        const text = '- [x] [N](https://a.org/n) ✅ 2026-01-01';
        expect(setEntryState(text, entryKey('https://a.org/n'), 'done', '2026-12-27')).toBe(text);
    });
    it('skips every listing by changing the box only, and back', () => {
        const text = '- [ ] [N](https://a.org/n) [[AF]] ✅ 2020-01-01 mine ^id\r\n> - [ ] [M](https://a.org/n#x) ✅ 2020-01-01\r\n- [ ] [O](https://a.org/o)';
        const skipped = setEntryState(text, entryKey('https://a.org/n'), 'skipped', '2026-12-27');
        expect(skipped).toBe(text.replace('- [ ] [N]', '- [-] [N]').replace('- [ ] [M]', '- [-] [M]'));
        expect(setEntryState(skipped, entryKey('https://a.org/n'), 'todo', '2026-12-27')).toBe(text);
    });
    it('dates an entry that was skipped and then done, and drops that date when it is skipped again', () => {
        const key = entryKey('https://a.org/n'), skipped = '- [-] [N](https://a.org/n)';
        const done = setEntryState(skipped, key, 'done', '2026-12-27');
        expect(done).toBe('- [x] [N](https://a.org/n) ✅ 2026-12-27');
        expect(setEntryState(done, key, 'skipped', '2026-12-28')).toBe(skipped);
    });
});

describe('linkEntryNote', () => {
    const key = entryKey('https://a.org/n');
    it('adds, replaces and removes the note without touching the date', () => {
        const added = linkEntryNote('- [x] [N](https://a.org/n) ✅ 2026-01-01', key, '[[AF]]');
        expect(added).toBe('- [x] [N](https://a.org/n) [[AF]] ✅ 2026-01-01');
        const replaced = linkEntryNote(added, key, '[[VT|Storm]]');
        expect(replaced).toBe('- [x] [N](https://a.org/n) [[VT|Storm]] ✅ 2026-01-01');
        expect(linkEntryNote(replaced, key, null)).toBe('- [x] [N](https://a.org/n) ✅ 2026-01-01');
    });
    it('writes the note once when the entry is listed twice, and both rows show it', () => {
        const text = '- [ ] [A](https://a.org/n)\n- [ ] [B](https://a.org/n)';
        const added = linkEntryNote(text, key, '[[AF]]');
        expect(added).toBe('- [ ] [A](https://a.org/n) [[AF]]\n- [ ] [B](https://a.org/n)');
        expect(find(added, 'B').note).toBe('AF');
        expect(linkEntryNote(added, key, null)).toBe(text);
    });
    it('leaves every other wikilink alone, on the line and on other rows for the page', () => {
        const text = '- [ ] [[Sepsis]]: [A](https://a.org/n) with [[Fluids]] detail\n- [ ] [B](https://a.org/n#x) [[Mine]] and [[Other]]\n- [ ] [C](https://a.org/n) [[Third]]';
        expect(find(text, 'A').note).toBe('Mine');
        expect(linkEntryNote(text, key, null)).toBe(text.replace(' [[Mine]]', ''));
        expect(linkEntryNote(text, key, '[[New]]')).toBe(text.replace('[[Mine]]', '[[New]]'));
    });
    it('can add a note to a line that mentions another note', () => {
        const text = '- [ ] [[Sepsis]]: [A](https://a.org/n) with [[Fluids]] ^id';
        expect(find(text, 'A').note).toBeNull();
        expect(linkEntryNote(text, key, '[[AF]]')).toBe('- [ ] [[Sepsis]]: [A](https://a.org/n) [[AF]] with [[Fluids]] ^id');
    });
});

describe('unusual Markdown', () => {
    it('is not thrown off by an inline code span in triple backticks', () => {
        expect(titles('```code``` is inline\n- [A](https://a.org/1)')).toEqual(['A']);
    });
    it('skips a code block opened on a bullet', () => {
        expect(titles('- ```\n  - [No](https://a.org/1)\n  ```\n- [Yes](https://a.org/2)')).toEqual(['Yes']);
    });
    it('closes a code block only on a bare fence of at least the same length', () => {
        expect(titles('````\n```\n- [No](https://a.org/1)\n````js\n- [No](https://a.org/2)\n````\n- [Yes](https://a.org/3)')).toEqual(['Yes']);
    });
    it('skips comments that span lines, and keeps lines with a comment inside them', () => {
        const text = '%%\n- [No](https://a.org/1)\n%%\n<!-- x\n- [No](https://a.org/2)\n-->\n- [Yes](https://a.org/3) <!-- id --> %%x%%\n- [Also](https://a.org/4)';
        expect(titles(text)).toEqual(['Yes', 'Also']);
    });
    it('reads and ticks links in a callout', () => {
        const text = '> [!note] Reading\n> - [ ] [A](https://a.org/n)';
        expect(titles(text)).toEqual(['A']);
        expect(setEntryState(text, entryKey('https://a.org/n'), 'done', '2026-12-27')).toBe(`${text.replace('[ ]', '[x]')} ✅ 2026-12-27`);
    });
    it('reads link titles in single quotes and brackets nested twice', () => {
        const found = parseShelf("- [T](https://a.org/q 'tip')\n- [U](https://a.org/(b(c)d))")[0].groups[0].entries;
        expect(found.map(entry => [entry.title, entry.url])).toEqual([['T', 'https://a.org/q'], ['U', 'https://a.org/(b(c)d)']]);
    });
    it.each(['✅ 2020-01-01 [A](https://a.org/n)', '[A](https://a.org/n) seen ✅ 2020-01-01', '[A](https://a.org/n) ✅ 2020-01-01 [[Mine]] on this'])('keeps a date the user wrote: %s', body => {
        const on = setEntryState(`- [ ] ${body}`, entryKey('https://a.org/n'), 'done', '2026-12-27');
        expect(on).toBe(`- [x] ${body} ✅ 2026-12-27`);
        expect(setEntryState(on, entryKey('https://a.org/n'), 'todo', '')).toBe(`- [ ] ${body}`);
    });
    it('never turns the user\'s own wikilink into the linked note by unticking', () => {
        const text = '- [x] [A](https://a.org/n) ✅ 2026-12-28 [[Mine]] on this';
        expect(find(setEntryState(text, entryKey('https://a.org/n'), 'todo', ''), 'A').note).toBeNull();
    });
    it('reads a link title followed by a space, and leaves out links it could not edit around safely', () => {
        const text = '- [T](https://a.org/1 "tip" )\n- [No](<https://a.org/a b>)\n- [No](https://a.org/2 (tip))\n- ![No](https://a.org/3.png)\n- https://a.org/4![No](https://a.org/5)';
        expect(titles(text)).toEqual(['T']);
        expect(linkEntryNote(text, entryKey('https://a.org/1'), '[[VT]]')).toBe(text.replace('"tip" )', '"tip" ) [[VT]]'));
    });
    it.each(['Use `%%` to hide', 'Type `<!--`', 'Sensitivity 100%% here', '> ```\n> code', '- ```\n  code', '---', '1. ```\n\t code\n\t```'])('does not let "%s" hide the entries after it', text => {
        expect(titles(`${text}\n- [A](https://a.org/1)`)).toEqual(['A']);
    });
    it('skips a link inside a comment on the same line', () => {
        const text = '- [ ] %%[No](https://a.org/1)%% [Yes](https://a.org/2) <!-- [No](https://a.org/3) -->';
        expect(titles(text)).toEqual(['Yes']);
        expect(linkEntryNote(text, entryKey('https://a.org/2'), '[[N]]')).toBe(text.replace('/2)', '/2) [[N]]'));
    });
});

describe('addEntries', () => {
    const item = (n: number, year = '2026') => ({ title: `T${n}`, url: `https://x.org/${n}`, year });
    const row = (n: number) => `- [ ] [T${n}](https://x.org/${n})`;

    it('makes a section for each year in an empty note, newest first', () => {
        expect(addEntries('---\nfeed: f\n---\n', [item(3), item(2), item(1, '2025')]))
            .toEqual({ added: 3, content: `---\nfeed: f\n---\n\n## 2026\n\n${row(3)}\n${row(2)}\n\n## 2025\n\n${row(1)}\n` });
    });
    it('puts new entries above the others of that year, and leaves out those already there', () => {
        const note = `## 2026\n\nMy words\n\n- [x] [Mine](https://www.x.org/2/) ✅ 2026-01-01\n- [-] [T1](https://x.org/1)\n`;
        expect(addEntries(note, [item(3), item(2), item(1)])).toEqual({ added: 1, content: note.replace('- [x]', `${row(3)}\n- [x]`) });
    });
    it('returns the same note when nothing is new, and counts a repeated item once', () => {
        const note = `${row(1)}\n`;
        expect(addEntries(note, [item(1)])).toEqual({ added: 0, content: note });
        expect(addEntries('', [item(1), item(1)]).added).toBe(1);
    });
    it('keeps the years in order, above sections that are not years', () => {
        const note = '# Channel\n## 2027\n- a\n## 2025\n- b\n## Topic\n- c';
        expect(addEntries(note, [item(1)]).content).toBe(`# Channel\n## 2027\n- a\n\n## 2026\n\n${row(1)}\n\n## 2025\n- b\n## Topic\n- c\n`);
        expect(addEntries(note, [item(1, '2024')]).content).toBe(`# Channel\n## 2027\n- a\n## 2025\n- b\n\n## 2024\n\n${row(1)}\n\n## Topic\n- c\n`);
    });
    it('does not split a nested list, and keeps line endings', () => {
        const note = '## 2026\r\n- Topic\r\n\t- [ ] [In](https://x.org/9)\r\n';
        expect(addEntries(note, [item(1)]).content).toBe(`## 2026\r\n\r\n${row(1)}\r\n\r\n- Topic\r\n\t- [ ] [In](https://x.org/9)\r\n`);
        expect(addEntries('a\r\n## 2026', [item(1)]).content).toBe(`a\r\n## 2026\r\n\r\n${row(1)}\r\n\r\n`);
    });
    it('writes any title and address so that they read back the same', () => {
        const titles = ['A [b] c]', '%%x%% <!-- y --> z', '`code` #task \\ $5', '**b** ~~s~~ ==h== [[w]]', '] (z)', 'last'];
        const urls = ['https://x.org/a(b', 'https://x.org/a b', 'https://x.org/a(b)c', 'https://x.org/?a=<b>', 'https://x.org/a\\b', 'https://x.org/%%a%%'];
        const { content, added } = addEntries('', titles.map((title, n) => ({ title, url: urls[n], year: '2026' })));
        const entries = parseShelf(content)[0].groups[0].entries;
        expect(added).toBe(6);
        expect(entries.map(entry => entry.title)).toEqual(titles);
        expect(entries.map(entry => entry.url)).toEqual(['https://x.org/a%28b', 'https://x.org/a%20b', 'https://x.org/a(b)c', 'https://x.org/?a=%3Cb%3E', 'https://x.org/a\\b', 'https://x.org/%25%25a%25%25']);
        expect(content).not.toMatch(/(^|[^\\])#task/m);
        expect(addEntries(content, titles.map((title, n) => ({ title, url: urls[n], year: '2026' }))).added).toBe(0);
    });
    it('refuses a note whose end is hidden by an open code block or comment', () => {
        for (const note of ['```\ncode\n', '%%\nremark\n']) expect(() => addEntries(note, [item(1)])).toThrow();
    });
});

it('changes only what it should in 3000 random notes', () => {
    let seed = 47;
    const pick = <T,>(items: T[]): T => items[Math.floor(((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32) * items.length)];
    const urls = ['https://a.org/1', 'https://a.org/1#x', 'https://a.org/2', 'https://b.org/(q(r)s)'];
    const link = () => pick([(url: string) => `[A](${url})`, (url: string) => `[B [c]](${url} "t" )`, (url: string) => `[bad](${url} (t))`, (url: string) => `![i](${url})`, (url: string) => url])(pick(urls));
    const word = () => pick(['', 'text', '[[Mine]]', '✅ 2020-01-01', '%%c%%', '<!-- c -->', '`%%`', '(x)']);
    const line = () => pick([
        () => `${pick(['- [ ] ', '- [x] ', '- [ ] ', '- [-] ', '> - [ ] ', '\t- [ ] '])}${[word(), link(), word(), pick(['', link()]), word()].filter(Boolean).join(' ')}${pick(['', ' ^id'])}`,
        () => pick(['## S', '## 2026', '', 'text', '```', '- ```', '> ```', '%%', '---']),
    ])();
    for (let round = 0; round < 3000; round++) {
        const text = Array.from({ length: 6 }, line).join(pick(['\n', '\r\n']));
        const entry = parseShelf(text)[0]?.groups[0].entries[0];
        if (!entry) continue;
        const linked = linkEntryNote(text, entry.key, '[[ZZ]]');
        expect(linked.split('\n').filter((row, index) => row !== text.split('\n')[index]), text).toHaveLength(1);
        if (!entry.note) expect(linkEntryNote(linked, entry.key, null)).toBe(text);
        const setTo = (content: string, state: 'todo' | 'done' | 'skipped') => setEntryState(content, entry.key, state, '2026-12-28');
        const uniform = text.split('\n').filter(row => row.includes('[-]')).length === 0;
        if (entry.state === 'todo') for (const state of ['done', 'skipped'] as const) expect(setTo(setTo(text, state), 'todo'), text).toBe(text);
        if (entry.state !== 'done' && uniform) expect(setTo(setTo(setTo(text, 'skipped'), 'done'), 'todo'), text).toBe(text);
        for (const state of ['todo', 'done', 'skipped'] as const) {
            const read = parseShelf(setTo(text, state)).flatMap(section => section.groups.flatMap(group => group.entries));
            expect(read.filter(({ key }) => key === entry.key).every(found => found.state === state), text).toBe(true);
            expect(read.filter(({ key }) => key !== entry.key), text).toEqual(parseShelf(text).flatMap(section => section.groups.flatMap(group => group.entries)).filter(({ key }) => key !== entry.key));
        }
        let grown = '';
        try { grown = addEntries(text, [{ title: 'New', url: 'https://new.org/1', year: '2026' }]).content; } catch { continue; }
        const rows = grown.split(/\r?\n/);
        const kept = text.split(/\r?\n/).every(row => { const at = rows.indexOf(row); return at >= 0 && rows.splice(0, at + 1).length > 0; });
        expect(kept, text).toBe(true);
        const read = (content: string) => parseShelf(content).flatMap(section => section.groups.flatMap(group => group.entries)).filter(({ url }) => url !== 'https://new.org/1');
        expect(read(grown), text).toEqual(read(text));
    }
});
