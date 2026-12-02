import { screen } from '@testing-library/react';
import { renderRoutes, signedInStore } from '@/test/render';
import { routes } from './routes';

describe('routes', () => {
  it('открывает оглавление прототипа', async () => {
    renderRoutes(routes, '/prototype');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Экраны FitnessConnect' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Карточка клиента/ })).toHaveAttribute(
      'href',
      '/admin/client/anna-sokolova',
    );
  });

  it('открывает клиентский чат и сохраняет старый адрес', async () => {
    const { router } = renderRoutes(routes, '/trainer', { store: await signedInStore('client') });
    expect(await screen.findByRole('heading', { name: 'Чат с тренером' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/me/trainer');
  });

  it('исправляет опечатку add-nutritoin редиректом', async () => {
    const { router } = renderRoutes(routes, '/admin/client/anna-sokolova/add-nutritoin', {
      store: await signedInStore('trainer'),
    });
    expect(
      await screen.findByRole('heading', { name: 'Назначение плана питания' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/client/anna-sokolova/add-nutrition');
  });

  it('перенаправляет клиента из кабинета тренера в свой кабинет', async () => {
    const { router } = renderRoutes(routes, '/admin', { store: await signedInStore('client') });
    expect(await screen.findByRole('heading', { name: 'Привет, Анна!' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('показывает 404 для неизвестного адреса со ссылкой на главную', async () => {
    renderRoutes(routes, '/no-such-page');
    expect(await screen.findByRole('heading', { name: 'Такой страницы нет' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'На главную' })).toHaveAttribute('href', '/');
  });
});
