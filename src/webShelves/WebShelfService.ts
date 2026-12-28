import { normalizePath, TFile, type App } from 'obsidian';
import { linkEntryNote, parseShelf, setEntryDone, type ShelfSection } from './note';

export interface WebShelf {
    path: string;
    name: string;
    /** The first folder below the shelves' own folder, such as Podcasts. Empty for a note directly in it. */
    group: string;
    url: string | null;
    cover: string | null;
    sections: ShelfSection[];
}

function today(): string {
    const now = new Date();
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(part => String(part).padStart(2, '0')).join('-');
}

/** Each note in the folder is one shelf: a website, a podcast or a video channel. The notes are the only record: nothing is kept in the plugin's data. */
export class WebShelfService {
    constructor(private readonly app: App, private readonly getFolder: () => string) {}

    contains(path: string): boolean {
        const folder = this.getFolder().trim();
        return Boolean(folder) && path.startsWith(`${normalizePath(folder)}/`);
    }

    async load(): Promise<WebShelf[]> {
        const files = this.app.vault.getMarkdownFiles().filter(file => this.contains(file.path));
        const shelves = await Promise.all(files.map(file => this.read(file)));
        return shelves.sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
    }

    setDone(path: string, key: string, done: boolean): Promise<void> {
        return this.edit(path, content => setEntryDone(content, key, done, today()));
    }

    linkNote(path: string, key: string, note: TFile | null): Promise<void> {
        const link = note && `[[${this.app.metadataCache.fileToLinktext(note, path)}]]`;
        return this.edit(path, content => linkEntryNote(content, key, link));
    }

    private groupOf(path: string): string {
        const [group, ...rest] = path.slice(normalizePath(this.getFolder().trim()).length + 1).split('/');
        return rest.length ? group : '';
    }

    private async read(file: TFile): Promise<WebShelf> {
        const frontmatter = this.app.metadataCache.getFileCache(file)?.frontmatter;
        const { url, cover } = (frontmatter ?? {}) as Record<string, unknown>;
        return {
            path: file.path,
            name: file.basename,
            group: this.groupOf(file.path),
            url: typeof url === 'string' && /^https?:\/\//i.test(url) ? url : null,
            cover: typeof cover === 'string' && cover.trim() ? cover : null,
            sections: parseShelf(await this.app.vault.cachedRead(file)),
        };
    }

    private async edit(path: string, change: (content: string) => string): Promise<void> {
        const file = this.app.vault.getAbstractFileByPath(path);
        if (!(file instanceof TFile)) throw new Error(`WebShelf note not found: ${path}`);
        await this.app.vault.process(file, change);
    }
}
