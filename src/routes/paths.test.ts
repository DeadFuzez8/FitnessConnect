import { paths } from './paths';

describe('paths', () => {
  it('использует исправленный маршрут назначения питания', () => {
    expect(paths.adminAssignNutrition('c1')).toBe('/admin/client/c1/add-nutrition');
  });

  it('держит чат клиента под /me', () => {
    expect(paths.trainerChat).toBe('/me/trainer');
  });

  it('кодирует параметры в URL', () => {
    expect(paths.adminDayPlans('снижение веса', 'неделя 1')).toBe(
      '/admin/nutrition/%D1%81%D0%BD%D0%B8%D0%B6%D0%B5%D0%BD%D0%B8%D0%B5%20%D0%B2%D0%B5%D1%81%D0%B0/%D0%BD%D0%B5%D0%B4%D0%B5%D0%BB%D1%8F%201',
    );
  });

  it('содержит все 17 страниц ТЗ', () => {
    const { passwordReset, ...required } = paths;
    expect(Object.keys(required)).toHaveLength(17);
    expect(passwordReset).toBe('/login/reset');
  });
});
