import { makeStore } from './store';

describe('makeStore', () => {
  it('создаёт store с редьюсером RTK Query', () => {
    const store = makeStore();
    expect(store.getState()).toHaveProperty('api');
  });

  it('создаёт независимые экземпляры', () => {
    expect(makeStore()).not.toBe(makeStore());
  });
});
