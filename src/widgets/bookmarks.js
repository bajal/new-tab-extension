import { el } from '../dom.js';

// Accepts "example.com" as well as full addresses. Returns null unless it is a web address.
function parseUrl(text) {
  if (/\s/.test(text)) return null;
  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(text);
  const scheme = /^(localhost|127\.0\.0\.1)([:/]|$)/i.test(text) ? 'http' : 'https';
  try {
    const url = new URL(hasScheme ? text : `${scheme}://${text}`);
    return ['http:', 'https:'].includes(url.protocol) && !url.username ? url : null;
  } catch {
    return null;
  }
}

// Loaded from the site itself, so no third party learns what is bookmarked.
// Lazy loading means nothing is requested while the widget group is collapsed.
function siteIcon({ name, url }) {
  const image = el('img', {
    className: 'bookmark-icon',
    alt: '',
    loading: 'lazy',
    referrerPolicy: 'no-referrer',
    onerror: () => image.replaceWith(el('span', {
      className: 'bookmark-icon bookmark-letter',
      textContent: [...name][0].toUpperCase(),
      ariaHidden: 'true',
    })),
  });
  image.src = new URL('/favicon.ico', url).href;
  return image;
}

export default {
  id: 'bookmarks',
  title: 'Bookmarks',
  async mount(root, store) {
    const list = el('ul', { className: 'bookmark-list' });
    const empty = el('p', { className: 'muted', textContent: 'No bookmarks yet.' });
    const address = el('input', {
      type: 'text', inputMode: 'url', placeholder: 'example.com', ariaLabel: 'Address',
      required: true, autocapitalize: 'off', spellcheck: false,
      oninput: () => address.setCustomValidity(''),
    });
    const name = el('input', {
      type: 'text', placeholder: 'Name (optional)', ariaLabel: 'Name', maxLength: 60,
    });
    const form = el('form', { className: 'bookmark-form', hidden: true }, address, name,
      el('button', { type: 'submit', textContent: 'Save' }),
      el('button', { type: 'button', className: 'plain', textContent: 'Cancel', onclick: close }));
    const add = el('button', {
      type: 'button',
      className: 'bookmark-add',
      textContent: 'Add bookmark',
      onclick: () => {
        form.hidden = false;
        add.hidden = true;
        address.focus();
      },
    });

    function close() {
      form.reset();
      address.setCustomValidity('');
      form.hidden = true;
      add.hidden = false;
      add.focus();
    }

    // Each bookmark is { id, name, url }.
    const change = (fn) => store.update([], fn);

    function item(bookmark) {
      return el('li', {},
        el('a', { href: bookmark.url, title: bookmark.url },
          siteIcon(bookmark),
          el('span', { className: 'bookmark-name', textContent: bookmark.name })),
        el('button', {
          type: 'button',
          className: 'remove',
          textContent: '×',
          ariaLabel: `Delete ${bookmark.name}`,
          onclick: () => {
            if (!confirm(`Delete the bookmark "${bookmark.name}"?`)) return;
            (form.hidden ? add : address).focus();
            change((bookmarks) => bookmarks.filter((b) => b.id !== bookmark.id));
          },
        }));
    }

    function render(bookmarks = []) {
      list.replaceChildren(...bookmarks.map(item));
      empty.hidden = bookmarks.length > 0;
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const url = parseUrl(address.value.trim());
      if (!url) {
        address.setCustomValidity('Enter a web address, such as example.com');
        address.reportValidity();
        return;
      }
      const label = name.value.trim() || url.hostname.replace(/^www\./, '');
      change((bookmarks) => [...bookmarks, { id: crypto.randomUUID(), name: label, url: url.href }]);
      close();
    });
    form.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') close();
    });

    store.onChange(render);
    render(await store.get([]));
    root.append(empty, list, add, form);
  },
};
