// Runs a script file inside a test Obsidian and prints what it returns. Can save a screenshot too.
// Usage: node obsidian-eval.mjs <script.js> [shot.png] [start of the window's title]
// The script is the body of an async function: it can use `app`, `document` and `await sleep(ms)`.
// How to start the test Obsidian: _ws/dev/Build, Merge and Install.md § Try it in the real Obsidian.
import { readFileSync, writeFileSync } from 'node:fs';

const [, , file, shot, title] = process.argv;
const pages = (await (await fetch('http://127.0.0.1:9377/json')).json()).filter(page => page.type === 'page');
const page = pages.find(({ title: name, url }) => title ? name.startsWith(title) : url.includes('index.html'));
if (!page) throw new Error(`No such window. Open: ${pages.map(({ title: name }) => name).join(', ')}`);

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(resolve => { socket.onopen = resolve; });
const waiting = new Map();
socket.onmessage = ({ data }) => { const message = JSON.parse(data); waiting.get(message.id)?.(message); };
const send = (method, params) => new Promise(resolve => {
    waiting.set(waiting.size + 1, resolve);
    socket.send(JSON.stringify({ id: waiting.size, method, params }));
});

const expression = `(async () => { const sleep = ms => new Promise(r => setTimeout(r, ms)); ${readFileSync(file, 'utf8')}\n})()`;
const { result } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
console.log(result.exceptionDetails ? result.exceptionDetails.exception.description : JSON.stringify(result.result.value, null, 1));
if (result.exceptionDetails) process.exitCode = 1;
if (shot) writeFileSync(shot, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
socket.close();
