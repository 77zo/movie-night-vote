import { test, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { initials, count } from '../src/utils/initials';
import { translateGenresList } from '../src/i18n';
import RequireAuth from '../src/components/RequireAuth';
import Providers from '../src/context/AppContext';
import Login from '../src/pages/LoginPage';
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
test('initials', () => {
  expect(initials('Sara Ali')).toBe('SA');
  expect(initials('')).toBe('?');
});
test('genres', () => expect(translateGenresList('Drama, Action', 'ar')).toEqual(['دراما', 'أكشن']));
test('Arabic plurals', () =>
  expect([1, 2, 3, 11].map((n) => count(n, 'ar'))).toEqual([
    '١ صوت',
    '٢ صوتان',
    '٣ أصوات',
    '١١ صوتًا',
  ]));
test('guard preserves invite', async () => {
  vi.stubGlobal('fetch', async () => Response.json(null));
  function Target() {
    return <p>{useLocation().state.from}</p>;
  }
  const view = render(
    <MemoryRouter initialEntries={['/room/AABB1122']}>
      <Providers>
        <Routes>
          <Route element={<RequireAuth />}>
            <Route path="room/:code" element={<p>private</p>} />
          </Route>
          <Route path="login" element={<Target />} />
        </Routes>
      </Providers>
    </MemoryRouter>,
  );
  expect(await view.findByText('/room/AABB1122')).toBeTruthy();
});
test('login reports rejected credentials', async () => {
  vi.stubGlobal('fetch', async (url) =>
    url.includes('login')
      ? Response.json({ error: 'Rejected' }, { status: 401 })
      : Response.json(null),
  );
  const view = render(
    <Providers>
      <Login />
    </Providers>,
  );
  await view.findByRole('heading', { level: 1 });
  fireEvent.submit(view.container.querySelector('form'));
  expect((await view.findByRole('alert')).textContent).toBe('Rejected');
});
