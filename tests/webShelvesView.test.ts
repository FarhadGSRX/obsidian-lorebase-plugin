// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const { notices, menus, pickers } = vi.hoisted(() => ({
    notices: [] as string[],
    menus: [] as Array<Array<{ title: string; click: () => void }>>,
    pickers: [] as Array<{ onChooseItem(file: unknown): void }>,
}));
vi.mock('obsidian', async importOriginal => ({
    ...await importOriginal<object>(),
    ItemView: class {
        contentEl = document.body.createDiv();
        app: unknown;
        constructor(public leaf: { app: unknown }) { this.app = leaf.app; }
        registerEvent(): void {}
        setState(): Promise<void> { return Promise.resolve(); }
        getState(): object { return {}; }
    },
    FuzzySuggestModal: class { setPlaceholder(): void {} open(): void { pickers.push(this as never); } },
    Menu: class {
        private entries: Array<{ title: string; click: () => void }> = [];
        addItem(build: (item: object) => void): void {
            const entry = { title: '', click: () => undefined as void };
            const item = { setTitle: (title: string) => { entry.title = title; return item; }, setIcon: () => item, onClick: (click: () => void) => { entry.click = click; return item; } };
            build(item); this.entries.push(entry);
        }
        showAtMouseEvent(): void { menus.push(this.entries); }
    },
    Notice: class { constructor(text: string) { notices.push(text); } },
    normalizePath: (path: string) => path.replace(/\/+$/, ''),
}));
import { TFile, __setRequestUrlMock } from './mocks/obsidian';
import { WebShelvesView } from '../src/webShelves/WebShelvesView';
import { WebShelfService } from '../src/webShelves/WebShelfService';
import { installStatisticsDom } from './helpers/statisticsDom';

const IBCC = '## Cardiology\n- [ ] [Storm](https://s.org/storm)\n- [x] [Torsade](https://s.org/torsade) ✅ 2026-12-01\n## Neurology\n- [ ] [Storm again](https://s.org/storm#neuro)\n- [ ] [Stroke](https://s.org/stroke)\n';

function fixture(files: Record<string, string>, folders = ['Web']) {
    const store = new Map(Object.entries(files));
    const handlers: Record<string, (...args: unknown[]) => void> = {};
    const on = (name: string, handler: (...args: unknown[]) => void) => { handlers[name] = handler; return {}; };
    const frontmatter: Record<string, unknown> = { url: 'https://s.org' };
    const notes: Record<string, Record<string, unknown>> = {};
    const file = (path: string) => new TFile(path, path.split('/').pop()!.replace(/\.md$/, ''));
    const vault = {
        getMarkdownFiles: () => [...store.keys()].map(file),
        getAbstractFileByPath: (path: string) => store.has(path) ? file(path) : null,
        cachedRead: async (f: TFile) => store.get(f.path)!,
        process: vi.fn(async (f: TFile, edit: (text: string) => string) => { store.set(f.path, edit(store.get(f.path)!)); }),
        on,
    };
    const app = { vault, metadataCache: { getFileCache: (f: TFile) => ({ frontmatter: notes[f.path] ?? (folders.some(folder => f.path.startsWith(`${folder}/`)) ? frontmatter : undefined) }), fileToLinktext: (f: TFile) => f.basename, on }, workspace: { requestSaveLayout: vi.fn(), openLinkText: vi.fn() } };
    const service = new WebShelfService(app as never, () => folders);
    const view = new WebShelvesView({ app } as never, service, () => null, () => undefined);
    return { view, store, vault, app, file, handlers, frontmatter, notes, root: view.contentEl };
}
const text = (root: ParentNode, selector: string) => [...root.querySelectorAll(selector)].map(node => node.textContent);
const click = (root: ParentNode, selector: string, index = 0) => root.querySelectorAll<HTMLElement>(selector)[index].click();
const settle = () => new Promise(resolve => setTimeout(resolve, 0));

