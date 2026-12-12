# Review

Budget mỗi task: R1 full (Opus) + tối đa 2 vòng scoped.

## F1 money

Base expo `6515f36`, web `e1797f9`. R1 trên expo `7faa8f0` (commit lỗi gộp nhầm file F2), web `4b0a837`. Commit F1 làm lại: `9934ce4`.

R1: must 2, should 2, minor 2. Web: không có phát hiện.

| # | Mức | Xử lý |
| --- | --- | --- |
| 1 | must | Commit gộp nhầm 5 file F2 do worker khác đã `git add`. Đã `reset --soft`, bỏ 5 file khỏi index, commit lại `9934ce4` chỉ gồm file F1. |
| 2 | must | `src/screens/stats/stats.test.tsx` còn kỳ vọng "Cuối kỳ". File thuộc F3; đã giao F3 sửa (worker F3, mục d). Ruling: test này nằm trong commit F3, không sửa ở F1 — tránh hai worker sửa cùng file — nếu sai: suite Thống kê đỏ giữa hai commit F1 và F3, không lên main vì chưa push. |
| 3 | should | `useBillingCycleRefresh` có test renderHook: hết kỳ thì invalidate 4 key; trong kỳ hoặc chưa có bill thì không. |
| 4 | should | Kẹp và quy đổi stepper chuyển vào `features/plan/math.ts` (`standbyCut`, `stepperToCut`) có test round-trip. |
| 5 | minor | `money/forecast.tsx`: đang refetch thì hiện `LoadingState` thay vì "không có dự báo". |
| 6 | minor | Khi sang kỳ cũng invalidate `billingKeys.past`. |
