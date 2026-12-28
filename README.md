# New Tab Widgets

A new tab page for Chrome and Firefox (140+). No build step: both browsers load `src/` directly.

## Try it

- Chrome: `chrome://extensions` → Developer mode → Load unpacked → choose `src/`
- Firefox: `about:debugging#/runtime/this-firefox` → Load Temporary Add-on → choose `src/manifest.json`

## Background

`src/background.js` shows Bing's image of the day, which is why the extension asks for access to
`www.bing.com`. The feed is unofficial and could change; the page falls back to a plain color.

## Add a widget

1. Create `src/widgets/clock.js`:

   ```js
   import { el } from '../dom.js';

   export default {
     id: 'clock', // unique; also the storage key and the CSS class `widget-clock`
     title: 'Clock',
     async mount(root, store) {
       root.append(el('p', { textContent: new Date().toLocaleTimeString() }));
     },
   };
   ```

2. Add it to the array in `src/widgets/index.js`. The array order is the page order.

`store` persists one value for the widget: `get(fallback)`, `set(value)`,
`update(fallback, fn)` and `onChange(fn)`, which also fires for changes made in other tabs.

To change the weather location, edit `LOCATION` in `src/widgets/weather.js`.
