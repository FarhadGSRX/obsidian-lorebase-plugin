// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { parseFeed } from '../src/webShelves/feed';

const rss = (...items: string[]) => `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"><channel><title>Show</title><link>https://show.org</link>${items.map(item => `<item>${item}</item>`).join('')}</channel></rss>`;

describe('parseFeed', () => {
    it('reads a podcast feed', () => {
        expect(parseFeed(rss('<itunes:title>Short</itunes:title><title>Sepsis &amp;\n shock</title><link>https://show.org/1</link><pubDate>Tue, 03 Mar 2026 10:00:00 GMT</pubDate>')))
            .toEqual([{ title: 'Sepsis & shock', url: 'https://show.org/1', year: '2026' }]);
    });
    it('reads a YouTube channel feed', () => {
        const atom = `<?xml version="1.0"?><feed xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom"><title>Channel</title><entry><title>ECG basics</title><link rel="alternate" href="https://www.youtube.com/watch?v=abc"/><published>2025-06-01T00:00:00+00:00</published><updated>2026-01-01T00:00:00+00:00</updated><media:group><media:title>Other</media:title></media:group></entry></feed>`;
        expect(parseFeed(atom)).toEqual([{ title: 'ECG basics', url: 'https://www.youtube.com/watch?v=abc', year: '2025' }]);
    });
    it('uses the audio address when an episode has no page of its own', () => {
        const audio = (n: number) => `<enclosure url="https://cdn.org/${n}.mp3" type="audio/mpeg"/>`;
        const items = parseFeed(rss(`<title>A</title><link>https://show.org</link>${audio(1)}`, `<title>B</title><link>https://show.org/</link>${audio(2)}`, `<title>C</title>${audio(3)}`, '<title>D</title>', '<title>E</title><link>javascript:alert(1)</link>'));
        expect(items.map(item => item.url)).toEqual(['https://cdn.org/1.mp3', 'https://cdn.org/2.mp3', 'https://cdn.org/3.mp3']);
    });
    it('keeps an episode at the same address when later ones share its page', () => {
        const episode = (n: number) => `<title>${n}</title><link>https://show.org</link><enclosure url="https://cdn.org/${n}.mp3"/>`;
        expect(parseFeed(rss(episode(1)))[0].url).toBe('https://cdn.org/1.mp3');
        expect(parseFeed(rss(episode(2), episode(1)))[1].url).toBe('https://cdn.org/1.mp3');
    });
    it('uses the audio address when pages differ only by fragment, or the page is not an address', () => {
        const episode = (link: string, n: number) => `<title>${n}</title><link>${link}</link><enclosure url="https://cdn.org/${n}.mp3"/>`;
        expect(parseFeed(rss(episode('https://show.org/all#1', 1), episode('https://show.org/all#2', 2), episode('/ep/3', 3))).map(item => item.url))
            .toEqual(['https://cdn.org/1.mp3', 'https://cdn.org/2.mp3', 'https://cdn.org/3.mp3']);
    });
    it.each(['', '<html><body>Not found</body></html>', '{"error":1}', '<rss><channel><item><title>Cut off'])('refuses something that is not a feed: %s', text => {
        expect(() => parseFeed(text)).toThrow();
    });
});
