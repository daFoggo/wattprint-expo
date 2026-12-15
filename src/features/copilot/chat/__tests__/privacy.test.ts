import { redactPersonal, redactPersonalData } from '@/features/copilot/chat/privacy';

test('redacts repeated contacts, lists unique kinds, and preserves the label preceding an account number', () => {
  expect(redactPersonalData('Email a@b.com and a@b.com, account number 123456', 'en')).toBe(
    'Email [email] and [email], account number [account number]',
  );
  expect(redactPersonal('Mail a@b.com or call 0912 345 678', 'vi')).toEqual({
    text: 'Mail [email] or call [số điện thoại]',
    found: ['email', 'phone'],
  });
});

test.each([
  'Gọi mình 0912 345 678',
  'Gọi mình +84 28 3822 1234',
  'Mail an.nguyen@gmail.com',
  'CCCD 001203004567',
  'CMND: 123456789',
  'STK 0011 0045 6789 tại VCB',
  'Thẻ 4111 1111 1111 1111',
])('detects personal data in %s', (question) => {
  expect(redactPersonal(question, 'en').found.length).toBeGreaterThan(0);
});

test.each([
  'Tháng này dùng 1.250.000 đ, 212,5 kWh, bậc 4 từ 201 đến 300 số.',
  'Hóa đơn 1234567890123 có đúng không?',
  'So sánh 19/11/2026 với 0 giờ hôm qua, công tơ 123456789.',
])('allows energy data in %s', (question) => {
  expect(redactPersonal(question, 'en').found).toEqual([]);
});
