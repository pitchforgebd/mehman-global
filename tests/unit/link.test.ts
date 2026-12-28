import { describe, expect, it } from "vitest";

import { isExternal, safeNextPath, sanitizeUrl } from "@/lib/url";
import { resolveNav } from "@/components/site/nav-data";
import {
  linkValueSchema,
  OFFICE_PHONE_HREF,
  resolveLink,
  UnresolvedLinkError,
  type LinkIndex,
} from "@/sections/link";

const index: LinkIndex = {
  pages: { "about-us": "/about-us", home: "/" },
  posts: { "a-post": "/blog/a-post" },
  files: { profile: "/media/company-profile.pdf" },
};

describe("sanitizeUrl", () => {
  it("allows the four protocols and rooted paths", () => {
    expect(sanitizeUrl("https://example.com")).toBe("https://example.com");
    expect(sanitizeUrl("http://example.com")).toBe("http://example.com");
    expect(sanitizeUrl("mailto:info@mehmanglobal.com")).toBe("mailto:info@mehmanglobal.com");
    expect(sanitizeUrl("tel:+8801700000000")).toBe("tel:+8801700000000");
    expect(sanitizeUrl("/about-us")).toBe("/about-us");
  });

  it("rejects script and data urls", () => {
    expect(sanitizeUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeUrl("JaVaScRiPt:alert(1)")).toBeNull();
    expect(sanitizeUrl("data:text/html;base64,PHNjcmlwdD4=")).toBeNull();
    expect(sanitizeUrl("vbscript:msgbox")).toBeNull();
  });

  it("rejects a protocol-relative url that looks local", () => {
    // "//evil.example" leaves the site while reading like a path.
    expect(sanitizeUrl("//evil.example/x")).toBeNull();
  });

  it("rejects '#' but keeps a real fragment", () => {
    expect(sanitizeUrl("#")).toBeNull();
    expect(sanitizeUrl("#categories")).toBe("#categories");
  });

  it("rejects an ambiguous relative path", () => {
    expect(sanitizeUrl("about-us")).toBeNull();
    expect(sanitizeUrl("")).toBeNull();
  });
});

describe("safeNextPath", () => {
  it("only allows a rooted path", () => {
    expect(safeNextPath("/admin")).toBe("/admin");
    expect(safeNextPath("//evil.example")).toBeNull();
    expect(safeNextPath("https://evil.example")).toBeNull();
    expect(safeNextPath(null)).toBeNull();
  });

  it("keeps a query string and a fragment", () => {
    expect(safeNextPath("/admin/pages?status=draft#list")).toBe("/admin/pages?status=draft#list");
  });

  it.each([
    ["a backslash the URL parser reads as a separator", "/\\evil.example"],
    ["a backslash followed by a slash", "/\\/evil.example"],
    ["a path that normalises to protocol-relative", "/..//evil.example"],
    ["a newline before a host", "/\nhttps://evil.example"],
    ["a scheme after a slash", "/https://evil.example"],
  ])("refuses %s", (_label, attempt) => {
    // Each of these begins with a single "/" and so passed the first version of
    // this check, and every one of them lands on another origin once a browser
    // or the URL parser normalises it. Verified: `new URL("/\\evil.example",
    // "https://x.invalid").origin` is `https://evil.example`.
    expect(safeNextPath(attempt)).toBeNull();
  });
});

describe("isExternal", () => {
  it("knows what leaves the site", () => {
    expect(isExternal("https://example.com")).toBe(true);
    expect(isExternal("/about-us")).toBe(false);
    expect(isExternal("#anchor")).toBe(false);
  });
});

