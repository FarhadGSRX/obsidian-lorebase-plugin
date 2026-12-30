import { setIcon, type App, type WorkspaceLeaf } from 'obsidian';
import { VIEW_TYPE_LIBRARY } from '../constants';
import type LorebasePlugin from '../main';
import { CARD_MEDIA_KEYS } from '../services/media/cardProfiles';
import { MEDIA_SETTINGS_OPTIONS } from '../settings/sections/library';
import type { MediaType } from '../types';
import { WebShelfService } from './WebShelfService';
import { VIEW_TYPE_WEB_SHELVES, WebShelvesView } from './WebShelvesView';

export function registerWebShelves(plugin: LorebasePlugin): void {
    const service = new WebShelfService(plugin.app, () => plugin.settings.webShelves.folderPaths);
    plugin.registerView(VIEW_TYPE_WEB_SHELVES, leaf => new WebShelvesView(
        leaf, service,
        cover => plugin.getMetadataService()?.getImageUrl(cover) ?? null,
        (parent, from) => renderLibrarySwitcher(plugin, parent, from),
    ));
    plugin.addCommand({ id: 'open-web-shelves', name: 'Open Web Shelves', callback: () => { void openWebShelves(plugin.app); } });
}

/** Opens in the given tab, or else in the tab already showing shelves, or else in a new one. */
export async function openWebShelves(app: App, from?: WorkspaceLeaf): Promise<void> {
    const { workspace } = app;
    const leaf = from ?? workspace.getLeavesOfType(VIEW_TYPE_WEB_SHELVES)[0] ?? workspace.getLeaf(true);
    if (leaf.view?.getViewType() !== VIEW_TYPE_WEB_SHELVES) await leaf.setViewState({ type: VIEW_TYPE_WEB_SHELVES, active: true });
    workspace.setActiveLeaf(leaf, { focus: true });
}

export function refreshWebShelves(app: App): void {
    for (const leaf of app.workspace.getLeavesOfType(VIEW_TYPE_WEB_SHELVES)) {
        if (leaf.view instanceof WebShelvesView) void leaf.view.refresh();
    }
}

async function openLibraryFrom(plugin: LorebasePlugin, leaf: WorkspaceLeaf, type: MediaType): Promise<void> {
    if (!plugin.app.workspace.getLeavesOfType(VIEW_TYPE_LIBRARY).length) await leaf.setViewState({ type: VIEW_TYPE_LIBRARY, active: true });
    await plugin.switchMediaType(type);
}

function renderLibrarySwitcher(plugin: LorebasePlugin, parent: HTMLElement, leaf: WorkspaceLeaf): void {
    const switcher = parent.createDiv({ cls: 'lorebase-shelf-libraries' });
    for (const type of plugin.getEnabledMediaTypes()) {
        const option = MEDIA_SETTINGS_OPTIONS.find(({ key }) => key === CARD_MEDIA_KEYS[type]);
        if (!option) continue;
        const button = switcher.createEl('button', { cls: 'lorebase-media-option', attr: { type: 'button', 'aria-label': option.label() } });
        setIcon(button.createSpan({ cls: 'lorebase-media-option-icon' }), option.icon);
        button.addEventListener('click', () => { void openLibraryFrom(plugin, leaf, type); });
    }
}
