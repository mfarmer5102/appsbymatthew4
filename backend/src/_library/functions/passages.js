// Small enough that a passage is about one thing, large enough to make sense on its own.
const MAX_PASSAGE_LENGTH = 1000;

/**
 * Everything the search index holds for one project: an overview, then its documents in
 * passages. Each passage starts with the project and section it belongs to, because it is
 * embedded, searched and shown to the model on its own.
 */
export function build_passages({title, description, publish_date, support_status, skills = [], documents = []}) {
    const overview = [
        `Title: ${title}`,
        description && `Description: ${description}`,
        skills.length > 0 && `Technologies/Skills: ${skills.join(', ')}`,
        support_status && `Support Status: ${support_status}`,
        publish_date && `Published: ${publish_date}`,
    ].filter(Boolean).join('\n');

    return [
        overview,
        ...documents.flatMap((document) =>
            split_markdown(document.content).map(({heading, text}) =>
                `${[title, document.title, heading].filter(Boolean).join(' > ')}\n${text}`)),
    ];
}

/**
 * Split Markdown at its headings, then pack each section's paragraphs into passages.
 *
 * @returns {Array<{heading: string|null, text: string}>}
 */
export function split_markdown(markdown, max_length = MAX_PASSAGE_LENGTH) {
    const sections = [{heading: null, lines: []}];
    let in_code = false;
    for (const line of markdown.replace(/\r\n/g, '\n').split('\n')) {
        if (/^\s*(```|~~~)/.test(line)) in_code = !in_code;
        const heading = !in_code && line.match(/^#{1,6}\s+(.+?)\s*#*$/)?.[1];
        if (heading) sections.push({heading, lines: []});
        else sections.at(-1).lines.push(line);
    }

    return sections.flatMap(({heading, lines}) =>
        pack(lines.join('\n').split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean), '\n\n', max_length)
            .map((text) => ({heading, text})));
}

// Join neighbors while they fit. A piece that is too long alone is split at its lines, then
// its sentences, then its words, then anywhere.
function pack(pieces, separator, max_length) {
    const passages = [];
    for (const piece of pieces.flatMap((part) => (part.length > max_length ? break_up(part, max_length) : [part]))) {
        const joined = passages.length > 0 ? passages.at(-1) + separator + piece : null;
        if (joined && joined.length <= max_length) passages[passages.length - 1] = joined;
        else passages.push(piece);
    }
    return passages;
}

function break_up(text, max_length) {
    for (const [boundary, separator] of [[/\n/, '\n'], [/(?<=[.!?])\s+/, ' '], [/\s+/, ' ']]) {
        const parts = text.split(boundary).filter(Boolean);
        if (parts.length > 1) return pack(parts, separator, max_length);
    }
    return Array.from({length: Math.ceil(text.length / max_length)}, (_, i) =>
        text.slice(i * max_length, (i + 1) * max_length));
}
