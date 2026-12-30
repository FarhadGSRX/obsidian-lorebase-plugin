// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const { menuItems } = vi.hoisted(() => ({ menuItems: [] as Array<{ title: string; click: () => void }> }));
vi.mock('obsidian', async importOriginal => ({
    ...await importOriginal<object>(),
    Plugin: class {}, PluginSettingTab: class {}, AbstractInputSuggest: class {},
    ItemView: class { contentEl = document.body.createDiv(); constructor(public leaf: unknown) {} registerEvent(): void {} },
    normalizePath: (path: string) => path,
    Menu: class {
        addItem(build: (item: object) => void): void {
            const entry = { title: '', click: () => undefined as void };
            const item = { setTitle: (title: string | Node) => { entry.title = typeof title === 'string' ? title : title.textContent!; return item; }, setIcon: () => item, onClick: (click: () => void) => { entry.click = click; return item; } };
            build(item); menuItems.push(entry);
        }
        showAtPosition(): void {}
    },
}));
import { Toolbar } from '../src/components/Toolbar';
import { VIEW_TYPE_LIBRARY } from '../src/constants';
import LorebasePlugin from '../src/main';
import { registerWebShelves } from '../src/webShelves';
import { VIEW_TYPE_WEB_SHELVES } from '../src/webShelves/WebShelvesView';
import { installStatisticsDom } from './helpers/statisticsDom';
import { createBaseFilter } from './helpers/testHelpers';

beforeEach(() => { installStatisticsDom(); menuItems.length = 0; });
afterEach(() => { document.body.replaceChildren(); vi.unstubAllGlobals(); });
const settle = () => new Promise(resolve => setTimeout(resolve, 0));

/** A workspace whose tabs hold only a view type, which is all the navigation depends on. */
function workspaceWith(...types: string[]) {
    const tab = (type: string) => {
        const leaf = { type, view: { getViewType: () => leaf.type }, setViewState: async (state: { type: string }) => { leaf.type = state.type; } };
        return leaf;
    };
    const tabs = types.map(tab);
    const workspace = {
        getLeavesOfType: (type: string) => tabs.filter(leaf => leaf.type === type),
        getLeaf: () => { const leaf = tab('empty'); tabs.push(leaf); return leaf; },
        setActiveLeaf: vi.fn(),
    };
    return { tabs, workspace, shown: () => tabs.map(leaf => leaf.type) };
}
function pluginWith(workspace: object, mediaType = 'game') {
    const plugin = Object.create(LorebasePlugin.prototype) as any;
    Object.assign(plugin, {
        app: { workspace, vault: { getMarkdownFiles: () => [], on: () => ({}) }, metadataCache: { on: () => ({}) } }, mediaType,
        settings: { webShelves: { folderPaths: ['Web'] }, enabledMedia: { games: true, anime: true, movies: false, series: false, books: false, manga: false, music: false } },
        registerView: vi.fn(), addCommand: vi.fn(),
    });
    return plugin;
}

it('opens from the command in a new tab, and goes back to that tab the next time', async () => {
    const { workspace, tabs, shown } = workspaceWith(VIEW_TYPE_LIBRARY);
    const plugin = pluginWith(workspace); registerWebShelves(plugin);
    const command = plugin.addCommand.mock.calls[0][0];
    command.callback(); await settle(); command.callback(); await settle();
    expect(shown()).toEqual([VIEW_TYPE_LIBRARY, VIEW_TYPE_WEB_SHELVES]);
    expect(workspace.setActiveLeaf).toHaveBeenLastCalledWith(tabs[1], { focus: true });
});
it('replaces the library tab from its switcher, and turns it back into the library chosen', async () => {
    const { workspace, tabs, shown } = workspaceWith(VIEW_TYPE_LIBRARY);
    const plugin = pluginWith(workspace); registerWebShelves(plugin);
    await plugin.openWebShelves(tabs[0]);
    expect(shown()).toEqual([VIEW_TYPE_WEB_SHELVES]);
    const view = plugin.registerView.mock.calls[0][1](tabs[0]);
    view.app = plugin.app; await view.onOpen();
    expect([...view.contentEl.querySelectorAll('.lorebase-media-option')].map((button: any) => button.getAttribute('aria-label'))).toEqual(['Games', 'Anime']);
    view.contentEl.querySelectorAll('.lorebase-media-option')[1].click(); await settle();
    expect(shown()).toEqual([VIEW_TYPE_LIBRARY]);
    expect(plugin.mediaType).toBe('anime');
});
it('reaches Web Shelves from the ribbon, and the library it came from again', async () => {
    const { workspace, shown } = workspaceWith(VIEW_TYPE_WEB_SHELVES);
    const plugin = pluginWith(workspace);
    vi.stubGlobal('createSpan', (options: object) => createEl('span', options));
    const ribbon = () => { menuItems.length = 0; plugin.showLibraryMenu({ currentTarget: document.body }); };
    ribbon(); menuItems.find(item => item.title === 'Games')!.click(); await settle();
    expect(shown()).toEqual([VIEW_TYPE_WEB_SHELVES, VIEW_TYPE_LIBRARY]);
    ribbon(); menuItems.find(item => item.title === 'Web Shelves')!.click(); await settle();
    expect(workspace.setActiveLeaf.mock.lastCall![0].type).toBe(VIEW_TYPE_WEB_SHELVES);
});
it('has a button in the library switcher', () => {
    vi.stubGlobal('activeDocument', document);
    Object.assign(HTMLElement.prototype, { setText(value: string) { this.textContent = value; } });
    const root = document.body.createDiv(), onOpenWebShelves = vi.fn();
    const state: any = { sort: { field: 'name', order: 'asc' }, group: { mode: 'none', order: 'asc' }, workTypes: [], rules: [], tags: [], genres: [] };
    const toolbar = new Toolbar(root, { onOpenWebShelves } as any, state.sort, createBaseFilter(), 'grid', [], 'Random', state, [], null, [], state, 'game', ['game']);
    root.querySelector<HTMLElement>('.lorebase-media-trigger')!.click();
    root.querySelector<HTMLElement>('.lorebase-media-tray [aria-label="Web Shelves"]')!.click();
    expect(onOpenWebShelves).toHaveBeenCalledTimes(1);
    toolbar.destroy();
});
