import { MessageCircle, Paperclip, Send } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { useAppSelector } from '@/app/hooks';
import {
  CHAT_REFRESH_MS,
  useGetConversationsQuery,
  useGetMessagesQuery,
  useReadMessagesMutation,
  useSendMessageMutation,
} from '@/entities/chat/api';
import type { Conversation } from '@/entities/chat/model';
import { useUploadPhotoMutation } from '@/entities/report/api';
import { usePhotoUrl } from '@/entities/report/usePhotoUrl';
import { validatePhoto } from '@/features/photo-picker/photo';
import { paths, trainerChatList } from '@/routes/paths';
import { apiErrorMessage } from '@/shared/api/errors';
import { cn } from '@/shared/lib/cn';
import { createId } from '@/shared/lib/id';
import { Badge, Button, Notice, TextArea } from '@/shared/ui';
import { QueryError } from '@/shared/ui/QueryError';

const stamps = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});
const emojis = ['🙂', '👍', '💪', '🙌'] as const;
const polling = {
  pollingInterval: CHAT_REFRESH_MS,
  skipPollingIfUnfocused: true,
  refetchOnFocus: true,
};

function MessageImage({ id }: { id: string }) {
  const url = usePhotoUrl(id);
  return url ? (
    <img
      src={url}
      alt="Фото в сообщении"
      className="max-h-72 max-w-full rounded-control object-contain"
    />
  ) : (
    <p className="text-sm text-ink-muted">Фото в сообщении</p>
  );
}

function Thread({ conversation }: { conversation: Conversation }) {
  const { clientId, name } = conversation;
  const userId = useAppSelector((state) => state.session.user?.id);
  const query = useGetMessagesQuery(clientId, polling);
  const [send, sending] = useSendMessageMutation();
  const [read, reading] = useReadMessagesMutation();
  const [upload, uploading] = useUploadPhotoMutation();
  const [text, setText] = useState('');
  const [file, setFile] = useState<File>();
  const [error, setError] = useState<string>();
  const draft = useRef<{ id: string; photoId?: string } | undefined>(undefined);
  const attempted = useRef('');
  const submitting = useRef(false);
  const log = useRef<HTMLOListElement>(null);
  const nearEnd = useRef(true);
  const busy = sending.isLoading || uploading.isLoading;
  const latest = query.currentData?.at(-1)?.id;

  useEffect(() => {
    function markVisible() {
      if (!userId || !query.currentData || document.visibilityState === 'hidden') return;
      const ids = query.currentData
        .filter((item) => item.authorId !== userId && item.readAt === null)
        .slice(0, 100)
        .map((item) => item.id);
      const signature = ids.join(',');
      if (!signature || attempted.current === signature) return;
      attempted.current = signature;
      void read({ clientId, ids });
    }
    markVisible();
    document.addEventListener('visibilitychange', markVisible);
    return () => document.removeEventListener('visibilitychange', markVisible);
  }, [clientId, query.currentData, read, userId]);

  useEffect(() => {
    if (latest && log.current && nearEnd.current) log.current.scrollTop = log.current.scrollHeight;
  }, [latest]);

  function edit(value: string, attachment = file) {
    setText(value);
    setFile(attachment);
    setError(undefined);
    draft.current = undefined;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || (!text.trim() && !file)) return;
    submitting.current = true;
    setError(undefined);
    draft.current ??= { id: createId('msg') };
    const pending = draft.current;
    try {
      if (file && !pending.photoId) pending.photoId = (await upload(file).unwrap()).id;
      nearEnd.current = true;
      await send({
        clientId,
        message: {
          id: pending.id,
          text: text.trim(),
          ...(pending.photoId ? { photoId: pending.photoId } : {}),
        },
      }).unwrap();
      setText('');
      setFile(undefined);
      draft.current = undefined;
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      submitting.current = false;
    }
  }

  return (
    <section aria-label={`Переписка с ${name}`} className="editorial-panel min-w-0 overflow-hidden">
      <h2 className="border-b border-line bg-stone px-4 py-4 text-lg font-extrabold tracking-tight sm:px-6">
        {name}
      </h2>
      {query.isError ? (
        <div className="p-4">
          <QueryError
            title="Не удалось загрузить сообщения"
            error={query.error}
            retry={() => void query.refetch()}
          />
        </div>
      ) : !query.currentData ? (
        <p role="status" className="p-4 text-ink-muted">
          Загружаем сообщения…
        </p>
      ) : query.currentData.length === 0 ? (
        <p className="p-6 text-ink-muted">Сообщений пока нет. Напишите первое.</p>
      ) : (
        <ol
          ref={log}
          aria-label="Сообщения"
          className="flex max-h-[55dvh] min-h-32 flex-col gap-3 overflow-y-auto bg-canvas/45 p-4 sm:p-6"
          onScroll={(event) => {
            const node = event.currentTarget;
            nearEnd.current = node.scrollHeight - node.scrollTop - node.clientHeight < 80;
          }}
        >
          {query.currentData.map((item) => {
            const own = item.authorId === userId;
            return (
              <li
                key={item.id}
                className={cn(
                  'max-w-[90%] space-y-1 rounded-panel px-4 py-2 sm:max-w-[80%]',
                  own ? 'self-end bg-accent-soft' : 'self-start bg-surface-muted',
                )}
              >
                <p className="text-xs font-semibold text-ink-muted">{own ? 'Вы' : name}</p>
                {item.text && <p className="break-words whitespace-pre-wrap">{item.text}</p>}
                {item.photoId && <MessageImage id={item.photoId} />}
                <p className="text-xs text-ink-muted">
                  <time dateTime={item.createdAt}>{stamps.format(new Date(item.createdAt))}</time>
                  {own && (item.readAt ? ' · Прочитано' : ' · Отправлено')}
                </p>
              </li>
            );
          })}
        </ol>
      )}
      {reading.isError && (
        <div className="px-4 pb-3">
          <QueryError
            title="Не удалось отметить сообщения прочитанными"
            error={reading.error}
            retry={() => {
              if (reading.originalArgs) void read(reading.originalArgs);
            }}
          />
        </div>
      )}
      <form
        onSubmit={(event) => void submit(event)}
        className="space-y-3 border-t border-line p-4 sm:p-6"
      >
        {error && <Notice live tone="warning" title={error} />}
        <TextArea
          label="Сообщение"
          rows={2}
          value={text}
          maxLength={2000}
          readOnly={busy}
          onChange={(event) => edit(event.target.value)}
        />
        {file && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="break-all">{file.name}</span>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => {
                edit(text);
                setFile(undefined);
              }}
            >
              Убрать фото
            </Button>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-control border border-line-strong px-3 text-sm font-semibold has-[:focus-visible]:outline-2 has-[:disabled]:opacity-50">
            <Paperclip aria-hidden className="size-4" />
            Фото
            <input
              className="sr-only"
              type="file"
              accept="image/*"
              disabled={busy}
              onChange={(event) => {
                const photo = event.target.files?.[0];
                event.target.value = '';
                if (!photo) return;
                const problem = validatePhoto(photo);
                if (problem) setError(problem);
                else edit(text, photo);
              }}
            />
          </label>
          <div role="group" aria-label="Эмодзи" className="flex gap-0.5">
            {emojis.map((emoji) => (
              <Button
                key={emoji}
                variant="ghost"
                size="sm"
                disabled={busy || text.length + emoji.length > 2000}
                className="px-2"
                aria-label={`Добавить ${emoji}`}
                onClick={() => edit(text + emoji)}
              >
                {emoji}
              </Button>
            ))}
          </div>
          <Button
            type="submit"
            className="sm:ml-auto"
            icon={<Send aria-hidden className="size-4" />}
            loading={busy}
            disabled={!text.trim() && !file}
          >
            Отправить
          </Button>
        </div>
      </form>
    </section>
  );
}