beforeEach(() => { installStatisticsDom(); notices.length = menus.length = pickers.length = 0; });
afterEach(() => document.body.replaceChildren());

describe('web shelves screen', () => {
    it('shows a card for each note in the folder, with its progress', async () => {
        const { view, root } = fixture({ 'Web/IBCC.md': IBCC, 'Web/Sub/Empty.md': 'nothing', 'Webother/No.md': IBCC, 'Notes/No.md': IBCC });
        await view.onOpen();
        expect(text(root, '.lorebase-shelf-card-title')).toEqual(['IBCC', 'Empty']);
        expect(text(root, '.lorebase-shelf-card-count')).toEqual(['1 of 3 done', 'No entries yet']);
    });
    it('groups the cards by the folder they are in', async () => {
        const { view, root } = fixture({ 'Web/Loose.md': '', 'Web/Podcasts/Z.md': '', 'Web/Podcasts/Old/A.md': '', 'Web/Websites/IBCC.md': '' });
        await view.onOpen();
        expect(text(root, '.lorebase-shelf-heading, .lorebase-shelf-card-title')).toEqual(['Loose', 'Podcasts', 'A', 'Z', 'Websites', 'IBCC']);
    });
    it('shows the shelves of several folders together, under one heading for each kind', async () => {
        const { view, root, store, notes } = fixture({
            'Med/_ws/Shelves/Podcasts/IBCC.md': IBCC, 'Med/_ws/Shelves/Loose.md': '', 'Media/Podcasts/Hardcore.md': '- [Ep](https://h.org/1)', 'Media/Podcasts/Old/Serial.md': '',
            'Media/YouTube/Channel.md': '', 'Media/Podcasts notes/No.md': IBCC, 'Media/No.md': IBCC,
        }, ['Med/_ws/Shelves', 'Media/Podcasts/', 'Media/YouTube', 'Media/YouTube/Channel.md', 'Missing']);
        notes['Media/No.md'] = { url: 'https://h.org/1' };
        await view.onOpen();
        expect(text(root, '.lorebase-shelf-heading, .lorebase-shelf-card-title')).toEqual(['Old', 'Serial', 'Podcasts', 'Hardcore', 'IBCC', 'Shelves', 'Loose', 'YouTube', 'Channel']);
        click(root, '.lorebase-shelf-card', 1); click(root, '.lorebase-shelf-section-header');
        expect(noteButtons(root)).toEqual(['Open Media/No.md']);
        click(root, '.lorebase-shelf-check'); await settle();
        expect(store.get('Media/Podcasts/Hardcore.md')).toMatch(/^- \[x\] \[Ep\]/);
    });
    it('shows a shelf once when one folder is inside another, grouped by the inner one', async () => {
        const { view, root } = fixture({ 'Media/Podcasts/A.md': '', 'Media/Podcasts/History/C.md': '', 'Media/Sites/B.md': '' }, ['Media', 'Media/Podcasts']);
        await view.onOpen();
        expect(text(root, '.lorebase-shelf-heading, .lorebase-shelf-card-title')).toEqual(['History', 'C', 'Podcasts', 'A', 'Sites', 'B']);
    });
    it('opens a shelf and lists its sections, with a page listed twice counted once', async () => {
        const { view, root } = fixture({ 'Web/IBCC.md': IBCC });
        await view.onOpen(); click(root, '.lorebase-shelf-card');
        expect(text(root, '.lorebase-shelf-section-title')).toEqual(['Cardiology', 'Neurology']);
        expect(text(root, '.lorebase-shelf-section-count')).toEqual(['1/2', '0/2']);
        expect(root.querySelector('.lorebase-shelf-progress-label')?.textContent).toBe('1 of 3 done');
    });
    it('marks an entry done in the note and on every row, then to do again', async () => {
        const { view, root, store } = fixture({ 'Web/IBCC.md': IBCC });
        await view.onOpen(); click(root, '.lorebase-shelf-card');
        click(root, '.lorebase-shelf-section-header', 0); click(root, '.lorebase-shelf-section-header', 1);
        const checked = () => [...root.querySelectorAll('.lorebase-shelf-check')].map(node => node.getAttribute('aria-checked'));
        expect(checked()).toEqual(['false', 'true', 'false', 'false']);
        click(root, '.lorebase-shelf-check', 0); await settle();
        expect(checked()).toEqual(['true', 'true', 'true', 'false']);
        expect(store.get('Web/IBCC.md')).toMatch(/- \[x\] \[Storm\]\(https:\/\/s\.org\/storm\) ✅ \d{4}-\d{2}-\d{2}\n/);
        click(root, '.lorebase-shelf-check', 2); await settle();
        expect(store.get('Web/IBCC.md')).toBe(IBCC);
    });
    it('skips an entry from its row on every listing, leaves it out of the total, and brings it back', async () => {
        const { view, root, store } = fixture({ 'Web/IBCC.md': IBCC });
        await view.onOpen(); click(root, '.lorebase-shelf-card');
        click(root, '.lorebase-shelf-section-header', 0); click(root, '.lorebase-shelf-section-header', 1);
        const labels = () => [...root.querySelectorAll('.lorebase-shelf-check')].map(node => `${node.getAttribute('aria-label')} ${node.getAttribute('aria-checked')}`);
        expect([...root.querySelectorAll('.lorebase-shelf-skip')].map(node => node.getAttribute('aria-label'))).toEqual(['Skip Storm', 'Skip Storm again', 'Skip Stroke']);
        click(root, '.lorebase-shelf-skip', 0); await settle();
        expect(store.get('Web/IBCC.md')).toBe(IBCC.replace('[ ] [Storm]', '[-] [Storm]').replace('[ ] [Storm again]', '[-] [Storm again]'));
        expect(labels()).toEqual(['Skipped: Storm true', 'Done: Torsade true', 'Skipped: Storm again true', 'Done: Stroke false']);
        expect(root.querySelectorAll('.lorebase-shelf-entry.is-skipped')).toHaveLength(2);
        expect(root.querySelector('.lorebase-shelf-progress-label')?.textContent).toBe('1 of 2 done · 1 skipped');
        expect(text(root, '.lorebase-shelf-section-count')).toEqual(['1/1', '0/1']);
        click(root, '.lorebase-shelf-check', 0); await settle();
        expect(store.get('Web/IBCC.md')).toBe(IBCC);
    });
    it('keeps skipped entries out of To do and Done, and lists them under Skipped', async () => {
        const { view, root } = fixture({ 'Web/T.md': '- [ ] [A](https://s.org/1)\n- [x] [B](https://s.org/2)\n- [-] [C](https://s.org/3)\n' });
        await view.onOpen(); click(root, '.lorebase-shelf-card'); click(root, '.lorebase-shelf-section-header');
        expect(text(root, '.lorebase-shelf-filter')).toEqual(['All', 'To do', 'Done', 'Skipped']);
        const shown = [0, 1, 2, 3].map(index => { click(root, '.lorebase-shelf-filter', index); return text(root, '.lorebase-shelf-entry-title').join(''); });
        expect(shown).toEqual(['ABC', 'A', 'B', 'C']);
    });
    it('says so when every entry is skipped', async () => {
        const { view, root } = fixture({ 'Web/T.md': '- [-] [C](https://s.org/3)\n' });
        await view.onOpen();
        expect(text(root, '.lorebase-shelf-card-count')).toEqual(['All skipped']);
        click(root, '.lorebase-shelf-card');
        expect(text(root, '.lorebase-shelf-section-count')).toEqual(['skipped']);
    });
    it('links each title to its page', async () => {
        const { view, root } = fixture({ 'Web/IBCC.md': IBCC });
        await view.onOpen(); click(root, '.lorebase-shelf-card'); click(root, '.lorebase-shelf-section-header');
        expect(root.querySelector('.lorebase-shelf-entry-title')?.getAttribute('href')).toBe('https://s.org/storm');
    });
    it('searches titles and filters by state', async () => {
        const { view, root } = fixture({ 'Web/IBCC.md': IBCC });
        await view.onOpen(); click(root, '.lorebase-shelf-card');
        const search = root.querySelector<HTMLInputElement>('.lorebase-shelf-search')!;
        search.value = 'stor'; search.dispatchEvent(new Event('input'));
        expect(text(root, '.lorebase-shelf-entry-title')).toEqual(['Storm', 'Storm again']);
        click(root, '.lorebase-shelf-filter', 2);
        expect(text(root, '.lorebase-shelf-entry-title')).toEqual([]);
        expect(root.querySelector('.lorebase-shelf-empty')).not.toBeNull();
        search.value = ''; search.dispatchEvent(new Event('input'));
        click(root, '.lorebase-shelf-section-header');
        expect(text(root, '.lorebase-shelf-entry-title')).toEqual(['Torsade']);
    });
    it('says so and keeps the row when the note cannot be saved', async () => {
        const { view, root, vault } = fixture({ 'Web/IBCC.md': IBCC });
        await view.onOpen(); click(root, '.lorebase-shelf-card'); click(root, '.lorebase-shelf-section-header');
        vault.process.mockRejectedValueOnce(new Error('locked'));
        vi.spyOn(console, 'error').mockImplementationOnce(() => undefined);
        click(root, '.lorebase-shelf-check', 0); await settle();
        expect(notices).toHaveLength(1);
        expect(root.querySelector('.lorebase-shelf-check')?.getAttribute('aria-checked')).toBe('false');
    });
    it('goes back to the cards when the open note is removed', async () => {
        const { view, root, store, handlers, file } = fixture({ 'Web/IBCC.md': IBCC, 'Web/Other.md': '' });
        await view.onOpen(); click(root, '.lorebase-shelf-card');
        store.delete('Web/IBCC.md'); handlers.delete(file('Web/IBCC.md')); await settle();
        expect(text(root, '.lorebase-shelf-card-title')).toEqual(['Other']);
    });
    it('shows a change made in the note, and a new address, without losing the search', async () => {
        const { view, root, store, handlers, file, frontmatter } = fixture({ 'Web/IBCC.md': IBCC });
        await view.onOpen(); click(root, '.lorebase-shelf-card');
        const search = root.querySelector<HTMLInputElement>('.lorebase-shelf-search')!;
        search.value = 'stroke'; search.dispatchEvent(new Event('input'));
        store.set('Web/IBCC.md', IBCC.replace('[ ] [Stroke]', '[x] [Stroke]')); frontmatter.url = 'https://new.org';
        handlers.changed(file('Web/IBCC.md')); await settle();
        expect(root.querySelector('.lorebase-shelf-check')?.getAttribute('aria-checked')).toBe('true');
        expect(root.querySelector('.lorebase-shelf-header a')?.getAttribute('href')).toBe('https://new.org');
        expect(root.querySelector('.lorebase-shelf-search')).toBe(search);
    });
    it('follows an open note when it is renamed', async () => {
        const { view, root, store, handlers, file, app } = fixture({ 'Web/IBCC.md': IBCC });
        await view.onOpen(); click(root, '.lorebase-shelf-card');
        store.delete('Web/IBCC.md'); store.set('Web/New.md', IBCC);
        handlers.rename(file('Web/New.md'), 'Web/IBCC.md'); await settle();
        expect(root.querySelector('h2')?.textContent).toBe('New');
        root.querySelector<HTMLElement>('[aria-label="Open the note"]')!.click();
        expect(app.workspace.openLinkText).toHaveBeenCalledWith('Web/New.md', '', 'tab');
        expect(view.getState()).toMatchObject({ shelf: 'Web/New.md' });
    });
    it('restores the open shelf, whether the state comes before or after the notes', async () => {
        const early = fixture({ 'Web/IBCC.md': IBCC });
        await early.view.setState({ shelf: 'Web/IBCC.md' }, {} as never); await early.view.onOpen();
        const late = fixture({ 'Web/IBCC.md': IBCC });
        await late.view.onOpen(); await late.view.setState({ shelf: 'Web/IBCC.md' }, {} as never);
        for (const { root } of [early, late]) expect(root.querySelectorAll('.lorebase-shelf-section')).toHaveLength(2);
    });
    it('links a note from the row menu, opens it, and removes it', async () => {
        const { view, root, store, app, file } = fixture({ 'Web/IBCC.md': IBCC });
        await view.onOpen(); click(root, '.lorebase-shelf-card'); click(root, '.lorebase-shelf-section-header');
        click(root, '.lorebase-shelf-more');
        expect(menus[0].map(item => item.title)).toEqual(['Link a note…']);
        menus[0][0].click(); pickers[0].onChooseItem(file('Notes/VT.md')); await settle();
        expect(store.get('Web/IBCC.md')).toBe(IBCC.replace('/storm)', '/storm) [[VT]]'));
        click(root, '.lorebase-shelf-note');
        expect(app.workspace.openLinkText).toHaveBeenCalledWith('VT', 'Web/IBCC.md', 'tab');
        click(root, '.lorebase-shelf-more');
        menus[1].find(item => item.title === 'Remove linked note')!.click(); await settle();
        expect(store.get('Web/IBCC.md')).toBe(IBCC);
    });
    const noteButtons = (root: ParentNode) => [...root.querySelectorAll('.lorebase-shelf-note')].map(el => el.getAttribute('aria-label'));
    it('shows a note from anywhere in the vault that names the page, without writing to the shelf', async () => {
        const { view, root, store, notes, app, vault } = fixture({ 'Web/IBCC.md': IBCC, 'Lit/Storm.md': '', 'Clips/T.md': '', 'Other.md': '' });
        Object.assign(notes, { 'Lit/Storm.md': { URL: 'http://www.s.org/storm/' }, 'Clips/T.md': { url: 'https://s.org', source: ['x', 'https://s.org/torsade#top'] }, 'Other.md': { url: 'https://s.org/else', source: 'x', related: 'https://s.org/storm' } });
        await view.onOpen(); click(root, '.lorebase-shelf-card'); click(root, '.lorebase-shelf-section-header');
        expect(noteButtons(root)).toEqual(['Open Lit/Storm.md', 'Open Clips/T.md']);
        click(root, '.lorebase-shelf-note');
        expect(app.workspace.openLinkText).toHaveBeenCalledWith('Lit/Storm.md', 'Web/IBCC.md', 'tab');
        click(root, '.lorebase-shelf-more');
        expect(menus[0].map(item => item.title)).toEqual(['Link a note…']);
        expect(store.get('Web/IBCC.md')).toBe(IBCC);
        expect(vault.process).not.toHaveBeenCalled();
    });
    it('prefers the note linked by hand', async () => {
        const { view, root, notes } = fixture({ 'Web/IBCC.md': IBCC.replace('/storm)', '/storm) [[Mine]]'), 'Lit.md': '' });
        notes['Lit.md'] = { url: 'https://s.org/storm' };
        await view.onOpen(); click(root, '.lorebase-shelf-card'); click(root, '.lorebase-shelf-section-header');
        expect(noteButtons(root)).toEqual(['Open Mine']);
    });
    it('shows a note as soon as it joins the vault, and reads nothing again for unrelated ones', async () => {
        const { view, root, store, notes, handlers, file, vault } = fixture({ 'Web/IBCC.md': IBCC });
        await view.onOpen(); click(root, '.lorebase-shelf-card'); click(root, '.lorebase-shelf-section-header');
        const reads = vi.spyOn(vault, 'cachedRead');
        store.set('In.md', ''); notes['In.md'] = { source: 'https://elsewhere.org' }; handlers.changed(file('In.md')); await settle();
        expect(reads).not.toHaveBeenCalled();
        notes['In.md'] = { source: 'https://s.org/storm' }; handlers.changed(file('In.md')); await settle();
        expect(noteButtons(root)).toEqual(['Open In.md']);
    });
    it('follows a found note when it is moved, and drops it when it is deleted or names another page', async () => {
        const { view, root, store, notes, handlers, file } = fixture({ 'Web/IBCC.md': IBCC, 'In/Storm.md': '' });
        const page = { source: 'https://s.org/storm' };
        notes['In/Storm.md'] = page;
        await view.onOpen(); click(root, '.lorebase-shelf-card'); click(root, '.lorebase-shelf-section-header');
        const move = (path: string) => { store.delete('In/Storm.md'); delete notes['In/Storm.md']; store.set(path, ''); notes[path] = page; };
        move('Lit/Storm.md'); handlers.rename(file('Lit/Storm.md'), 'In/Storm.md'); await settle();
        expect(noteButtons(root)).toEqual(['Open Lit/Storm.md']);
        notes['Lit/Storm.md'] = {}; handlers.changed(file('Lit/Storm.md')); await settle();
        expect(noteButtons(root)).toEqual([]);
        notes['Lit/Storm.md'] = page; handlers.changed(file('Lit/Storm.md')); await settle();
        store.delete('Lit/Storm.md'); handlers.delete(file('Lit/Storm.md')); await settle();
        expect(noteButtons(root)).toEqual([]);
    });
    it('does not take a shelf for a note about its own page', async () => {
        const { view, root, notes } = fixture({ 'Web/IBCC.md': IBCC });
        notes['Web/IBCC.md'] = { url: 'https://s.org/storm' };
        await view.onOpen(); click(root, '.lorebase-shelf-card'); click(root, '.lorebase-shelf-section-header');
        expect(noteButtons(root)).toEqual([]);
    });
    const feedOf = (...pages: string[]) => `<rss><channel>${pages.map(page => `<item><title>${page}</title><pubDate>1 Jun 2026</pubDate><enclosure url="https://s.org/${page}"/></item>`).join('')}</channel></rss>`;
    const checkButton = (root: ParentNode) => root.querySelector<HTMLButtonElement>('[aria-label="Check for new entries"]');
    it('adds what is new in the feed, and says when some may be missing', async () => {
        const { view, root, store, frontmatter } = fixture({ 'Web/IBCC.md': IBCC });
        frontmatter.feed = 'https://s.org/feed';
        await view.onOpen(); click(root, '.lorebase-shelf-card');
        __setRequestUrlMock(() => ({ text: feedOf('new', 'storm') }));
        checkButton(root)!.click(); await settle();
        expect(store.get('Web/IBCC.md')).toBe(`## 2026\n\n- [ ] [new](https://s.org/new)\n\n${IBCC}`);
        expect(text(root, '.lorebase-shelf-section-title')[0]).toBe('2026');
        checkButton(root)!.click(); await settle();
        __setRequestUrlMock(() => ({ text: feedOf('z', 'y') }));
        checkButton(root)!.click(); await settle();
        expect(notices).toEqual(['IBCC: 1 new.', 'IBCC: nothing new.', expect.stringMatching(/^IBCC: 2 new\. .*missing/)]);
    });
    it('still says that some may be missing when all the others are skipped, and leaves skipped ones alone', async () => {
        const { view, root, store, frontmatter } = fixture({ 'Web/T.md': '## 2026\n- [-] [C](https://s.org/3)\n' });
        frontmatter.feed = 'https://s.org/feed';
        await view.onOpen(); click(root, '.lorebase-shelf-card');
        __setRequestUrlMock(() => ({ text: feedOf('3') }));
        checkButton(root)!.click(); await settle();
        __setRequestUrlMock(() => ({ text: feedOf('5') }));
        checkButton(root)!.click(); await settle();
        expect(notices).toEqual(['T: nothing new.', expect.stringMatching(/missing/)]);
        expect(store.get('Web/T.md')).toBe('## 2026\n- [ ] [5](https://s.org/5)\n- [-] [C](https://s.org/3)\n');
    });
    it('says nothing about missing entries when it fills an empty shelf', async () => {
        const { view, root, frontmatter } = fixture({ 'Web/New.md': '' });
        frontmatter.feed = 'https://s.org/feed';
        await view.onOpen(); click(root, '.lorebase-shelf-card');
        __setRequestUrlMock(() => ({ text: feedOf('a', 'b') }));
        checkButton(root)!.click(); await settle();
        expect(notices).toEqual(['New: 2 new.']);
    });
    it('leaves the note alone when the feed cannot be read, and shows no button without a feed', async () => {
        const { view, root, store, frontmatter, vault } = fixture({ 'Web/IBCC.md': IBCC });
        await view.onOpen(); click(root, '.lorebase-shelf-card');
        expect(checkButton(root)).toBeNull();
        frontmatter.feed = 'https://s.org/feed'; await view.refresh();
        __setRequestUrlMock(() => ({ text: '<html/>' }));
        vi.spyOn(console, 'error').mockImplementationOnce(() => undefined);
        checkButton(root)!.click(); await settle();
        expect(store.get('Web/IBCC.md')).toBe(IBCC);
        expect(vault.process).not.toHaveBeenCalled();
        expect(notices[0]).toMatch(/^Could not check IBCC/);
        expect(checkButton(root)!.disabled).toBe(false);
    });
    it('keeps the keyboard on the row that was ticked', async () => {
        const { view, root } = fixture({ 'Web/IBCC.md': IBCC });
        await view.onOpen(); click(root, '.lorebase-shelf-card'); click(root, '.lorebase-shelf-section-header');
        const check = root.querySelectorAll<HTMLElement>('.lorebase-shelf-check')[1];
        check.focus(); check.click(); await settle();
        expect(document.activeElement).toBe(root.querySelectorAll('.lorebase-shelf-check')[1]);
    });
    it('moves the keyboard to the next row when the ticked one is filtered out, and tells equal titles apart', async () => {
        const twins = '- [A](https://s.org/1)\n- [A](https://s.org/2)\n- [B](https://s.org/3)\n';
        const { view, root } = fixture({ 'Web/T.md': twins });
        await view.onOpen(); click(root, '.lorebase-shelf-card'); click(root, '.lorebase-shelf-section-header');
        const checks = () => [...root.querySelectorAll<HTMLElement>('.lorebase-shelf-check')];
        checks()[1].focus(); checks()[1].click(); await settle();
        expect(document.activeElement).toBe(checks()[1]);
        click(root, '.lorebase-shelf-filter', 1);
        checks()[0].focus(); checks()[0].click(); await settle();
        expect(checks()).toHaveLength(1);
        expect(document.activeElement).toBe(checks()[0]);
    });
    it('keeps the keyboard on the other controls when the notes are read again', async () => {
        const { view, root } = fixture({ 'Web/IBCC.md': IBCC });
        await view.onOpen(); click(root, '.lorebase-shelf-card'); click(root, '.lorebase-shelf-section-header');
        for (const selector of ['[aria-label="All shelves"]', '.lorebase-shelf-entry-title', '.lorebase-shelf-more']) {
            root.querySelector<HTMLElement>(selector)!.focus(); await view.refresh();
            expect(document.activeElement).toBe(root.querySelector(selector));
        }
    });
    it.each([[[]], [['']], [['Web']]])('explains what to do with folders %j and no notes', async folders => {
        const { view, root } = fixture({ 'Notes/A.md': IBCC }, folders);
        await view.onOpen();
        expect(root.querySelector('.lorebase-shelf-card')).toBeNull();
        expect(root.querySelector('.lorebase-shelf-empty')?.textContent).toMatch(/folder/);
    });
});
