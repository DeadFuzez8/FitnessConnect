import { Heading, Link2, List, ListOrdered } from 'lucide-react';
import { useRef } from 'react';
import { Button, TextArea } from '@/shared/ui';

const formats = [
  { label: 'Заголовок', icon: Heading, prefix: '# ', suffix: '', sample: 'Заголовок', block: true },
  { label: 'Список', icon: List, prefix: '- ', suffix: '', sample: 'Продукт', block: true },
  {
    label: 'Нумерованный список',
    icon: ListOrdered,
    prefix: '1. ',
    suffix: '',
    sample: 'Шаг',
    block: true,
  },
  {
    label: 'Ссылка',
    icon: Link2,
    prefix: '[',
    suffix: '](https://example.com)',
    sample: 'Название ссылки',
    block: false,
  },
] as const;

export function MealEditor({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string | undefined;
}) {
  const editor = useRef<HTMLTextAreaElement>(null);

  function format({ prefix, suffix, sample, block }: (typeof formats)[number]) {
    const input = editor.current;
    if (!input) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const before = value.slice(0, start);
    const after = value.slice(end);
    const selected = value.slice(start, end) || sample;
    const lines = block && before && !before.endsWith('\n') ? '\n' : '';
    const trailing = block && after && !after.startsWith('\n') ? '\n' : '';
    const formatted = block
      ? selected
          .split('\n')
          .map((line) => prefix + line)
          .join('\n')
      : prefix + selected + suffix;
    onChange(before + lines + formatted + trailing + after);
    requestAnimationFrame(() => {
      input.focus();
      const selection = before.length + lines.length + prefix.length;
      input.setSelectionRange(
        selection,
        selection + (block ? (selected.split('\n')[0]?.length ?? 0) : selected.length),
      );
    });
  }

  return (
    <div>
      <div
        role="group"
        aria-label="Форматирование описания"
        className="mb-2 flex flex-wrap gap-1.5"
      >
        {formats.map((item) => (
          <Button
            key={item.label}
            variant="secondary"
            size="sm"
            onClick={() => format(item)}
            aria-label={item.label}
            title={item.label}
            icon={<item.icon aria-hidden className="size-4" />}
          />
        ))}
      </div>
      <TextArea
        ref={editor}
        label="Описание приёма пищи"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        error={error}
        maxLength={8000}
        rows={6}
        hint="Форматирование видно в предпросмотре. Для ссылки замените адрес example.com на нужный."
      />
    </div>
  );
}
