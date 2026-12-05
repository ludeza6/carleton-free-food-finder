import { renderedHtmlToText } from "./html-text";

export function requiresRegistration(description: string | null): boolean {
  if (!description) return false;
  const text = renderedHtmlToText(description);
  return text.split(/[.!?;\n]+/).some((sentence) =>
    !/\b(?:no|not|optional|reminders?)\b/i.test(sentence) &&
    /\b(?:registration(?: in advance)? is required|registration required|(?:must|need to) (?:pre-)?register|(?:click here|follow this link) to register)\b/i.test(sentence),
  );
}
