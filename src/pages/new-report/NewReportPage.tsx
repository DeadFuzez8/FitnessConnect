import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router';
import {
  useCreateReportMutation,
  useGetReportsQuery,
  useUploadPhotoMutation,
} from '@/entities/report/api';
import {
  metricMeta,
  PHOTO_ANGLES,
  reportInputSchema,
  type MetricKey,
  type PhotoAngle,
  type PhotoSet,
  type ProgressReport,
} from '@/entities/report/model';
import { PhotoPicker } from '@/features/photo-picker/PhotoPicker';
import type { PhotoSelection } from '@/features/photo-picker/photo';

import { paths } from '@/routes/paths';
import { apiErrorMessage, apiFieldErrors } from '@/shared/api/errors';
import { QueryError } from '@/shared/ui/QueryError';
import {
  formatDate,
  formatDayMonth,
  formatDelta,
  formatNumber,
  toISODate,
} from '@/shared/lib/format';
import { parseDecimal } from '@/shared/lib/validation';
import { Button, Notice, TextField } from '@/shared/ui';
import { makeReportSchema, type ReportValues } from './reportSchema';

const REQUIRED: MetricKey[] = ['weight', 'waist', 'hips'];
const OPTIONAL: MetricKey[] = ['chest', 'arm', 'leg', 'height', 'age'];

function lastValue(reports: readonly ProgressReport[], key: MetricKey) {
  for (const r of reports) {
    const v = r[key];
    if (typeof v === 'number') return { value: v, date: r.date };
  }
  return null;
}

