import type { RichNode } from './model';

const inlineFormat = /\[([^\]\n]+)\]\(([^\s)]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g;

function inline(text: string): RichNode[] {
  const result: RichNode[] = [];
  let end = 0;
  for (const match of text.matchAll(inlineFormat)) {
    const [raw = '', label, href, bold, italic] = match;
    const start = match.index ?? end;
    if (start > end) result.push({ type: 'text', text: text.slice(end, start) });
    if (label && href)
      result.push({ type: 'text', text: label, marks: [{ type: 'link', attrs: { href } }] });
    else
      result.push({
        type: 'text',
        text: bold ?? italic ?? raw,
        marks: [{ type: bold ? 'bold' : 'italic' }],
      });
    end = start + raw.length;
  }
  if (end < text.length) result.push({ type: 'text', text: text.slice(end) });
  return result;
}

export function mealTextToDoc(source: string): RichNode {
  const content: RichNode[] = [];
  let list: RichNode | undefined;
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    const bullet = /^[-*] (.+)$/.exec(line);
    const ordered = /^(\d+)\. (.+)$/.exec(line);
    const listText = bullet?.[1] ?? ordered?.[2];

    if (listText) {
      const type = bullet ? 'bulletList' : 'orderedList';
      if (!list || list.type !== type) {
        list = {
          type,
          content: [],
          ...(ordered?.[1] ? { attrs: { start: Number(ordered[1]) } } : {}),
        };
        content.push(list);
      }
      list.content?.push({
        type: 'listItem',
        content: [{ type: 'paragraph', content: inline(listText) }],
      });
      continue;
    }

    list = undefined;
    if (!line) continue;
    const heading = /^(#{1,3}) (.+)$/.exec(line);
    content.push(
      heading?.[1] && heading[2]
        ? { type: 'heading', attrs: { level: heading[1].length }, content: inline(heading[2]) }
        : { type: 'paragraph', content: inline(line) },
    );
  }
  return { type: 'doc', content };
}
