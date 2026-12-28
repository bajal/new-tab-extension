// A single persisted value per widget, shared live between all open tabs.
export function createStore(id) {
  const key = `widget:${id}`;
  let queue = Promise.resolve();

  const get = async (fallback) => (await chrome.storage.local.get(key))[key] ?? fallback;
  const set = (value) => chrome.storage.local.set({ [key]: value });

  return {
    get,
    set,
    // Read-modify-write; queued so quick successive changes don't overwrite each other.
    update(fallback, change) {
      const result = queue.then(async () => set(change(await get(fallback))));
      queue = result.catch(() => {});
      return result;
    },
    // Runs on changes from any tab, including this one.
    onChange(callback) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && key in changes) callback(changes[key].newValue);
      });
    },
  };
}
