import { ArrowLeft, Pencil, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useCreateDayPlanMutation, useGetDayPlansQuery } from '@/entities/nutrition/api';
import {
  dayPlanInputSchema,
  mealTitleSchema,
  richDocSchema,
  type DayPlanInput,
} from '@/entities/nutrition/model';
import { mealTextToDoc } from '@/entities/nutrition/mealText';
import { DayPlanPreview } from '@/features/nutrition-preview/DayPlanPreview';
import { paths } from '@/routes/paths';
import { apiErrorMessage, apiFieldErrors } from '@/shared/api/errors';
import { createId } from '@/shared/lib/id';
import { Button, Notice, TextField } from '@/shared/ui';
import { QueryError } from '@/shared/ui/QueryError';
import { MealEditor } from './MealEditor';

type Draft = { title: string; text: string };
type StagedMeal = Draft & { id: string; content: DayPlanInput['meals'][number]['content'] };
const empty: Draft = { title: '', text: '' };
const dayTitleSchema = dayPlanInputSchema.shape.title;
const MAX_MEALS = 10;

function DayPlanEditor({ category, subcategory }: { category: string; subcategory: string }) {
  const [title, setTitle] = useState('');
  const [meals, setMeals] = useState<StagedMeal[]>([]);
  const [draft, setDraft] = useState<Draft>(empty);
  const [editing, setEditing] = useState<string>();
  const [errors, setErrors] = useState<{
    day?: string;
    meal?: string;
    content?: string;
    save?: string;
  }>({});
  const [create, { isLoading }] = useCreateDayPlanMutation();
  const navigate = useNavigate();
  const pendingMeal = Boolean(editing || draft.title.trim() || draft.text.trim());
  const plan = {
    title: title.trim(),
    meals: meals.map((meal) => ({ title: meal.title, content: meal.content })),
  };

  function resetMeal() {
    setDraft(empty);
    setEditing(undefined);
    setErrors({});
  }

  function addMeal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const day = dayTitleSchema.safeParse(title);
    const meal = mealTitleSchema.safeParse(draft.title);
    const content = richDocSchema.safeParse(mealTextToDoc(draft.text));
    if (!day.success || !meal.success || !content.success) {
      setErrors({
        ...(!day.success && day.error.issues[0] ? { day: day.error.issues[0].message } : {}),
        ...(!meal.success && meal.error.issues[0] ? { meal: meal.error.issues[0].message } : {}),
        ...(!content.success && content.error.issues[0]
          ? { content: content.error.issues[0].message }
          : {}),
      });
      return;
    }
    if (!editing && meals.length >= MAX_MEALS) return;
    const item = {
      id: editing ?? createId('draft'),
      title: meal.data,
      text: draft.text,
      content: content.data,
    };
    setMeals((current) =>
      editing ? current.map((entry) => (entry.id === editing ? item : entry)) : [...current, item],
    );
    resetMeal();
  }

  async function save() {
    if (pendingMeal || isLoading) return;
    setErrors({});
    const input = dayPlanInputSchema.safeParse(plan);
    if (!input.success) {
      setErrors({ save: input.error.issues[0]?.message ?? 'Проверьте шаблон дня.' });
      return;
    }
    try {
      const saved = await create({ category, subcategory, plan: input.data }).unwrap();
      void navigate(
        {
          pathname: paths.adminDayPlans(category, subcategory),
          search: new URLSearchParams({ day: saved.id }).toString(),
        },
        { replace: true },
      );
    } catch (error) {
      setErrors({ save: apiFieldErrors(error)['title'] ?? apiErrorMessage(error) });
    }
  }

  return (
    <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="space-y-5">
        <form noValidate onSubmit={addMeal} className="editorial-panel p-5 sm:p-6">
          <fieldset className="min-w-0 space-y-4" disabled={isLoading}>
            <legend className="mb-3 text-lg font-semibold">
              {editing ? 'Редактировать приём пищи' : 'Добавить приём пищи'}
            </legend>
            <TextField
              label="Название дня"
              value={title}
              readOnly={meals.length > 0}
              maxLength={80}
              hint={
                meals.length ? 'Название зафиксировано после добавления первого приёма.' : undefined
              }
              onChange={(event) => setTitle(event.target.value)}
              error={errors.day}
            />
            <TextField
              label="Название приёма пищи"
              value={draft.title}
              maxLength={80}
              autoComplete="off"
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              error={errors.meal}
            />
            <MealEditor
              value={draft.text}
              onChange={(text) => setDraft({ ...draft, text })}
              error={errors.content}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                variant="secondary"
                disabled={!editing && meals.length >= MAX_MEALS}
                icon={editing ? undefined : <Plus aria-hidden className="size-4" />}
              >
                {editing ? 'Применить изменения' : 'Добавить приём'}
              </Button>
              {pendingMeal && (
                <Button variant="ghost" onClick={resetMeal}>
                  Очистить форму
                </Button>
              )}
            </div>
            {meals.length === MAX_MEALS && !editing && (
              <p className="text-sm text-ink-muted">
                В шаблоне можно сохранить до 10 приёмов пищи.
              </p>
            )}
          </fieldset>
        </form>
        {meals.length > 0 && (
          <section className="editorial-panel p-5" aria-labelledby="meals-list">
            <h2 id="meals-list" className="font-semibold">
              Приёмы пищи
            </h2>
            <ol className="mt-2 divide-y divide-line">
              {meals.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2"
                >
                  <span className="min-w-0 break-words">{item.title}</span>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Изменить «${item.title}»`}
                      disabled={pendingMeal || isLoading}
                      icon={<Pencil aria-hidden className="size-3.5" />}
                      onClick={() => {
                        setEditing(item.id);
                        setDraft({ title: item.title, text: item.text });
                      }}
                    >
                      Изменить
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Убрать «${item.title}»`}
                      disabled={pendingMeal || isLoading}
                      onClick={() =>
                        setMeals((current) => current.filter((meal) => meal.id !== item.id))
                      }
                    >
                      Убрать
                    </Button>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
        {errors.save && <Notice live tone="warning" title={errors.save} />}
        <Button
          loading={isLoading}
          disabled={!meals.length || pendingMeal}
          onClick={() => void save()}
        >
          Сохранить шаблон
        </Button>
        {pendingMeal && (
          <p className="text-sm text-ink-muted">
            Добавьте приём пищи в шаблон или очистите форму перед сохранением.
          </p>
        )}
      </div>
      <aside aria-labelledby="day-preview">
        <h2 id="day-preview" className="mb-3 text-sm font-semibold text-ink-muted">
          Предпросмотр
        </h2>
        {meals.length ? (
          <DayPlanPreview plan={plan} titleId="preview-plan-title" />
        ) : (
          <p className="editorial-panel p-5 text-ink-muted">
            Добавьте приём пищи, чтобы увидеть шаблон дня.
          </p>
        )}
      </aside>
    </div>
  );
}

export function DayPlanCreatePage() {
  const { category = '', subcategory = '' } = useParams();
  const query = useGetDayPlansQuery({ category, subcategory });
  const data = query.currentData;
  return (
    <div className="max-w-6xl space-y-6">
      <Link
        to={paths.adminDayPlans(category, subcategory)}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" /> К планам
      </Link>
      <header className="editorial-header">
        {data && (
          <p className="mb-2 break-words text-sm font-semibold text-ink-muted">
            {data.category.name} / {data.subcategory.name}
          </p>
        )}
        <h1 className="editorial-title">Новый план дня</h1>
      </header>
      {data ? (
        <DayPlanEditor key={data.subcategory.id} category={category} subcategory={subcategory} />
      ) : query.isError ? (
        <QueryError
          title="Не удалось открыть подкатегорию"
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : (
        <p role="status" className="text-ink-muted">
          Загружаем подкатегорию…
        </p>
      )}
    </div>
  );
}
