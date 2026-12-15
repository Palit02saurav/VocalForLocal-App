// This replaces the website's window "storage" event
const listeners = new Set();

export const emitStorage = () => listeners.forEach((fn) => fn());

export const onStorage = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
