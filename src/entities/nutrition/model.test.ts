import { dayPlanInputSchema, docFromParagraphs, plainText, richDocSchema } from './model';

describe('текст приёма пищи', () => {
  it('принимает абзацы, списки и безопасные ссылки', () => {
    const doc = {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Завтрак' }] },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [
                    {
                      type: 'text',
                      text: 'Рецепт',
                      marks: [{ type: 'link', attrs: { href: 'https://example.com/r' } }],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };
    expect(richDocSchema.safeParse(doc).success).toBe(true);
  });

  it('отклоняет ссылку javascript: и незнакомые элементы', () => {
    const bad = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'клик',
              marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
            },
          ],
        },
      ],
    };
    expect(richDocSchema.safeParse(bad).error?.issues[0]?.message).toMatch(/http/);
    expect(richDocSchema.safeParse({ type: 'doc', content: [{ type: 'iframe' }] }).success).toBe(
      false,
    );
  });

  it('пустой документ не принимается', () => {
    expect(richDocSchema.safeParse({ type: 'doc', content: [] }).success).toBe(false);
  });

  it('собирает простой текст из документа', () => {
    expect(plainText(docFromParagraphs('Овсянка', 'Кефир'))).toBe('Овсянка\nКефир');
  });
});

describe('план на день', () => {
  it('нужен хотя бы один приём пищи', () => {
    const result = dayPlanInputSchema.safeParse({ title: 'День 1', meals: [] });
    expect(result.error?.issues[0]?.message).toBe('Добавьте хотя бы один приём пищи');
  });
});
