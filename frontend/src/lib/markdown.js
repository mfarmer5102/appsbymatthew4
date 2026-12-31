// The chat model answers in light Markdown. This covers what it uses (paragraphs, lists,
// headings, bold, code and links) and returns plain data, so nothing is ever set as HTML.

const INLINE = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>()]*[^\s<>().,;:!?'"])/g;

export const parseInline = (text) => {
  const tokens = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > last) tokens.push({ type: 'text', text: text.slice(last, match.index) });
    const [whole, bold, code, label, href, bare] = match;
    if (bold) tokens.push({ type: 'bold', text: bold });
    else if (code) tokens.push({ type: 'code', text: code });
    else tokens.push({ type: 'link', text: label ?? bare, href: href ?? bare });
    last = match.index + whole.length;
  }
  if (last < text.length) tokens.push({ type: 'text', text: text.slice(last) });
  return tokens;
};

export const parseMarkdown = (source = '') => {
  const blocks = [];
  let open = null;

  for (const raw of String(source).split('\n')) {
    const line = raw.trim();
    const item = /^(?:[-*•]|(\d+)[.)])\s+(.*)$/.exec(line);
    const heading = /^#{1,6}\s+(.*)$/.exec(line);

    if (!line) {
      // A blank line between two items does not end the list; one after a paragraph does.
      if (open?.type === 'paragraph') open = null;
    } else if (heading) {
      blocks.push({ type: 'heading', text: heading[1].replace(/\*\*/g, '') });
      open = null;
    } else if (item) {
      const ordered = Boolean(item[1]);
      if (open?.type !== 'list' || open.ordered !== ordered) {
        open = { type: 'list', ordered, start: ordered ? Number(item[1]) : 1, items: [] };
        blocks.push(open);
      }
      open.items.push(item[2]);
    } else if (open?.type === 'paragraph') {
      open.text += ` ${line}`;
    } else if (open?.type === 'list' && /^\s/.test(raw)) {
      open.items[open.items.length - 1] += ` ${line}`;
    } else {
      open = { type: 'paragraph', text: line };
      blocks.push(open);
    }
  }
  return blocks;
};
