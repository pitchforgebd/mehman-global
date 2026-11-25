/**
 * The attribute `PopupHost` listens for. Every component that renders a
 * resolved link must spread it: the href alone sends the visitor to the full
 * page and the dialog never opens.
 *
 * Its own file because client components import it. Beside `resolveNav` it
 * brought the link schema, and so zod, into the bundle of every page: about
 * 30 KB gzip for a three-line helper.
 */
export function popupProps(link: { popup?: string | undefined }) {
  return link.popup ? { "data-popup": link.popup } : {};
}
