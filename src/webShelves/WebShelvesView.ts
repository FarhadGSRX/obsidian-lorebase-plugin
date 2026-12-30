import { FuzzySuggestModal, ItemView, Menu, Notice, setIcon, TFile, type App, type ViewStateResult, type WorkspaceLeaf } from 'obsidian';
import { countEntries, entriesIn, type Entry, type EntryCount, type EntryState, type ShelfSection } from './note';
import type { WebShelf, WebShelfService } from './WebShelfService';
import { WEB_SHELVES_ICON } from '../mediaPresentation';

export const VIEW_TYPE_WEB_SHELVES = 'lorebase-web-shelves';

type Filter = 'all' | EntryState;
const FILTERS: Record<Filter, string> = { all: 'All', todo: 'To do', done: 'Done', skipped: 'Skipped' };
const STATE_ICONS: Record<EntryState, string> = { todo: 'circle', done: 'circle-check', skipped: 'circle-minus' };

function progressText({ total, done, skipped }: EntryCount): string {
    if (!total) return skipped ? 'All skipped' : 'No entries yet';
    return `${done} of ${total} done${skipped ? ` · ${skipped} skipped` : ''}`;
}

function renderProgressBar(parent: HTMLElement, count: EntryCount): void {
    parent.createEl('progress', { cls: 'lorebase-shelf-bar', attr: { max: String(count.total || 1), value: String(count.done), 'aria-label': progressText(count) } });
}

function iconButton(parent: HTMLElement, icon: string, label: string, cls: string, onClick: (event: MouseEvent) => void): HTMLButtonElement {
    const button = parent.createEl('button', { cls, attr: { type: 'button', 'aria-label': label } });
    setIcon(button, icon);
    button.addEventListener('click', onClick);
    return button;
}

class NotePicker extends FuzzySuggestModal<TFile> {
    constructor(app: App, private readonly onPick: (file: TFile) => void) { super(app); this.setPlaceholder('Link one of your notes to this entry'); }
    getItems(): TFile[] { return this.app.vault.getMarkdownFiles(); }
    getItemText(file: TFile): string { return file.path; }
    onChooseItem(file: TFile): void { this.onPick(file); }
}

export class WebShelvesView extends ItemView {
    private shelves: WebShelf[] = [];
    private shelfPath: string | null = null;
    private query = '';
    private filter: Filter = 'all';
    private readonly openSections = new Set<string>();
    private loads = 0;
    private headerEl: HTMLElement | null = null;
    private progressEl: HTMLElement | null = null;
    private listEl: HTMLElement | null = null;

    constructor(
        leaf: WorkspaceLeaf,
        private readonly service: WebShelfService,
        private readonly resolveCover: (cover: string) => string | null,
        private readonly renderLibrarySwitcher: (parent: HTMLElement, leaf: WorkspaceLeaf) => void,
    ) { super(leaf); }

    getViewType(): string { return VIEW_TYPE_WEB_SHELVES; }
    getDisplayText(): string { return 'Web Shelves'; }
    getIcon(): string { return WEB_SHELVES_ICON; }
    getState(): Record<string, unknown> { return { ...super.getState(), shelf: this.shelfPath }; }
    async setState(state: unknown, result: ViewStateResult): Promise<void> {
        const shelf = (state as { shelf?: unknown } | null)?.shelf;
        this.showShelf(typeof shelf === 'string' ? shelf : null);
        await super.setState(state, result);
    }

    async onOpen(): Promise<void> {
        const hasEntry = (test: (entry: Entry) => boolean): boolean => this.shelves.some(shelf => entriesIn(shelf.sections).some(test));
        const isShown = (path: string): boolean => this.service.contains(path) || hasEntry(entry => entry.foundNote === path);
        this.registerEvent(this.app.metadataCache.on('changed', file => {
            const pages = this.service.pagesOf(file);
            if (isShown(file.path) || (pages.length && hasEntry(entry => pages.includes(entry.key)))) void this.refresh();
        }));
        this.registerEvent(this.app.vault.on('delete', file => { if (isShown(file.path)) void this.refresh(); }));
        this.registerEvent(this.app.vault.on('rename', (file, oldPath) => {
            if (this.shelfPath === oldPath) this.shelfPath = file.path;
            if (isShown(oldPath) || this.service.contains(file.path)) void this.refresh();
        }));
        await this.refresh();
    }

