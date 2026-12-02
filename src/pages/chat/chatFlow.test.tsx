import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { paths, trainerChatList } from '@/routes/paths';
import { routes } from '@/routes/routes';
import { ACCOUNTS, call, loginAs } from '@/test/api-client';
import { testDb, testTextStore } from '@/test/mock-api';
import { renderRoutes, signedInStore } from '@/test/render';

jest.setTimeout(25_000);

it('сохраняет переписку с фото, считает непрочитанные и ограничивает доступ участниками', async () => {
  const user = userEvent.setup();
  const clientId = 'anna-sokolova';
  const client = renderRoutes(routes, paths.trainerChat, { store: await signedInStore('client') });
  const input = await screen.findByLabelText('Сообщение');
  const send = screen.getByRole('button', { name: 'Отправить' });
  expect(send).toBeDisabled();
  await user.type(input, 'Здравствуйте!');
  await user.click(screen.getByRole('button', { name: 'Добавить 🙂' }));
  const photo = new File([new Uint8Array([1, 2, 3])], 'chat.png', { type: 'image/png' });
  await user.upload(screen.getByLabelText('Фото'), photo);
  testTextStore().write(
    'fitnessconnect:mock-faults',
    JSON.stringify([{ method: 'POST', path: '/chat/', status: 500 }]),
  );
  await user.click(send);
  expect(await screen.findByText('Демо-сервер вернул ошибку по настройке')).toBeVisible();
  expect(input).toHaveValue('Здравствуйте!🙂');
  const db = await testDb();
  expect(db.data.photos).toHaveLength(1);
  testTextStore().remove('fitnessconnect:mock-faults');
  await user.click(send);
  expect(await screen.findByText('Здравствуйте!🙂')).toBeVisible();
  expect(db.data.photos).toHaveLength(1);
  client.unmount();

  const trainer = renderRoutes(routes, trainerChatList, { store: await signedInStore('trainer') });
  const contact = await screen.findByRole('link', { name: /Анна Соколова/ });
  expect(contact).toHaveTextContent('1');
  await user.click(contact);
  const messages = await screen.findByRole('list', { name: 'Сообщения' });
  expect(within(messages).getByText('Здравствуйте!🙂')).toBeVisible();
  expect(await screen.findByAltText('Фото в сообщении')).toBeVisible();
  await waitFor(() => expect(db.data.messages[0]?.readAt).toEqual(expect.any(String)));
  await user.type(screen.getByLabelText('Сообщение'), 'Добрый день!');
  await user.click(screen.getByRole('button', { name: 'Отправить' }));
  expect(await screen.findByText('Добрый день!')).toBeVisible();
  trainer.unmount();

  const other = await loginAs(ACCOUNTS.dmitry);
  expect((await call('GET', `/chat/${clientId}`, { token: other })).status).toBe(403);
  expect(
    (await call('GET', `/photos/${db.data.messages[0]?.photoId ?? ''}`, { token: other })).status,
  ).toBe(404);
  renderRoutes(routes, paths.trainerChat, { store: await signedInStore('client') });
  expect(await screen.findByText('Добрый день!')).toBeVisible();
  expect(screen.getByText(/Прочитано/)).toBeVisible();
});
