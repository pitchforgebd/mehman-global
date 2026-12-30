/**
 * How Publish reaches the section editor's unsaved typing.
 *
 * The editor saves by itself a few seconds after the last key. Publish sits in
 * the page header, another component entirely, and used to publish whatever had
 * been saved by then: the old words went live under "Published". The editor
 * leaves its "save now" here while it is on screen, and Publish calls it first.
 */
type Flush = () => Promise<boolean>;

let flush: Flush | null = null;

/** Registers the open editor. Returns the way to take it off again. */
export function registerDraft(next: Flush): () => void {
  flush = next;
  return () => {
    if (flush === next) flush = null;
  };
}

/** Saves what is not saved yet. False when that failed; true when there was nothing to do. */
export async function flushDraft(): Promise<boolean> {
  return flush ? await flush() : true;
}
