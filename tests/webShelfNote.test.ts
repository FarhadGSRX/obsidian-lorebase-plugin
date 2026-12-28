import { describe, expect, it } from 'vitest';
import { entryKey, countEntries, linkEntryNote, parseShelf, setEntryDone } from '../src/webShelves/note';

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
        expect(find(NOTE, 'Torsade')).toMatchObject({ done: true, doneOn: '2026-12-01', note: null });
        expect(find(NOTE, 'VT storm')).toMatchObject({ done: false, doneOn: null });
        expect(find(NOTE, 'Has a note')).toMatchObject({ done: true, note: 'Medicine/AF' });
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
        expect(find(text, 'A')).toMatchObject({ done: true, doneOn: '2026-01-02' });
    });
    it('never treats another kind of link as an entry', () => {
        expect(titles('- [x](javascript:alert(1))\n- [[Note]]\n- [f](file:///c:/x)')).toEqual([]);
    });
});

describe('entryKey', () => {
    it('ignores the fragment, a last slash, the scheme and www', () => {
        expect(new Set(['https://a.org/p', 'http://www.a.org/p/', 'https://A.org/p/#top'].map(entryKey)).size).toBe(1);
    });
    it('keeps the query, the path case and routes held in the fragment', () => {
        expect(new Set(['https://a.org/p', 'https://a.org/p?x=1', 'https://a.org/P', 'https://a.org/p#/r', 'https://a.org/p#!r'].map(entryKey)).size).toBe(5);
    });
});

it('counts a page listed twice once', () => {
    expect(countEntries(parseShelf(NOTE))).toEqual({ total: 5, done: 2 });
});

describe('setEntryDone', () => {
    const storm = entryKey('https://site.org/storm');
    it('ticks every listing with the date and changes nothing else', () => {
        const next = setEntryDone(NOTE, storm, true, '2026-12-27');
        const changed = next.split('\n').filter((line, i) => line !== NOTE.split('\n')[i]);
        expect(changed).toEqual(['- [x] [VT storm](https://site.org/storm/#top) ✅ 2026-12-27', '- [x] [Storm, again](https://site.org/storm/#neuro) ✅ 2026-12-27']);
    });
    it('goes back to exactly the note it started from', () => {
        expect(setEntryDone(setEntryDone(NOTE, storm, true, '2026-12-27'), storm, false, '2026-12-28')).toBe(NOTE);
    });
    it('adds a checkbox to a plain bullet and keeps indent, line endings and block ids', () => {
        const text = 'a\r\n\t* [N](https://a.org/n) ^id1\r\nb';
        expect(setEntryDone(text, entryKey('https://a.org/n'), true, '2026-12-27')).toBe('a\r\n\t* [x] [N](https://a.org/n) ✅ 2026-12-27 ^id1\r\nb');
    });
    it('keeps the first date when an entry is already done', () => {
        const text = '- [x] [N](https://a.org/n) ✅ 2026-01-01';
        expect(setEntryDone(text, entryKey('https://a.org/n'), true, '2026-12-27')).toBe(text);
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
    it('writes the note once when the entry is listed twice, and removes it from both', () => {
        const text = '- [ ] [A](https://a.org/n)\n- [ ] [B](https://a.org/n)';
        const added = linkEntryNote(text, key, '[[AF]]');
        expect(added).toBe('- [ ] [A](https://a.org/n) [[AF]]\n- [ ] [B](https://a.org/n)');
        expect(find(added, 'B').note).toBe('AF');
        expect(linkEntryNote(added, key, null)).toBe(text);
    });
});
