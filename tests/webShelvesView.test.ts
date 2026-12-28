// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const notices = vi.hoisted(() => [] as string[]);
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
    FuzzySuggestModal: class {},
    Menu: class {},
    Notice: class { constructor(text: string) { notices.push(text); } },
    normalizePath: (path: string) => path.replace(/\/+$/, ''),
}));
import { TFile } from 'obsidian';
import { WebShelvesView } from '../src/webShelves/WebShelvesView';
import { WebShelfService } from '../src/webShelves/WebShelfService';
import { installStatisticsDom } from './helpers/statisticsDom';

const IBCC = '## Cardiology\n- [ ] [Storm](https://s.org/storm)\n- [x] [Torsade](https://s.org/torsade) ✅ 2026-12-01\n## Neurology\n- [ ] [Storm again](https://s.org/storm#neuro)\n- [ ] [Stroke](https://s.org/stroke)\n';

function fixture(files: Record<string, string>, folder = 'Web') {
    const store = new Map(Object.entries(files));
    const file = (path: string) => new TFile(path, path.split('/').pop()!.replace(/\.md$/, ''));
    const vault = {
        getMarkdownFiles: () => [...store.keys()].map(file),
        getAbstractFileByPath: (path: string) => store.has(path) ? file(path) : null,
        cachedRead: async (f: TFile) => store.get(f.path)!,
        process: vi.fn(async (f: TFile, edit: (text: string) => string) => { store.set(f.path, edit(store.get(f.path)!)); }),
        on: () => ({}),
    };
    const app = { vault, metadataCache: { getFileCache: () => ({ frontmatter: { url: 'https://s.org' } }), on: () => ({}) }, workspace: { requestSaveLayout: vi.fn(), openLinkText: vi.fn() } };
    const service = new WebShelfService(app as never, () => folder);
    const view = new WebShelvesView({ app } as never, service, () => null, () => undefined);
    return { view, store, vault, app, root: view.contentEl };
}
const text = (root: ParentNode, selector: string) => [...root.querySelectorAll(selector)].map(node => node.textContent);
const click = (root: ParentNode, selector: string, index = 0) => root.querySelectorAll<HTMLElement>(selector)[index].click();
const settle = () => new Promise(resolve => setTimeout(resolve, 0));

beforeEach(() => { installStatisticsDom(); notices.length = 0; });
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
        const { view, root, store } = fixture({ 'Web/IBCC.md': IBCC, 'Web/Other.md': '' });
        await view.onOpen(); click(root, '.lorebase-shelf-card');
        store.delete('Web/IBCC.md'); await view.refresh();
        expect(text(root, '.lorebase-shelf-card-title')).toEqual(['Other']);
    });
    it.each([['', {}], ['Web', {}]])('explains what to do with folder "%s" and no notes', async (folder, files) => {
        const { view, root } = fixture({ 'Notes/A.md': IBCC, ...files }, folder);
        await view.onOpen();
        expect(root.querySelector('.lorebase-shelf-card')).toBeNull();
        expect(root.querySelector('.lorebase-shelf-empty')?.textContent).toMatch(/folder/);
    });
});
