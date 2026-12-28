export interface WebShelfSettings { folderPath: string }

export const DEFAULT_WEB_SHELF_SETTINGS: WebShelfSettings = { folderPath: 'LOREBASE/Web Shelves' };

export function normalizeWebShelfSettings(value: unknown): WebShelfSettings {
    const folderPath = (value as Partial<WebShelfSettings> | null | undefined)?.folderPath;
    return { folderPath: typeof folderPath === 'string' ? folderPath : DEFAULT_WEB_SHELF_SETTINGS.folderPath };
}
