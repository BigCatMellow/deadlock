'use strict';
// The window of the companion, the match app or the aim trainer (sites.js); its name comes with the address.
const asked = new URLSearchParams(location.search), called = asked.get('name'); document.body.classList.add(asked.has('bar') ? 'over' : 'under'); document.title = called; document.querySelector('#bar b').textContent = called.toUpperCase();
/** What is behind a site while it loads, or when there is no internet. */
function waiting(state, name) {
  const add = (tag, text, more = {}) => Object.assign(document.createElement(tag), { textContent: text }, more), card = add('div', '', { className: 'card' }), failed = state === 'failed';
  card.append(Object.assign(new Image(), { src: 'art://a/ui/emblem.png', className: 'wheel' }), add('h1', failed ? `${name} didn't open` : `Opening ${name}...`));
  if (failed) card.append(add('p', 'Is the internet on? Your practices work without it.'), add('button', 'TRY AGAIN', { className: 'plain main', onclick: () => app.again() }));
  document.getElementById('site').replaceChildren(card); document.body.classList.toggle('waiting', state === 'loading');
}
for (const b of ['small', 'big', 'close']) document.getElementById(b).onclick = () => app.window(b);
app.on('site', state => waiting(state, called)); waiting('loading', called);
