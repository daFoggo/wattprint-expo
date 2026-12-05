import { alertsSchema } from './schemas';

export const alerts = alertsSchema.parse({
  alerts: [
    {
      id: 'alert-water-heater',
      kind: 'anomaly',
      title: 'Bình nóng lạnh chạy lâu hơn thường lệ',
      at: '2026-12-05T11:40:00Z',
      deviceId: 'water-heater',
      seen: false,
      feedback: null,
    },
    {
      id: 'alert-tier',
      kind: 'tier',
      title: 'Dự kiến sang bậc 6 từ 11/12',
      at: '2026-12-05T08:00:00Z',
      deviceId: null,
      seen: false,
      feedback: null,
    },
    {
      id: 'alert-daily',
      kind: 'threshold',
      title: 'Đã vượt ngưỡng điện trong ngày',
      at: '2026-12-03T10:30:00Z',
      deviceId: null,
      seen: true,
      feedback: 'up',
    },
  ],
  watches: [
    { id: 'watch-daily', label: 'Điện dùng mỗi ngày', status: 'active', deviceId: null },
    {
      id: 'watch-bedroom-ac',
      label: 'Điều hòa phòng ngủ',
      status: 'active',
      deviceId: 'bedroom-ac',
    },
    { id: 'watch-washer', label: 'Máy giặt', status: 'broken', deviceId: 'washer' },
  ],
});

export const emptyAlerts = alertsSchema.parse({ alerts: [], watches: [] });