    /** Reads the notes again. An open shelf keeps its search, its open sections and its scroll position. */
    async refresh(): Promise<void> {
        const load = ++this.loads;
        const shelves = await this.service.load();
        if (load !== this.loads) return;
        this.shelves = shelves;
        const shelf = this.currentShelf();
        if (shelf && this.listEl) this.updateShelf(shelf);
        else this.render();
    }

    private currentShelf(): WebShelf | undefined {
        return this.shelves.find(shelf => shelf.path === this.shelfPath);
    }

    private showShelf(path: string | null): void {
        if (path === this.shelfPath) return;
        this.shelfPath = path;
        this.query = '';
        this.filter = 'all';
        this.openSections.clear();
        this.render();
        this.contentEl.scrollTop = 0;
        void this.app.workspace.requestSaveLayout();
    }

    private render(): void {
        this.headerEl = this.progressEl = this.listEl = null;
        this.contentEl.empty();
        this.contentEl.addClass('lorebase-web-shelves');
        const shelf = this.currentShelf();
        if (shelf) this.renderShelf(shelf);
        else this.renderCards();
    }

    private renderCards(): void {
        const header = this.contentEl.createDiv({ cls: 'lorebase-shelf-header' });
        this.renderLibrarySwitcher(header, this.leaf);
        header.createEl('h2', { text: 'Web Shelves' });
        if (!this.shelves.length) {
            this.contentEl.createDiv({ cls: 'lorebase-shelf-empty', text: 'No shelves yet. Choose a folder for them in Settings → Lorebase → Media, and add a note there for each website, podcast or channel.' });
            return;
        }
        let grid: HTMLElement | null = null;
        let group = '';
        for (const shelf of this.shelves) {
            if (!grid || shelf.group !== group) {
                group = shelf.group;
                if (group) this.contentEl.createEl('h3', { cls: 'lorebase-shelf-heading', text: group });
                grid = this.contentEl.createDiv({ cls: 'lorebase-shelf-grid' });
            }
            const card = grid.createEl('button', { cls: 'lorebase-shelf-card', attr: { type: 'button' } });
            const cover = card.createDiv({ cls: 'lorebase-shelf-cover' });
            const image = shelf.cover && this.resolveCover(shelf.cover);
            if (image) cover.createEl('img', { attr: { src: image, alt: '', loading: 'lazy' } });
            else setIcon(cover, WEB_SHELVES_ICON);
            const count = countEntries(shelf.sections);
            card.createDiv({ cls: 'lorebase-shelf-card-title', text: shelf.name });
            card.createDiv({ cls: 'lorebase-shelf-card-count', text: progressText(count) });
            renderProgressBar(card, count);
            card.addEventListener('click', () => this.showShelf(shelf.path));
        }
    }

    private renderShelf(shelf: WebShelf): void {
        this.headerEl = this.contentEl.createDiv({ cls: 'lorebase-shelf-header' });
        this.progressEl = this.contentEl.createDiv({ cls: 'lorebase-shelf-progress' });

        const controls = this.contentEl.createDiv({ cls: 'lorebase-shelf-controls' });
        const search = controls.createEl('input', { cls: 'lorebase-shelf-search', attr: { type: 'search', placeholder: 'Search', 'aria-label': 'Search' } });
        search.addEventListener('input', () => { this.query = search.value.trim().toLowerCase(); this.updateList(); });
        const filters = controls.createDiv({ cls: 'lorebase-shelf-filters' });
        for (const filter of Object.keys(FILTERS) as Filter[]) {
            const button = filters.createEl('button', { cls: 'lorebase-shelf-filter', text: FILTERS[filter], attr: { type: 'button', 'aria-pressed': String(filter === this.filter) } });
            button.addEventListener('click', () => {
                this.filter = filter;
                for (const other of Array.from(filters.children)) other.setAttribute('aria-pressed', String(other === button));
                this.updateList();
            });
        }
        this.listEl = this.contentEl.createDiv({ cls: 'lorebase-shelf-list' });
        this.updateShelf(shelf);
    }

