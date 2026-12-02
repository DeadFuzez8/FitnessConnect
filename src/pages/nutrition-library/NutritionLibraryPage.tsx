import { ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import {
  useCreateCategoryMutation,
  useCreateSubcategoryMutation,
  useGetCategoriesQuery,
} from '@/entities/nutrition/api';
import type { CategoryTree } from '@/entities/nutrition/model';
import { paths } from '@/routes/paths';
import { Button, Notice } from '@/shared/ui';
import { QueryError } from '@/shared/ui/QueryError';
import { NameDialog } from './NameDialog';

type Creation = { type: 'category' } | { type: 'subcategory'; parent: CategoryTree };

export function NutritionLibraryPage() {
  const categories = useGetCategoriesQuery();
  const [createCategory] = useCreateCategoryMutation();
  const [createSubcategory] = useCreateSubcategoryMutation();
  const [creation, setCreation] = useState<Creation>();
  const [message, setMessage] = useState('');

  async function saveName(name: string) {
    if (creation?.type === 'subcategory') {
      await createSubcategory({ category: creation.parent.slug, name }).unwrap();
      setMessage(`Подкатегория «${name}» добавлена.`);
    } else {
      await createCategory({ name }).unwrap();
      setMessage(`Категория «${name}» добавлена.`);
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <header className="editorial-header flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="editorial-title">База питания</h1>
          <p className="mt-2 text-ink-muted">Категории и шаблоны питания на день.</p>
        </div>
        <Button
          icon={<Plus aria-hidden className="size-4" />}
          onClick={() => {
            setMessage('');
            setCreation({ type: 'category' });
          }}
        >
          Добавить категорию
        </Button>
      </header>
      {message && <Notice live tone="success" title={message} />}
      {categories.isError ? (
        <QueryError
          title="Не удалось загрузить категории"
          error={categories.error}
          retry={() => void categories.refetch()}
        />
      ) : !categories.currentData ? (
        <p role="status" className="text-ink-muted">
          Загружаем библиотеку…
        </p>
      ) : categories.currentData.length ? (
        <ul
          aria-label="Категории питания"
          className="divide-y divide-line overflow-hidden editorial-panel"
        >
          {categories.currentData.map((category) => (
            <li key={category.id} className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="min-w-0 break-words text-xl font-semibold">{category.name}</h2>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setMessage('');
                    setCreation({ type: 'subcategory', parent: category });
                  }}
                  aria-label={`Добавить подкатегорию в «${category.name}»`}
                >
                  Добавить подкатегорию
                </Button>
              </div>
              {category.subcategories.length ? (
                <ul className="mt-3 divide-y divide-line">
                  {category.subcategories.map((sub) => (
                    <li key={sub.id}>
                      <Link
                        to={paths.adminDayPlans(category.slug, sub.slug)}
                        className="flex min-h-11 items-center justify-between gap-3 break-words rounded-control py-2 px-2 font-medium hover:bg-surface-muted"
                      >
                        <span className="min-w-0">{sub.name}</span>
                        <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-ink-muted">
                  Добавьте подкатегорию, чтобы связать с ней шаблоны дней.
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="editorial-panel p-5 text-ink-muted">
          Категорий пока нет. Добавьте первую, чтобы сохранить шаблоны.
        </p>
      )}
      {creation && (
        <NameDialog
          title={
            creation.type === 'category'
              ? 'Новая категория'
              : `Подкатегория в «${creation.parent.name}»`
          }
          label={creation.type === 'category' ? 'Название категории' : 'Название подкатегории'}
          onCreate={saveName}
          onClose={() => setCreation(undefined)}
        />
      )}
    </div>
  );
}
