import { el } from '../dom.js';

export default {
  id: 'todo',
  title: 'Todo',
  async mount(root, store) {
    const list = el('ul', { className: 'todo-list' });
    const empty = el('p', { className: 'muted', textContent: 'Nothing to do yet.' });
    const input = el('input', {
      type: 'text', placeholder: 'Add a task', ariaLabel: 'Add a task', maxLength: 500,
    });
    const form = el('form', { className: 'todo-form' }, input,
      el('button', { type: 'submit', textContent: 'Add' }));

    // Each task is { id, text, done }.
    const change = (fn) => store.update([], fn);

    function row(task) {
      const checkbox = el('input', {
        type: 'checkbox',
        id: `todo-${task.id}`,
        checked: task.done,
        onchange: () => {
          const done = checkbox.checked;
          change((tasks) => tasks.map((t) => (t.id === task.id ? { ...t, done } : t)));
        },
      });
      const remove = el('button', {
        type: 'button',
        className: 'remove',
        textContent: '×',
        ariaLabel: `Delete ${task.text}`,
        onclick: () => {
          if (!task.done && !confirm(`Delete "${task.text}"? It isn't done yet.`)) return;
          input.focus();
          change((tasks) => tasks.filter((t) => t.id !== task.id));
        },
      });
      return el('li', {}, checkbox,
        el('label', { htmlFor: checkbox.id, textContent: task.text }), remove);
    }

    function render(tasks = []) {
      const focusedId = list.contains(document.activeElement) ? document.activeElement.id : '';
      list.replaceChildren(...tasks.map(row));
      empty.hidden = tasks.length > 0;
      if (focusedId) document.getElementById(focusedId)?.focus();
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      change((tasks) => [...tasks, { id: crypto.randomUUID(), text, done: false }]);
    });

    store.onChange(render);
    render(await store.get([]));
    root.append(form, empty, list);
  },
};
