import { widgets } from './widgets/index.js';
import { createStore } from './storage.js';
import { el } from './dom.js';
import { showBackground } from './background.js';

showBackground();

const container = document.getElementById('widgets');

for (const widget of widgets) {
  const body = el('div', { className: 'widget-body' });
  const heading = el('h2', { id: `${widget.id}-title`, textContent: widget.title });
  const section = el('section', { className: `widget widget-${widget.id}` }, heading, body);
  section.setAttribute('aria-labelledby', heading.id);
  container.append(section);
  mount(widget, body);
}

// One broken widget must not take down the others.
async function mount(widget, body) {
  try {
    await widget.mount(body, createStore(widget.id));
  } catch (error) {
    console.error(`Widget "${widget.id}" failed`, error);
    body.replaceChildren(el('p', { className: 'muted', textContent: 'This widget failed to load.' }));
  }
}