describe("linkValueSchema", () => {
  it("rejects href '#', the reference site's defect", () => {
    const result = linkValueSchema.safeParse({ kind: "url", href: "#", label: "Read more" });
    expect(result.success).toBe(false);
  });

  it("rejects an unsafe href at parse time, not at render", () => {
    const result = linkValueSchema.safeParse({
      kind: "url",
      href: "javascript:alert(1)",
      label: "Click",
    });
    expect(result.success).toBe(false);
  });

  it("requires an anchor without the hash", () => {
    expect(
      linkValueSchema.safeParse({ kind: "anchor", anchor: "#top", label: "Top" }).success,
    ).toBe(false);
    expect(linkValueSchema.safeParse({ kind: "anchor", anchor: "top", label: "Top" }).success).toBe(
      true,
    );
  });

  it("defaults style to primary", () => {
    const link = linkValueSchema.parse({ kind: "page", pageId: "home", label: "Home" });
    expect(link.style).toBe("primary");
  });
});

describe("resolveLink", () => {
  it("resolves a page id to its current path", () => {
    const link = linkValueSchema.parse({ kind: "page", pageId: "about-us", label: "About" });
    expect(resolveLink(link, index).href).toBe("/about-us");
  });

  it("resolves a post id", () => {
    const link = linkValueSchema.parse({ kind: "post", postId: "a-post", label: "Read" });
    expect(resolveLink(link, index).href).toBe("/blog/a-post");
  });

  it("throws on an id that does not exist, rather than linking nowhere", () => {
    const link = linkValueSchema.parse({ kind: "page", pageId: "ghost", label: "Ghost" });
    expect(() => resolveLink(link, index)).toThrow(UnresolvedLinkError);
  });

  it("gives a popup link a real page to fall back to", () => {
    const link = linkValueSchema.parse({ kind: "popup", popup: "job-order", label: "Demand" });
    const resolved = resolveLink(link, index);
    // Works before hydration and in a new tab; Phase 3 intercepts the click.
    expect(resolved.href).toBe("/job-order-form");
    expect(resolved.popup).toBe("job-order");
  });

  it("marks an external link with rel and a new tab", () => {
    const link = linkValueSchema.parse({
      kind: "url",
      href: "https://example.com",
      label: "Partner",
    });
    const resolved = resolveLink(link, index);
    expect(resolved.target).toBe("_blank");
    expect(resolved.rel).toBe("noopener noreferrer");
  });

  it("leaves an internal url in the same tab unless asked", () => {
    const link = linkValueSchema.parse({ kind: "url", href: "/about-us", label: "About" });
    expect(resolveLink(link, index).target).toBeUndefined();
  });

  it("opens a file in a new tab", () => {
    const link = linkValueSchema.parse({ kind: "file", mediaId: "profile", label: "Profile" });
    const resolved = resolveLink(link, index);
    expect(resolved.href).toBe("/media/company-profile.pdf");
    expect(resolved.rel).toBe("noopener noreferrer");
  });

  it("prefixes an anchor", () => {
    const link = linkValueSchema.parse({ kind: "anchor", anchor: "categories", label: "Jump" });
    expect(resolveLink(link, index).href).toBe("#categories");
  });
});

describe("links that depend on the site", () => {
  const call = (href: string) =>
    linkValueSchema.parse({ kind: "url", href, label: "Call the desk", style: "primary" });

  it("dials the office phone from settings in place of the stand-in number", () => {
    const withPhone = { ...index, phone: "017 1481-9444" };
    expect(resolveLink(call(OFFICE_PHONE_HREF), withPhone).href).toBe("tel:01714819444");
    expect(resolveLink(call("tel:+8801999999999"), withPhone).href).toBe("tel:+8801999999999");
  });

  it("sends a menu's anchor to Home, where the anchor is", () => {
    const link = linkValueSchema.parse({ kind: "anchor", anchor: "categories", label: "Open" });
    const cta = call("/contact-us");
    const menus = {
      header: [{ label: "Open", link }],
      footer: [],
      legal: [],
    } as unknown as Parameters<typeof resolveNav>[0];
    expect(resolveNav(menus, { primary: cta, secondary: cta }, index).header[0]?.href).toBe(
      "/#categories",
    );
  });
});
