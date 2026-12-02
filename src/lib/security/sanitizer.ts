import DOMPurify from "isomorphic-dompurify";

export function sanitizeHtml(dirtyHtml: string): string {
  if (!dirtyHtml) return "";
  return DOMPurify.sanitize(dirtyHtml, {
    ALLOWED_TAGS: [
      "b", "i", "em", "strong", "a", "p", "br", "ul", "ol", "li",
      "h1", "h2", "h3", "h4", "blockquote", "code", "pre"
    ],
    ALLOWED_ATTR: ["href", "title", "target", "rel"],
  });
}

export function sanitizeText(dirtyText: string): string {
  if (!dirtyText) return "";
  const clean = DOMPurify.sanitize(dirtyText, { ALLOWED_TAGS: [] });
  return clean.trim();
}
