import { Fragment, type ReactNode } from 'react';
import { isRichHref, type DayPlanInput, type RichNode } from '@/entities/nutrition/model';

function richNode(node: RichNode): ReactNode {
  if (node.type === 'text') {
    return (node.marks ?? []).reduce<ReactNode>((value, mark) => {
      if (mark.type === 'bold') return <strong>{value}</strong>;
      if (mark.type === 'italic') return <em>{value}</em>;
      const href = mark.attrs?.['href'];
      if (mark.type === 'link' && isRichHref(href)) {
        return (
          <a
            href={href}
            className="break-words font-semibold text-accent-text underline underline-offset-2"
          >
            {value}
          </a>
        );
      }
      return value;
    }, node.text);
  }

  if (node.type === 'hardBreak') return <br />;
  const children = node.content?.map((child, index) => (
    <Fragment key={index}>{richNode(child)}</Fragment>
  ));
  switch (node.type) {
    case 'paragraph':
      return <p>{children}</p>;
    case 'heading': {
      const level = node.attrs?.['level'];
      if (level === 2) return <h5 className="font-semibold">{children}</h5>;
      if (level === 3) return <h6 className="font-semibold">{children}</h6>;
      return <h4 className="font-semibold">{children}</h4>;
    }
    case 'bulletList':
      return <ul className="list-disc space-y-1 pl-5">{children}</ul>;
    case 'orderedList': {
      const start = node.attrs?.['start'];
      return (
        <ol
          start={typeof start === 'number' && Number.isSafeInteger(start) ? start : undefined}
          className="list-decimal space-y-1 pl-5"
        >
          {children}
        </ol>
      );
    }
    case 'listItem':
      return <li>{children}</li>;
    default:
      return children;
  }
}

export function DayPlanPreview({ plan, titleId }: { plan: DayPlanInput; titleId?: string }) {
  return (
    <section aria-labelledby={titleId} className="editorial-panel min-w-0 overflow-hidden">
      <h2
        id={titleId}
        className="bg-stone px-5 py-4 text-xl font-extrabold tracking-tight wrap-anywhere sm:px-7"
      >
        {plan.title}
      </h2>
      <ol className="divide-y divide-line px-5 sm:px-7">
        {plan.meals.map((meal, index) => (
          <li
            key={index}
            className="grid gap-2 py-4 sm:grid-cols-[minmax(7rem,1fr)_minmax(0,3fr)] sm:gap-5"
          >
            <h3 className="font-bold text-accent-text wrap-anywhere">{meal.title}</h3>
            <div className="min-w-0 space-y-2 text-[15px] leading-relaxed text-ink wrap-anywhere">
              {richNode(meal.content)}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