    private updateHeader(header: HTMLElement, shelf: WebShelf): void {
        const showing = [shelf.path, shelf.url, shelf.feed].join('\n');
        if (header.dataset.showing === showing) return;
        header.dataset.showing = showing;
        header.empty();
        iconButton(header, 'arrow-left', 'All shelves', 'clickable-icon', () => this.showShelf(null));
        header.createEl('h2', { text: shelf.name });
        if (shelf.url) {
            const link = header.createEl('a', { cls: 'clickable-icon', attr: { href: shelf.url, target: '_blank', rel: 'noopener', 'aria-label': 'Open its page' } });
            setIcon(link, 'external-link');
        }
        if (shelf.feed) {
            const check = iconButton(header, 'refresh-cw', 'Check for new entries', 'clickable-icon', () => {
                check.disabled = true;
                void this.checkFeed(shelf).finally(() => { check.disabled = false; });
            });
        }
        iconButton(header, 'file-text', 'Open the note', 'clickable-icon', () => { void this.app.workspace.openLinkText(shelf.path, '', 'tab'); });
    }

    private updateShelf(shelf: WebShelf): void {
        if (this.headerEl) this.updateHeader(this.headerEl, shelf);
        const count = countEntries(shelf.sections);
        this.progressEl?.empty();
        this.progressEl?.createSpan({ cls: 'lorebase-shelf-progress-label', text: progressText(count) });
        if (this.progressEl) renderProgressBar(this.progressEl, count);
        this.updateList();
    }

    private updateList(): void {
        const shelf = this.currentShelf();
        if (!shelf || !this.listEl) return;
        const scrollTop = this.contentEl.scrollTop;
        const places = (): HTMLElement[] => Array.from(this.listEl!.querySelectorAll<HTMLElement>('[data-focus]'));
        const focusIndex = places().findIndex(el => el.matches(':focus'));
        const focused = places()[focusIndex]?.dataset.focus;
        this.listEl.empty();
        for (const section of shelf.sections) this.renderSection(this.listEl, shelf, section);
        if (!this.listEl.childElementCount) {
            this.listEl.createDiv({ cls: 'lorebase-shelf-empty', text: shelf.sections.length ? 'No entries match.' : 'This note has no links yet. Add them as a list: - [ ] [Title](https://…)' });
        }
        if (focused) {
            const now = places();
            const same = now[focusIndex]?.dataset.focus === focused ? now[focusIndex] : now.find(el => el.dataset.focus === focused);
            (same ?? now[focusIndex] ?? now[now.length - 1])?.focus({ preventScroll: true });
        }
        this.contentEl.scrollTop = scrollTop;
    }

    private matches(entry: Entry): boolean {
        return (this.filter === 'all' || entry.state === this.filter) && entry.title.toLowerCase().includes(this.query);
    }

