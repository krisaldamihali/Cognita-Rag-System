/** Remove provider/model names from user-visible AI messages. */
export function sanitizeAiUserMessage(message: string): string {
  return message
    .replace(/\bclaude[\w.-]*/gi, "AI")
    .replace(/\banthropic\b/gi, "AI service")
    .replace(/\bgemini[\w.-]*/gi, "AI")
    .replace(/\bmodels\/[^\s,]+/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}
