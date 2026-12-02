import { ArrowLeft, Plus } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useGetDayPlansQuery } from '@/entities/nutrition/api';
import { DayPlanPreview } from '@/features/nutrition-preview/DayPlanPreview';
import { paths } from '@/routes/paths';
import { ButtonLink, SelectField } from '@/shared/ui';
import { QueryError } from '@/shared/ui/QueryError';

export function DayPlansPage() {
  const { category = '', subcategory = '' } = useParams();
  const [search, setSearch] = useSearchParams();
  const query = useGetDayPlansQuery({ category, subcategory });
  const data = query.currentData;
  const chosen = search.get('day');
  const selected = data?.items.find((plan) => plan.id === chosen) ?? data?.items[0];

  return (
    <div className="max-w-4xl space-y-6">
      <Link
        to={paths.adminNutrition}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" /> База питания
      </Link>
      <header className="editorial-header flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          {data && (
            <p className="mb-2 break-words text-sm font-semibold text-ink-muted">
              {data.category.name}
            </p>
          )}
          <h1 className="editorial-title break-words">
            {data?.subcategory.name ?? 'Планы по дням'}
          </h1>
        </div>
        {data && (
          <ButtonLink
            to={paths.adminDayPlanCreate(category, subcategory)}
            icon={<Plus aria-hidden className="size-4" />}
          >
            Добавить план
          </ButtonLink>
        )}
      </header>
      {query.isError ? (
        <QueryError
          title="Не удалось загрузить планы"
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : !data || (chosen && selected?.id !== chosen && query.isFetching) ? (
        <p role="status" className="text-ink-muted">
          Загружаем планы…
        </p>
      ) : selected ? (
        <>
          <SelectField
            label="Выберите план дня"
            containerClassName="max-w-md"
            options={data.items.map((plan) => ({ value: plan.id, label: plan.title }))}
            value={selected.id}
            onChange={(event) => setSearch({ day: event.target.value }, { replace: true })}
          />
          <DayPlanPreview plan={selected} titleId="day-plan-title" />
        </>
      ) : (
        <p className="editorial-panel p-5 text-ink-muted">
          В этой подкатегории пока нет планов. Добавьте первый шаблон дня.
        </p>
      )}
    </div>
  );
}
