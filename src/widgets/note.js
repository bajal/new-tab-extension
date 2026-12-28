import { el } from '../dom.js';

export default {
  id: 'note',
  title: 'Note',
  async mount(root, store) {
    const textarea = el('textarea', {
      placeholder: 'Write anything…',
      ariaLabel: 'Sticky note',
      value: await store.get(''),
      // Saved on every keystroke, so closing the tab never loses text.
      oninput: () => store.set(textarea.value),
    });

    store.onChange((text = '') => {
      // Don't move the cursor while the user is typing here.
      const typing = document.hasFocus() && document.activeElement === textarea;
      if (!typing && textarea.value !== text) textarea.value = text;
    });

    root.append(textarea);
  },
};
