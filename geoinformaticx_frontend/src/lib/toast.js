const listeners = new Set();

export const showToast = (message, type = "success") => {
  listeners.forEach((fn) => fn({ message, type }));
};

export const subscribeToast = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
