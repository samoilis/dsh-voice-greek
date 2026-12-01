/** Remove the provider noise a draft never wants: BOM, CRLF, trailing blank lines. */
export function normalizeTranscript(text) {
    return text
        .replace(/^\uFEFF/, '')
        .replace(/\r\n?/g, '\n')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}