function ChatWorkspace({ trainer }: { trainer: boolean }) {
  const { clientId } = useParams();
  const list = useGetConversationsQuery(undefined, polling);
  const selected = trainer
    ? list.currentData?.find((item) => item.clientId === clientId)
    : list.currentData?.[0];

  return (
    <div className="max-w-6xl space-y-5">
      <header className="editorial-header">
        <h1 className="editorial-title">{trainer ? 'Сообщения' : 'Чат с тренером'}</h1>
      </header>
      {list.isError ? (
        <QueryError
          title="Не удалось загрузить переписки"
          error={list.error}
          retry={() => void list.refetch()}
        />
      ) : !list.currentData ? (
        <p role="status" className="text-ink-muted">
          Загружаем переписки…
        </p>
      ) : (
        <div className={cn('grid min-w-0 gap-5', trainer && 'lg:grid-cols-[230px_minmax(0,1fr)]')}>
          {trainer && (!selected || !clientId) && (
            <ul
              aria-label="Клиенты для переписки"
              className="editorial-panel self-start divide-y divide-line overflow-hidden"
            >
              {list.currentData.map((item) => (
                <li key={item.clientId}>
                  <Link
                    to={paths.adminChat(item.clientId)}
                    className="block px-4 py-3 hover:bg-surface-muted"
                  >
                    <span className="flex items-center justify-between gap-2 break-words font-semibold">
                      {item.name}
                      {item.unread > 0 && (
                        <Badge tone="accent">
                          <span className="sr-only">Непрочитанных: </span>
                          <span>{item.unread}</span>
                        </Badge>
                      )}
                    </span>
                    {item.lastMessage && (
                      <p className="mt-1 truncate text-sm text-ink-muted">
                        {item.lastMessage.text || 'Фото'}
                      </p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {selected ? (
            <div className="min-w-0 space-y-3 lg:col-span-full">
              {trainer && (
                <Link
                  to={trainerChatList}
                  className="text-sm font-semibold text-accent-text hover:underline"
                >
                  Все переписки
                </Link>
              )}
              <Thread key={selected.clientId} conversation={selected} />
            </div>
          ) : (
            <p className="flex items-center gap-2 self-start rounded-panel border border-line bg-surface p-5 text-ink-muted">
              <MessageCircle aria-hidden className="size-5 shrink-0" />
              {trainer && list.currentData.length
                ? 'Выберите клиента, чтобы открыть переписку.'
                : 'Собеседников пока нет.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export const ClientChatPage = () => <ChatWorkspace trainer={false} />;
export const TrainerChatPage = () => <ChatWorkspace trainer />;