    private renderSection(parent: HTMLElement, shelf: WebShelf, section: ShelfSection): void {
        const groups = section.groups
            .map(group => ({ ...group, entries: group.entries.filter(entry => this.matches(entry)) }))
            .filter(group => group.entries.length);
        if (!groups.length) return;
        const open = Boolean(this.query) || this.openSections.has(section.title);
        const { total, done, skipped } = countEntries([section]);
        const el = parent.createEl('section', { cls: 'lorebase-shelf-section' });
        const header = el.createEl('button', { cls: 'lorebase-shelf-section-header', attr: { type: 'button', 'aria-expanded': String(open) } });
        header.dataset.focus = `## ${section.title}`;
        setIcon(header.createSpan({ cls: 'lorebase-shelf-section-icon' }), open ? 'chevron-down' : 'chevron-right');
        header.createSpan({ cls: 'lorebase-shelf-section-title', text: section.title || 'General' });
        header.createSpan({ cls: 'lorebase-shelf-section-count', text: total || !skipped ? `${done}/${total}` : 'skipped' });
        header.addEventListener('click', () => {
            if (!this.openSections.delete(section.title)) this.openSections.add(section.title);
            this.updateList();
        });
        if (!open) return;
        for (const group of groups) {
            if (group.title) el.createDiv({ cls: 'lorebase-shelf-group-title', text: group.title });
            for (const entry of group.entries) this.renderEntry(el, shelf, entry, [section.title, group.title, entry.title].join('\n'));
        }
    }

    private renderEntry(parent: HTMLElement, shelf: WebShelf, entry: Entry, place: string): void {
        const row = parent.createDiv({ cls: 'lorebase-shelf-entry' });
        const todo = entry.state === 'todo';
        if (!todo) row.addClass(`is-${entry.state}`);
        const setState = (state: EntryState): void => { void this.save(this.service.setState(shelf.path, entry.key, state)); };
        const check = iconButton(row, STATE_ICONS[entry.state], `${entry.state === 'skipped' ? 'Skipped' : 'Done'}: ${entry.title}`, 'lorebase-shelf-check clickable-icon',
            () => setState(todo ? 'done' : 'todo'));
        check.setAttribute('role', 'checkbox');
        check.setAttribute('aria-checked', String(!todo));
        row.createEl('a', { cls: 'lorebase-shelf-entry-title', text: entry.title, attr: { href: entry.url, target: '_blank', rel: 'noopener' } });
        if (entry.doneOn) row.createSpan({ cls: 'lorebase-shelf-done-on', text: entry.doneOn });
        const note = entry.note ?? entry.foundNote;
        if (note) iconButton(row, 'file-text', `Open ${note}`, 'lorebase-shelf-note clickable-icon', () => { void this.app.workspace.openLinkText(note, shelf.path, 'tab'); });
        if (todo) iconButton(row, 'circle-minus', `Skip ${entry.title}`, 'lorebase-shelf-skip clickable-icon', () => setState('skipped'));
        iconButton(row, 'more-horizontal', `More for ${entry.title}`, 'lorebase-shelf-more clickable-icon', event => this.showEntryMenu(event, shelf, entry));
        for (const el of Array.from(row.querySelectorAll<HTMLElement>('button, a'))) el.dataset.focus = `${el.className}\n${place}`;
    }

    private showEntryMenu(event: MouseEvent, shelf: WebShelf, entry: Entry): void {
        const menu = new Menu();
        menu.addItem(item => item.setTitle(entry.note ? 'Change linked note…' : 'Link a note…').setIcon('link').onClick(() => {
            new NotePicker(this.app, file => { void this.save(this.service.linkNote(shelf.path, entry.key, file)); }).open();
        }));
        if (entry.note) menu.addItem(item => item.setTitle('Remove linked note').setIcon('unlink').onClick(() => { void this.save(this.service.linkNote(shelf.path, entry.key, null)); }));
        menu.showAtMouseEvent(event);
    }

    private async checkFeed(shelf: WebShelf): Promise<void> {
        try {
            const { added, gap } = await this.service.checkFeed(shelf);
            new Notice(added ? `${shelf.name}: ${added} new.${gap ? ' The feed lists only its latest entries, so some older ones may be missing.' : ''}` : `${shelf.name}: nothing new.`);
        } catch (error) {
            console.error('Could not check the feed', error);
            new Notice(`Could not check ${shelf.name} for new entries. ${error instanceof Error ? error.message : ''}`);
        }
        await this.refresh();
    }

    private async save(change: Promise<void>): Promise<void> {
        try {
            await change;
        } catch (error) {
            console.error('Could not save the shelf', error);
            new Notice('Could not save the change to the note.');
        }
        await this.refresh();
    }
}
