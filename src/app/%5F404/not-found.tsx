import NextLink from "next/link";

import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/site/Logo";
import { NotFoundBody } from "@/components/site/NotFoundBody";

/**
 * What `/_404` actually renders.
 *
 * The page beside this file does nothing but call `notFound()`, because that
 * is the only thing in Next that sets a 404 status, and it has to happen on a
 * route with no asynchronous layout above it (D-092). So the page is the
 * trigger and this file is the page.
 *
 * It carries its own header mark instead of the site chrome: the site layout
 * reads the menus, which makes it async, which makes the response a stream,
 * which loses the status — the whole reason this route exists.
 */
export default function Standalone404() {
  return (
    <main id="main">
      <Container className="flex flex-col items-start gap-8 py-20 md:py-28">
        <NextLink href="/" aria-label="Mehman Global Services — home">
          <Logo showWordmark />
        </NextLink>
        <NotFoundBody />
      </Container>
    </main>
  );
}
