// Tiny open/close signal so the header button can open the drawer
const listeners = new Set();

export const openDrawer = () => {
  console.log("openDrawer pressed, listeners:", listeners.size);
  listeners.forEach((fn) => fn(true));
};
export const closeDrawer = () => listeners.forEach((fn) => fn(false));

export const onDrawer = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
