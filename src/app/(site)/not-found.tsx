import { Container } from "@/components/ui/Container";
import { NotFoundBody } from "@/components/site/NotFoundBody";

/**
 * 404 inside the site tree — docs/03 section 1.
 *
 * Reached by `notFound()`, which is how a path that the proxy thinks exists
 * but the content source cannot produce is answered. The proxy handles the
 * ordinary case — a URL nobody ever published — by rewriting to `/_404`,
 * because only a route with no site chrome above it can carry a 404 status
 * (D-092). This one shares its body with that route rather than repeating it.
 */
export default function NotFound() {
  return (
    <Container className="flex flex-col items-start gap-8 py-24 md:py-32">
      <NotFoundBody />
    </Container>
  );
}
