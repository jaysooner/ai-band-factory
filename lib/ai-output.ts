/** Removes inline reasoning blocks that some models put before their answer. */
function stripReasoning(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

/**
 * Parses JSON from a model reply, tolerating code fences and stray text around the JSON.
 * Returns undefined when no JSON value can be recovered.
 */
export function parseModelJson(text: string): unknown {
  const cleaned = stripReasoning(text);
  const candidates = [cleaned];

  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) candidates.push(fenced[1]);

  const start = cleaned.search(/[{[]/);
  const end = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
  if (start !== -1 && end > start) candidates.push(cleaned.slice(start, end + 1));

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate.trim());
    } catch {
      // try the next candidate
    }
  }
  return undefined;
}

/** Cleans a plain-text model reply (lyrics, stories): drops reasoning and a wrapping code fence. */
export function plainModelText(text: string): string {
  let cleaned = stripReasoning(text);
  const fenced = cleaned.match(/^```[\w-]*\s*\n([\s\S]*?)\n?```$/);
  if (fenced) cleaned = fenced[1];
  return cleaned.trim();
}

/**
 * Replaces `{key}` placeholders in a single pass. Inserted values are never scanned again,
 * so user text that contains `{something}` is left as typed, and unknown keys stay as they are.
 */
export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder: string, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? values[key] : placeholder
  );
}
