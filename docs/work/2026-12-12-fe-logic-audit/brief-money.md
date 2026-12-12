# Vùng: Tiền, Kế hoạch, giá theo thiết bị (đường tiền, mức rủi ro cao)

Đọc trước: brief-common.md cùng thư mục.

Báo cáo ghi vào: report-money.md

Phạm vi:
- Web: features/billing (forecast.ts, device-forecast.ts, tier-color.ts, queries, schemas), features/plan (math.ts, actions, queries), lib/price.ts, và logic đơn giá = amount_total / bill.kwh.
- App: src/features/billing, src/features/plan, src/lib/pricing.ts, phần tiền theo thiết bị/phòng trong src/features/devices.
- Chú ý: bậc giá và VAT, kỳ hoá đơn khi ngày chốt khác 1, dự báo cuối kỳ, làm tròn đồng, màu bậc, toán kế hoạch (mục tiêu, tiến độ, dừng), đơn vị kWh/đ. Lệch ở đây là MUST.
