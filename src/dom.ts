/** Small DOM helpers with types. */

/** The element with this id; throws if the page markup is missing it. */
export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is missing from index.html`);
  return el as T;
}

/** The first element matching the selector; throws if there is none. */
export function one<T extends Element = HTMLElement>(sel: string, root: ParentNode = document): T {
  const el = root.querySelector<T>(sel);
  if (!el) throw new Error(`${sel} is missing`);
  return el;
}

/** The element an event started on, as an Element (null for text nodes and the like). */
export const targetOf = (e: Event): Element | null => (e.target instanceof Element ? e.target : null);
