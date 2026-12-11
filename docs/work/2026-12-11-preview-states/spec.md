# Sample previews instead of "not enough data"

Lane M. Requested by the project owner on 2026-12-11: where data is not ready yet (peer comparison, the plan, and
every similar place), do not only say "chưa đủ thông tin"; show an illustration of what the feature will show once
the data is there, so the user can picture it.

## Design

- Shared `PreviewState` (`src/components/states/preview-state.tsx`): the reason (title and description, the
  existing strings) on top, then a row with a "Ví dụ" badge and "Khi đủ dữ liệu, bạn sẽ thấy như sau", then the
  real screen component rendered with sample data at 50% opacity. The sample is one accessibility element with
  the label "Ví dụ với số liệu mẫu, chưa phải số của nhà bạn", its children hidden from screen readers, and it
  takes no touches.
- Each screen renders the same component for real data and for the sample: the card is extracted into a component
  that takes its data as props, so the preview can never drift from the real UI.
- Sample values live next to the screen in a sample.ts file, plausible for a Vietnamese household (about 6–12 kWh a day,
  about 2,500–3,000 đ per kWh), constants only, never sent anywhere and never mixed into real data or caches.
- Genuinely empty lists (no notifications, no search results, no members, no Wappi history, no home) keep
  `EmptyState`: there is nothing to picture there.

## Spots

| Screen | State today | Sample shows |
| --- | --- | --- |
| Stats › peers | `tooSmallTitle`, `missingMeterTitle` | Peer card with `PeerScale` and the four rows |
| Stats › standby | `notEnoughDays` | Standby watts card with the 30-day bar chart |
| Stats › usage | `emptyTitle`, `emptyWeek` | The usage chart card |
| Stats › power | `power.emptyTitle` | The power chart card |
| Stats › rooms | `rooms.emptyTitle` | The room or device breakdown |
| Money › forecast card | `needSevenDays` | The forecast headline and range |
| Money › past bills | `noPastBills` | The past bills list |
| Plan | `plan.empty` / `noBasis` | Plan progress card |
| Devices | `devices.empty` | Device list with a few rows |

## Requirements

- R1 Each spot above renders `PreviewState` with the existing title/description and a sample built from the same
  component as the real view.
- R2 Real data never renders inside `PreviewState`; the sample never renders when real data exists.
- R3 The sample is one accessibility element with the sample label; nothing in it is pressable.
- R4 New strings in vi and en with the same keys.
- R5 Existing screen tests keep passing; each spot gets a test that its not-ready state shows `preview-sample`.

## Areas of concern

- A sample number could be mistaken for the user's own: the badge, the hint line, 50% opacity and the
  accessibility label must all be present.
- Extracting cards must not change the real view (tests on the real states stay as they are).
