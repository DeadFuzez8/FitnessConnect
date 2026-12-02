import { ArrowDown, ArrowLeft, ArrowUp, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useGetClientQuery } from '@/entities/client/api';
import { fullName } from '@/entities/client/model';
import {
  useGetAssignmentQuery,
  useGetCategoriesQuery,
  useGetDayPlansQuery,
  usePublishAssignmentMutation,
} from '@/entities/nutrition/api';
import {
  assignmentInputSchema,
  type DayPlan,
  type NutritionAssignment,
} from '@/entities/nutrition/model';
import { addDays } from '@/entities/nutrition/schedule';
import { DayPlanPreview } from '@/features/nutrition-preview/DayPlanPreview';
import { paths } from '@/routes/paths';
import { apiErrorMessage, apiFieldErrors } from '@/shared/api/errors';
import { formatDate, toISODate } from '@/shared/lib/format';
import { createId } from '@/shared/lib/id';
import { isoDateSchema } from '@/shared/lib/schema';
import { Button, ButtonLink, Notice, SelectField, TextField } from '@/shared/ui';
import { QueryError } from '@/shared/ui/QueryError';

type ChosenDay = { key: string; plan: DayPlan };
const MAX_DAYS = 31;

function AssignmentEditor({
  clientId,
  current,
}: {
  clientId: string;
  current: NutritionAssignment | null;
}) {
  const categories = useGetCategoriesQuery();
  const [publish, publication] = usePublishAssignmentMutation();
  const [date, setDate] = useState(() => toISODate(new Date()));
  const [category, setCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [template, setTemplate] = useState('');
  const [days, setDays] = useState<ChosenDay[]>([]);
  const [previewKey, setPreviewKey] = useState<string>();
  const [saved, setSaved] = useState<NutritionAssignment>();
  const [error, setError] = useState<string>();
  const [dateError, setDateError] = useState<string>();
  const templates = useGetDayPlansQuery(
    { category, subcategory },
    { skip: !category || !subcategory },
  );
  const subcategories =
    categories.currentData?.find((item) => item.slug === category)?.subcategories ?? [];
  const candidate = templates.currentData?.items.find((plan) => plan.id === template);
  const preview = candidate ?? days.find((day) => day.key === previewKey)?.plan ?? days[0]?.plan;
  const active = saved ?? current;
  const validDate = isoDateSchema.safeParse(date).success;

  function selectCategory(value: string) {
    setCategory(value);
    setSubcategory('');
    setTemplate('');
  }

  function addDay() {
    if (!candidate || days.length >= MAX_DAYS) return;
    const key = createId('draft');
    setDays([...days, { key, plan: candidate }]);
    setPreviewKey(key);
    setTemplate('');
    setError(undefined);
  }

  function moveDay(index: number, offset: number) {
    const next = index + offset;
    const day = days[index];
    if (!day || next < 0 || next >= days.length) return;
    const order = [...days];
    order.splice(index, 1);
    order.splice(next, 0, day);
    setDays(order);
  }

  async function publishPlan() {
    if (publication.isLoading) return;
    setError(undefined);
    setDateError(undefined);
    const input = assignmentInputSchema.safeParse({
      startDate: date,
      days: days.map(({ plan }) => ({ dayPlanId: plan.id })),
    });
    if (!input.success) {
      setError(input.error.issues[0]?.message ?? 'Проверьте дату и выбранные дни.');
      return;
    }
    try {
      const result = await publish({ clientId, plan: input.data }).unwrap();
      if (!result.assignment) {
        setError('План не опубликован. Повторите попытку.');
        return;
      }
      setSaved(result.assignment);
      setDays([]);
      setPreviewKey(undefined);
      setTemplate('');
    } catch (cause) {
      const fields = apiFieldErrors(cause);
      setDateError(fields['startDate']);
      setError(
        Object.values(fields).find((value) => value !== fields['startDate']) ??
          apiErrorMessage(cause),
      );
    }
  }

  return (
    <div className="space-y-6">
      {saved && (
        <Notice live tone="success" title="План опубликован">
          Клиент увидит его в разделе «Питание».
        </Notice>
      )}
      {active && (
        <Notice title="Текущий план" tone="info">
          С {formatDate(active.startDate)} · {active.days.map((day) => day.title).join(' → ')}.
          Новый план заменит текущий при публикации.
        </Notice>
      )}

      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <fieldset
            disabled={publication.isLoading}
            className="min-w-0 space-y-4 editorial-panel p-5 sm:p-6"
          >
            <legend className="px-2 text-lg font-semibold">Шаблоны для плана</legend>
            {categories.isError ? (
              <QueryError
                title="Не удалось загрузить библиотеку питания"
                error={categories.error}
                retry={() => void categories.refetch()}
              />
            ) : categories.isLoading ? (
              <p role="status" className="text-ink-muted">
                Загружаем библиотеку…
              </p>
            ) : !categories.currentData?.length ? (
              <div className="space-y-3">
                <p className="text-ink-muted">
                  В библиотеке пока нет категорий. Создайте шаблон дня, чтобы назначить его клиенту.
                </p>
                <ButtonLink to={paths.adminNutrition} variant="secondary">
                  Открыть библиотеку
                </ButtonLink>
              </div>
            ) : (
              <>
                <SelectField
                  label="Категория"
                  placeholder="Выберите категорию"
                  value={category}
                  options={categories.currentData.map((item) => ({
                    value: item.slug,
                    label: item.name,
                  }))}
                  onChange={(event) => selectCategory(event.target.value)}
                />
                <SelectField
                  label="Подкатегория"
                  placeholder="Выберите подкатегорию"
                  value={subcategory}
                  disabled={!category || !subcategories.length}
                  options={subcategories.map((item) => ({ value: item.slug, label: item.name }))}
                  onChange={(event) => {
                    setSubcategory(event.target.value);
                    setTemplate('');
                  }}
                />
                {category && !subcategories.length && (
                  <p className="text-sm text-ink-muted">
                    В выбранной категории пока нет подкатегорий.
                  </p>
                )}
                <SelectField
                  label="План дня"
                  placeholder="Выберите шаблон"
                  value={template}
                  disabled={
                    !subcategory || !templates.currentData?.items.length || templates.isError
                  }
                  options={(templates.currentData?.items ?? []).map((item) => ({
                    value: item.id,
                    label: item.title,
                  }))}
                  onChange={(event) => setTemplate(event.target.value)}
                />
                {templates.isError ? (
                  <QueryError
                    title="Не удалось загрузить шаблоны"
                    error={templates.error}
                    retry={() => void templates.refetch()}
                  />
                ) : subcategory && !templates.currentData ? (
                  <p role="status" className="text-sm text-ink-muted">
                    Загружаем шаблоны…
                  </p>
                ) : subcategory && !templates.currentData?.items.length ? (
                  <ButtonLink
                    variant="secondary"
                    to={paths.adminDayPlanCreate(category, subcategory)}
                  >
                    Создать шаблон дня
                  </ButtonLink>
                ) : null}
                <Button
                  variant="secondary"
                  disabled={!candidate || days.length >= MAX_DAYS}
                  icon={<Plus aria-hidden className="size-4" />}
                  onClick={addDay}
                >
                  Добавить день
                </Button>
              </>
            )}
          </fieldset>

          <fieldset
            disabled={publication.isLoading}
            className="min-w-0 space-y-4 editorial-panel p-5 sm:p-6"
          >
            <legend className="px-2 text-lg font-semibold">Расписание</legend>
            <TextField
              label="Дата начала"
              type="date"
              value={date}
              error={dateError}
              containerClassName="max-w-xs"
              onChange={(event) => {
                setDate(event.target.value);
                setDateError(undefined);
              }}
            />
            <p className="text-sm text-ink-muted">
              Дни идут в указанном порядке. После последнего дня план повторяется с первого.
            </p>
            {days.length ? (
              <ol aria-label="Дни плана" className="divide-y divide-line border-y border-line">
                {days.map((item, index) => (
                  <li
                    key={item.key}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        className="break-words text-left font-semibold text-accent-text hover:underline"
                        aria-pressed={
                          !candidate &&
                          preview === item.plan &&
                          (previewKey ? previewKey === item.key : index === 0)
                        }
                        onClick={() => {
                          setTemplate('');
                          setPreviewKey(item.key);
                        }}
                      >
                        День {index + 1}. {item.plan.title}
                      </button>
                      {validDate && (
                        <p className="mt-1 text-sm text-ink-muted">
                          {formatDate(addDays(date, index))}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Переместить день ${index + 1} выше`}
                        disabled={index === 0}
                        icon={<ArrowUp aria-hidden className="size-4" />}
                        onClick={() => moveDay(index, -1)}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Переместить день ${index + 1} ниже`}
                        disabled={index === days.length - 1}
                        icon={<ArrowDown aria-hidden className="size-4" />}
                        onClick={() => moveDay(index, 1)}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Убрать день ${index + 1}`}
                        onClick={() => {
                          setDays(days.filter((day) => day.key !== item.key));
                          if (previewKey === item.key) setPreviewKey(undefined);
                        }}
                      >
                        Убрать
                      </Button>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-ink-muted">Добавьте хотя бы один день из библиотеки.</p>
            )}
            {days.length === MAX_DAYS && (
              <p className="text-sm text-ink-muted">В плане может быть до 31 дня.</p>
            )}
          </fieldset>

          {error && <Notice live tone="warning" title={error} />}
          <Button
            loading={publication.isLoading}
            disabled={!days.length || !validDate}
            onClick={() => void publishPlan()}
          >
            Опубликовать план
          </Button>
        </div>

        <aside aria-labelledby="assignment-preview">
          <h2 id="assignment-preview" className="mb-3 font-semibold">
            Предпросмотр
          </h2>
          {preview ? (
            <DayPlanPreview plan={preview} titleId="selected-assignment-day" />
          ) : (
            <p className="editorial-panel p-5 text-ink-muted">
              Выберите шаблон или день из расписания, чтобы увидеть меню.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}

export function AssignNutritionPage() {
  const { clientId = '' } = useParams();
  const client = useGetClientQuery(clientId);
  const assignment = useGetAssignmentQuery(clientId, { skip: !client.currentData });
  return (
    <div className="max-w-6xl space-y-6">
      <Link
        to={paths.adminClient(clientId)}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" /> Карточка клиента
      </Link>
      <header className="editorial-header">
        {client.currentData && (
          <p className="mb-2 break-words text-sm font-semibold text-ink-muted">
            {fullName(client.currentData)}
          </p>
        )}
        <h1 className="editorial-title">Назначение плана питания</h1>
      </header>
      {client.isError ? (
        <QueryError
          title="Не удалось загрузить клиента"
          error={client.error}
          retry={() => void client.refetch()}
        />
      ) : assignment.isError ? (
        <QueryError
          title="Не удалось загрузить текущий план"
          error={assignment.error}
          retry={() => void assignment.refetch()}
        />
      ) : !assignment.currentData ? (
        <p role="status" className="text-ink-muted">
          Загружаем план клиента…
        </p>
      ) : (
        <AssignmentEditor
          key={clientId}
          clientId={clientId}
          current={assignment.currentData.assignment}
        />
      )}
    </div>
  );
}
