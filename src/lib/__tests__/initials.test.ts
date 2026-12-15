import { initialsOf } from '@/lib/initials';

describe('initialsOf', () => {
  it('takes the first letters of the first and last words', () => {
    expect(initialsOf('Trần Đình')).toBe('TĐ');
    expect(initialsOf('Nguyễn Văn An')).toBe('NA');
  });

  it('uses up to two letters for a single word or email', () => {
    expect(initialsOf('Khách')).toBe('KH');
    expect(initialsOf('dinh@example.com')).toBe('DI');
  });

  it('falls back when input is empty or whitespace', () => {
    expect(initialsOf('   ', 'WP')).toBe('WP');
    expect(initialsOf(null, 'K')).toBe('K');
  });
});
