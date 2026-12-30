import { normalizePath, requestUrl, TFile, type App } from 'obsidian';
import { parseFeed } from './feed';
import { addEntries, entriesIn, entryKey, linkEntryNote, parseShelf, setEntryState, type EntryState, type ShelfSection } from './note';

export interface WebShelf {
    path: string;
    name: string;
    /** The heading its card goes under, such as Podcasts: see `groupOf`. */
    group: string;
    url: string | null;
    cover: string | null;
    /** Where new entries are announced: a podcast's RSS feed or a YouTube channel's feed. */
    feed: string | null;
    sections: ShelfSection[];
}

function today(): string {
    const now = new Date();
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(part => String(part).padStart(2, '0')).join('-');
}

const webAddress = (value: unknown): string | null => typeof value === 'string' && /^https?:\/\//i.test(value) ? value : null;

/** Each note in the folders is one shelf: a website, a podcast or a video channel. The notes are the only record: nothing is kept in the plugin's data. */
export class WebShelfService {
    constructor(private readonly app: App, private readonly getFolders: () => readonly string[]) {}

    contains(path: string): boolean {
        return this.folderOf(path) !== undefined;
    }

    /** The innermost of the shelves' folders that holds the note. */
    private folderOf(path: string): string | undefined {
        return this.getFolders().filter(folder => folder.trim()).map(folder => normalizePath(folder.trim()))
            .filter(folder => path.startsWith(`${folder}/`)).sort((a, b) => b.length - a.length)[0];
    }

    async load(): Promise<WebShelf[]> {
        const files = this.app.vault.getMarkdownFiles();
        const shelves = await Promise.all(files.filter(file => this.contains(file.path)).map(file => this.read(file)));
        const notes = new Map(files.flatMap(file => this.pagesOf(file).map(page => [page, file.path] as const)));
        for (const entry of shelves.flatMap(shelf => entriesIn(shelf.sections))) entry.foundNote = notes.get(entry.key) ?? null;
        return shelves.sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
    }

    setState(path: string, key: string, state: EntryState): Promise<void> {
        return this.edit(path, content => setEntryState(content, key, state, today()));
    }

    linkNote(path: string, key: string, note: TFile | null): Promise<void> {
        const link = note && `[[${this.app.metadataCache.fileToLinktext(note, path)}]]`;
        return this.edit(path, content => linkEntryNote(content, key, link));
    }

    /** `gap` means that nothing in the feed was known yet, so entries older than the feed may be missing. */
    async checkFeed(shelf: WebShelf): Promise<{ added: number; gap: boolean }> {
        const items = parseFeed((await requestUrl({ url: shelf.feed! })).text);
        let added = 0;
        let hadEntries = false;
        await this.edit(shelf.path, content => {
            hadEntries = entriesIn(parseShelf(content)).length > 0;
            const result = addEntries(content, items);
            added = result.added;
            return result.content;
        });
        return { added, gap: added > 0 && added === items.length && hadEntries };
    }

    /** The pages that a note elsewhere in the vault names in its own properties. `source` is Obsidian Web Clipper's name for one. */
    pagesOf(file: TFile): string[] {
        if (this.contains(file.path)) return [];
        return Object.entries(this.app.metadataCache.getFileCache(file)?.frontmatter ?? {})
            .filter(([name]) => /^(url|source)$/i.test(name))
            .flatMap(([, value]) => [value].flat().map(webAddress))
            .flatMap(address => address ? [entryKey(address)] : []);
    }

    /** The first folder below the shelves' own. A note directly in that one goes under its name, unless it's the only one. */
    private groupOf(path: string): string {
        const folder = this.folderOf(path) ?? '';
        const [group, ...rest] = path.slice(folder.length + 1).split('/');
        if (rest.length) return group;
        return this.getFolders().length > 1 ? folder.slice(folder.lastIndexOf('/') + 1) : '';
    }

    private async read(file: TFile): Promise<WebShelf> {
        const { url, cover, feed } = (this.app.metadataCache.getFileCache(file)?.frontmatter ?? {}) as Record<string, unknown>;
        return {
            path: file.path,
            name: file.basename,
            group: this.groupOf(file.path),
            url: webAddress(url),
            cover: typeof cover === 'string' && cover.trim() ? cover : null,
            feed: webAddress(feed),
            sections: parseShelf(await this.app.vault.cachedRead(file)),
        };
    }

    private async edit(path: string, change: (content: string) => string): Promise<void> {
        const file = this.app.vault.getAbstractFileByPath(path);
        if (!(file instanceof TFile)) throw new Error(`WebShelf note not found: ${path}`);
        await this.app.vault.process(file, change);
    }
}