export function NewReportPage() {
  const reports = useGetReportsQuery({});
  const history = reports.data?.items ?? [];
  const today = toISODate(new Date());
  const schema = makeReportSchema(
    today,
    history.map((report) => report.date),
  );
  const [createReport] = useCreateReportMutation();
  const [uploadPhoto] = useUploadPhotoMutation();
  const uploaded = useRef<Partial<Record<PhotoAngle, { file: File; id: string }>>>({});
  const [photos, setPhotos] = useState<PhotoSelection>({});
  const [saved, setSaved] = useState<ProgressReport>();
  const [submitError, setSubmitError] = useState<string>();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ReportValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      date: today,
      weight: '',
      waist: '',
      hips: '',
      chest: '',
      arm: '',
      leg: '',
      height: '',
      age: '',
    },
  });
  const values = useWatch({ control });
  const valid = schema.safeParse(values).success;
  const dateTaken = history.some((report) => report.date === values.date);

  const hint = (key: MetricKey) => {
    const prev = lastValue(history, key);
    if (!prev) return key === 'height' ? 'Если изменился с регистрации' : undefined;
    const meta = metricMeta(key);
    const typed = parseDecimal(values[key] ?? '');
    if (typed !== null && key !== 'height') {
      return (
        <>
          <span className="font-semibold text-ink tabular-nums">
            {formatDelta(typed - prev.value)} {meta.unit}
          </span>{' '}
          к {formatDayMonth(prev.date)}
        </>
      );
    }
    return `${key === 'height' ? 'Указан' : 'Было'} ${formatNumber(prev.value)} ${meta.unit}, ${formatDayMonth(prev.date)}`;
  };

  async function save(values: ReportValues) {
    setSubmitError(undefined);
    const input = reportInputSchema(today).safeParse({
      date: values.date,
      weight: parseDecimal(values.weight),
      waist: parseDecimal(values.waist),
      hips: parseDecimal(values.hips),
      chest: parseDecimal(values.chest) ?? undefined,
      arm: parseDecimal(values.arm) ?? undefined,
      leg: parseDecimal(values.leg) ?? undefined,
      height: parseDecimal(values.height) ?? undefined,
      age: parseDecimal(values.age) ?? undefined,
    });
    if (!input.success) {
      setSubmitError('Проверьте дату и замеры.');
      return;
    }
    try {
      const photoIds: PhotoSet = {};
      for (const angle of PHOTO_ANGLES) {
        const file = photos[angle];
        if (!file) continue;
        const previous = uploaded.current[angle];
        const id = previous?.file === file ? previous.id : (await uploadPhoto(file).unwrap()).id;
        uploaded.current[angle] = { file, id };
        photoIds[angle] = id;
      }
      setSaved(await createReport({ ...input.data, photos: photoIds }).unwrap());
    } catch (error) {
      const fields = apiFieldErrors(error);
      for (const name of ['date', ...REQUIRED, ...OPTIONAL] as const) {
        const message = fields[name];
        if (message) setError(name, { type: 'server', message });
      }
      setSubmitError(apiErrorMessage(error));
    }
  }

  if (saved) {
    return (
      <div className="max-w-xl">
        <h1 className="editorial-title">Отчёт за {formatDayMonth(saved.date)} отправлен</h1>
        <Notice tone="success" title="Отчёт сохранён" live className="mt-6">
          Замеры появились в истории и доступны тренеру.
        </Notice>
        <Link
          to={paths.home}
          className="mt-6 mr-5 inline-block font-semibold text-accent-text hover:underline"
        >
          На главную
        </Link>
        <Link
          to={paths.report(saved.id)}
          className="mt-6 mr-5 inline-block font-semibold text-accent-text hover:underline"
        >
          Открыть отчёт
        </Link>
        <Link
          to={paths.progress}
          className="mt-6 inline-block font-semibold text-accent-text hover:underline"
        >
          Вернуться к прогрессу
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link
        to={paths.progress}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Прогресс
      </Link>
      <h1 className="editorial-title mt-3">Новый отчёт</h1>

      {reports.isError && (
        <div className="mt-5">
          <QueryError
            title="Не удалось загрузить предыдущие замеры"
            error={reports.error}
            retry={() => void reports.refetch()}
          />
        </div>
      )}
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,640px)_1fr] lg:gap-16">
        <form
          noValidate
          onSubmit={(e) => void handleSubmit(save)(e)}
          className="editorial-panel flex min-w-0 flex-col gap-8 p-4 sm:p-7"
        >
          <TextField
            label="Дата замеров"
            type="date"
            max={today}
            readOnly={isSubmitting}
            containerClassName="max-w-[220px]"
            error={
              errors.date?.message ??
              (dateTaken ? 'Отчёт за эту дату уже есть. Выберите другую дату.' : undefined)
            }
            {...register('date')}
          />

          <fieldset disabled={isSubmitting}>
            <legend className="text-lg font-semibold">Обязательные замеры</legend>
            <div className="mt-4 grid gap-5 sm:grid-cols-3">
              {REQUIRED.map((key) => {
                const meta = metricMeta(key);
                return (
                  <TextField
                    key={key}
                    label={meta.label}
                    inputMode="decimal"
                    unit={meta.unit}
                    hint={hint(key)}
                    error={errors[key]?.message}
                    {...register(key)}
                  />
                );
              })}
            </div>
          </fieldset>

          <fieldset disabled={isSubmitting}>
            <legend className="text-lg font-semibold">
              Дополнительно{' '}
              <span className="text-base font-medium text-ink-muted">— если мерили</span>
            </legend>
            <div className="mt-4 grid grid-cols-2 gap-5 sm:grid-cols-4">
              {OPTIONAL.map((key) => {
                const meta = metricMeta(key);
                return (
                  <TextField
                    key={key}
                    label={meta.label}
                    optional
                    inputMode="decimal"
                    unit={meta.unit}
                    hint={hint(key)}
                    error={errors[key]?.message}
                    {...register(key)}
                  />
                );
              })}
            </div>
          </fieldset>

          <fieldset disabled={isSubmitting}>
            <legend className="text-lg font-semibold">
              Фото <span className="text-base font-medium text-ink-muted">— необязательно</span>
            </legend>
            <p className="mt-1 text-[15px] text-ink-muted">
              Раз в месяц достаточно. Одинаковый свет и поза помогают увидеть разницу.
            </p>
            <div className="mt-4 max-w-md">
              <PhotoPicker value={photos} onChange={setPhotos} />
            </div>
          </fieldset>

          {submitError && <Notice tone="warning" live title={submitError} />}
          <div className="sticky bottom-16 z-10 -mx-4 border-t border-line bg-canvas/95 px-4 py-3 backdrop-blur-sm md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
              <Button
                type="submit"
                size="lg"
                disabled={!valid}
                loading={isSubmitting}
                className="w-full sm:w-auto"
              >
                Отправить тренеру
              </Button>
              {!valid && !dateTaken && (
                <p className="text-sm text-ink-muted">Нужны дата, вес, талия и бёдра</p>
              )}
            </div>
          </div>
        </form>

        <aside aria-labelledby="how-title" className="lg:pt-1">
          <div className="rounded-panel bg-stone p-5 sm:p-7 lg:sticky lg:top-24">
            <h2 id="how-title" className="font-semibold">
              Как мерить, чтобы цифры были честными
            </h2>
            <ol className="mt-4 flex flex-col gap-3 text-[15px] leading-relaxed text-ink-muted">
              <li>
                <span className="font-semibold text-ink">Утром</span>, после туалета, до еды и воды.
              </li>
              <li>
                <span className="font-semibold text-ink">Талия</span> — по самой узкой части, лента
                параллельно полу, без втягивания живота.
              </li>
              <li>
                <span className="font-semibold text-ink">Бёдра</span> — по самой широкой части
                ягодиц.
              </li>
              <li>Скачок на 0,5 кг за неделю — обычно вода, тренер смотрит на тренд.</li>
            </ol>
            {history[0] && (
              <p className="mt-6 border-t border-line pt-4 text-sm text-ink-muted">
                Прошлый отчёт: {formatDate(history[0].date)}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
