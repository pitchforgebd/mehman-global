/**
 * Structured data, server-rendered — docs/08 section A4.
 *
 * This is the one place `dangerouslySetInnerHTML` is permitted (CLAUDE.md
 * non-negotiable 4), because a `<script type="application/ld+json">` has to
 * contain raw JSON and React would otherwise escape it into nonsense.
 *
 * The escaping below is what makes that safe. `JSON.stringify` does not escape
 * `<`, so a string containing `</script>` would close the tag and everything
 * after it would be parsed as HTML. Replacing `<` with its unicode escape
 * keeps the JSON valid and the tag closed only where we close it.
 */
/**
 * Typed locally rather than imported from `@/server/seo`: public UI must not
 * import from `src/server/*` (CLAUDE.md non-negotiable 2), and a serialisable
 * object is all this component needs to know.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");

  return (
    <script
      type="application/ld+json"
      /* The one permitted use: the payload is ours, serialised, and `<` is
         escaped above so the tag cannot be closed early. */
      // eslint-disable-next-line no-restricted-syntax
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
