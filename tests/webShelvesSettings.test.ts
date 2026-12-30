// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const { suggestions } = vi.hoisted(() => ({ suggestions: [] as Array<{ selectSuggestion(folder: { path: string }): void }> }));
vi.mock('obsidian', async importOriginal => ({
    ...await importOriginal<object>(),
    AbstractInputSuggest: class { constructor() { suggestions.push(this as never); } close(): void {} },
}));
import { DEFAULT_SETTINGS } from '../src/constants';
import { renderMediaSettings } from '../src/settings/sections/library';
import { normalizeWebShelfSettings } from '../src/webShelves/settings';
import { installStatisticsDom } from './helpers/statisticsDom';

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

describe('normalizeWebShelfSettings', () => {
    it.each([
        [undefined, ['LOREBASE/Web Shelves']],
        [{}, ['LOREBASE/Web Shelves']],
        [{ folderPath: 'Medicine/_ws/WebShelves' }, ['Medicine/_ws/WebShelves']],
        [{ folderPath: '' }, []],
        [{ folderPaths: ['A', ' B ', 'A', '', 3] }, ['A', 'B']],
        [{ folderPaths: [] }, []],
        [{ folderPath: 'Old', folderPaths: ['New'] }, ['New']],
    ])('reads %j', (saved, folderPaths) => {
        expect(normalizeWebShelfSettings(saved)).toEqual({ folderPaths });
    });
    it('gives each caller its own list', () => {
        normalizeWebShelfSettings(undefined).folderPaths.push('X');
        expect(normalizeWebShelfSettings(undefined).folderPaths).toEqual(['LOREBASE/Web Shelves']);
    });
});

describe('the folders of Web Shelves in the settings', () => {
    beforeEach(() => {
        installStatisticsDom(); suggestions.length = 0;
        Object.assign(HTMLElement.prototype, { setText(value: string) { this.textContent = value; } });
    });
    afterEach(() => document.body.replaceChildren());

    function open(folderPaths: string[]) {
        const settings = { ...structuredClone(DEFAULT_SETTINGS), webShelves: { folderPaths } };
        const plugin = { settings, saveSettings: vi.fn(async () => undefined), refreshViews: vi.fn() };
        const root = document.body.createDiv();
        renderMediaSettings({ app: {}, plugin, createSectionHeader: () => undefined } as never, root);
        const row = root.querySelector<HTMLElement>('.is-web-shelves')!;
        const paths = () => [...row.querySelectorAll('.lorebase-media-path-label')].map(node => node.textContent);
        const type = (index: number, value: string) => {
            row.querySelectorAll<HTMLElement>('.lorebase-media-path')[index].click();
            const form = row.querySelectorAll<HTMLFormElement>('.lorebase-media-path-editor')[index];
            form.querySelector('input')!.value = value;
            form.dispatchEvent(new Event('submit', { cancelable: true }));
        };
        return { root, row, plugin, paths, type, saved: () => settings.webShelves.folderPaths };
    }

    it('adds, changes and removes a folder', async () => {
        const { row, plugin, paths, type, saved } = open(['Med']);
        expect(paths()).toEqual(['Med', 'Add a folder']);
        type(1, ' Media/Podcasts ');
        expect(paths()).toEqual(['Med', 'Media/Podcasts', 'Add a folder']);
        type(1, 'Media/YouTube');
        expect(saved()).toEqual(['Med', 'Media/YouTube']);
        row.querySelector<HTMLElement>('[aria-label="Remove Med"]')!.click();
        expect(saved()).toEqual(['Media/YouTube']);
        expect(paths()).toEqual(['Media/YouTube', 'Add a folder']);
        await settle();
        expect(plugin.saveSettings).toHaveBeenCalledTimes(3);
        expect(plugin.refreshViews).toHaveBeenCalledTimes(3);
    });
    it('keeps a folder once, and takes a cleared one off the list', () => {
        const { type, saved } = open(['Med', 'Media']);
        type(2, 'Med');
        expect(saved()).toEqual(['Med', 'Media']);
        type(0, '');
        expect(saved()).toEqual(['Media']);
    });
    it('adds a folder picked from the suggestions', () => {
        const { row, saved } = open(['Med']);
        row.querySelectorAll<HTMLElement>('.lorebase-media-path')[1].click();
        suggestions[suggestions.length - 1].selectSuggestion({ path: 'Media/Podcasts' });
        expect(saved()).toEqual(['Med', 'Media/Podcasts']);
    });
    it('still changes the folder of another library', () => {
        const { root, plugin } = open(['Med']);
        root.querySelector<HTMLElement>('.is-movies .lorebase-media-path')!.click();
        const form = root.querySelector<HTMLFormElement>('.is-movies .lorebase-media-path-editor')!;
        form.querySelector('input')!.value = 'Films';
        form.dispatchEvent(new Event('submit', { cancelable: true }));
        expect(plugin.settings.movies.folderPath).toBe('Films');
        const ids = [...root.querySelectorAll('[id]')].map(node => node.id);
        expect(new Set(ids).size).toBe(ids.length);
    });
});
