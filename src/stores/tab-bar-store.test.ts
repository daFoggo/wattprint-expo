import { nextScroll, useTabBarStore } from './tab-bar-store';

const fresh = { collapsed: false, lastY: null };

afterEach(() => useTabBarStore.getState().expand());

test('the first offset after a reset is only recorded', () => {
  expect(nextScroll(fresh, 300)).toEqual({ collapsed: false, lastY: 300 });
});

test('scrolling down more than 12 dp collapses, up more than 12 dp expands', () => {
  const down = nextScroll({ collapsed: false, lastY: 100 }, 113);
  expect(down).toEqual({ collapsed: true, lastY: 113 });
  expect(nextScroll(down, 100)).toEqual({ collapsed: false, lastY: 100 });
});

test('small moves add up from the last recorded offset', () => {
  const state = { collapsed: false, lastY: 100 };
  const small = nextScroll(state, 105);
  expect(small).toBe(state);
  expect(nextScroll(small, 113)).toEqual({ collapsed: true, lastY: 113 });
});

test('the top zone and a negative overscroll offset expand', () => {
  expect(nextScroll({ collapsed: true, lastY: 200 }, 24)).toEqual({ collapsed: false, lastY: 24 });
  expect(nextScroll({ collapsed: true, lastY: 30 }, -40)).toEqual({ collapsed: false, lastY: -40 });
});

test('tab change resets: expand forgets the last offset', () => {
  const { scrolled } = useTabBarStore.getState();
  scrolled(500);
  scrolled(600);
  expect(useTabBarStore.getState().collapsed).toBe(true);
  useTabBarStore.getState().expand();
  expect(useTabBarStore.getState()).toMatchObject({ collapsed: false, lastY: null });
  scrolled(40); // the new tab's first offset is far from the old one: recorded only
  expect(useTabBarStore.getState()).toMatchObject({ collapsed: false, lastY: 40 });
});
