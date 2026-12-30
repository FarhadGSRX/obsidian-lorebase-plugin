export interface WebShelfSettings { folderPaths: string[] }

export const DEFAULT_WEB_SHELF_SETTINGS: WebShelfSettings = { folderPaths: ['LOREBASE/Web Shelves'] };

/** The first version saved one folder, as `folderPath`. */
export function normalizeWebShelfSettings(value: unknown): WebShelfSettings {
    const { folderPaths, folderPath } = (value ?? {}) as { folderPaths?: unknown; folderPath?: unknown };
    const saved: unknown[] = Array.isArray(folderPaths) ? folderPaths : typeof folderPath === 'string' ? [folderPath] : DEFAULT_WEB_SHELF_SETTINGS.folderPaths;
    const paths = saved.filter((path): path is string => typeof path === 'string').map(path => path.trim());
    return { folderPaths: [...new Set(paths)].filter(Boolean) };
}
