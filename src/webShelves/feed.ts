/** Reads a podcast's RSS feed or a YouTube channel's Atom feed. */

import { entryKey } from './note';

export interface FeedItem { title: string; url: string; year: string }

/** By full tag name, because feeds repeat a title under names such as `itunes:title`. */
const child = (parent: Element, tag: string): Element | undefined => Array.from(parent.children).find(el => el.tagName === tag);
const textOf = (parent: Element, tag: string): string => child(parent, tag)?.textContent?.trim() ?? '';
const isWebAddress = (url: string): boolean => /^https?:\/\//i.test(url);

function pageOf(item: Element): string {
    const links = Array.from(item.children).filter(el => el.tagName === 'link');
    const link = links.find(el => el.getAttribute('rel') === 'alternate') ?? links[0];
    return link?.getAttribute('href') ?? link?.textContent?.trim() ?? '';
}

export function parseFeed(xml: string): FeedItem[] {
    const parsed = new DOMParser().parseFromString(xml, 'text/xml');
    const root = parsed.documentElement;
    if (!root || !['rss', 'feed'].includes(root.tagName) || parsed.querySelector('parsererror')) throw new Error('This address is not a feed.');
    const elements = Array.from(root.querySelectorAll(root.tagName === 'rss' ? 'item' : 'entry'));
    const pages = elements.map(pageOf);
    // Some podcasts give every episode the show's own page, which can't tell them apart.
    const show = elements[0]?.parentElement;
    const uses = new Map([[entryKey(show ? pageOf(show) : ''), 2]]);
    for (const key of pages.map(entryKey)) uses.set(key, (uses.get(key) ?? 0) + 1);
    return elements.flatMap((element, index) => {
        const own = isWebAddress(pages[index]) && uses.get(entryKey(pages[index])) === 1;
        const url = own ? pages[index] : child(element, 'enclosure')?.getAttribute('url') ?? '';
        if (!isWebAddress(url)) return [];
        const date = new Date(textOf(element, 'pubDate') || textOf(element, 'published') || textOf(element, 'updated'));
        const year = String((Number.isNaN(date.getTime()) ? new Date() : date).getFullYear());
        return [{ title: textOf(element, 'title').replace(/\s+/g, ' ') || url, url, year }];
    });
}
