# Mobbin research, group B (devices, chat, account) — 2026-12-08

Scope: 9 screens. Builds on mobbin-research.md (Mobbin notes, deleted 2026-12-08) and mobbin-finance.md (not repeated: Google Home tonal tiles, Oura contributor rows, Starlink power draw, Gentler Streak detail, WHOOP and Cash App chart-in-chat, Cleo itemised list, Sonos settings row, Octopus empty state).
All refs are iOS (the Mobbin tool only offers iOS and web). Link form: `mobbin.com/screens/<id>`.

---

## 1. Thiết bị (devices list)

**Sense anchor:** frames 14-15. Keep the flat row (icon, name, W + room), the yellow "on" dot, no card chrome. Drop the smart-plug toggles (app does not control devices). Replace the toggle slot with share/VND.
**Web content to cover:** icon, name, W now, share of home and VND, estimate marker, search, group by room.

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Room group header | [Google Home – Add favorites, "Living room" label](https://mobbin.com/screens/fcf32cb7-b99e-4e90-965b-8e30b0b1d4d6) ; [IKEA Home smart – Rooms/Products tabs](https://mobbin.com/screens/bb420d02-5360-4581-851c-23f3ff6cdb1d) | Plain small label above each group, no card per room. IKEA: one tab pair (Rooms / Products) as the group-by switch | Room photos (IKEA room picker), illustrations |
| Device row | [Google Health – Connections row](https://mobbin.com/screens/f3832f76-0026-46f7-9f30-d80b42c64783) ; [Muse – iPhone detail rows](https://mobbin.com/screens/6ee5d672-fe52-4c1d-9bb8-1ec340a66fc1) | One rounded container per group, hairline dividers, right-aligned value in grey | Battery/sync chips, big action buttons under the list |
| Right-hand metric pair | [Instagram – Time management rows](https://mobbin.com/screens/6892e8a6-67cb-4e74-aa62-73aeef07590b) ; [MacroFactor – data rows](https://mobbin.com/screens/4a2a61aa-cb4a-4135-8851-44046f9f3529) | Row = name left, bold value right, 1 small grey sub-line (share % or "~ ước tính") | Trailing status words ("Holding"); keep only an estimate marker (dotted ring or "~") |
| Search | [Slack – Members search](https://mobbin.com/screens/13436b7b-a76a-4912-9f88-e0983aa3158b) ; [ChatGPT – search results with highlight](https://mobbin.com/screens/bc9cf163-cafd-423b-917e-33fb054485f4) | Pill field at top of list, filters to rows live; matched text bold | Result-type tabs (All/Chats/Images) |
| Empty / no results | [Claude – project empty state](https://mobbin.com/screens/e520d59e-bde5-4367-ba54-57d6b7f006ff) | Round icon, one grey title, one grey line, no CTA | Floating "New chat" style button |

**Icons/style:** outline 1.5px icons in a 40px soft-tint square (Google Home favorites, Citi Bike settings use the same). Row height 56-64, group radius 20-24. No destructive styling on this screen.

---

## 2. Device detail and settings sheet

**Sense anchor:** frames 06-08 and 16-19 (hero icon, AVERAGE W + COST cards, USAGE bars, TIMELINE, About) and frame 20 (settings sheet: Details/Manage, switches, Merge, Report, Delete). Keep the order: hero, two cards, chart, timeline. Add forecast and anomalies below the timeline, collapsed by default.
**Web content to cover:** hero icon, stat cards, days chart, run log, 7-day forecast with range and tip and "add to plan", anomalies with feedback, watch switches, sheet (rename, merge, report).

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Hero + status line | [Google Health – Device page](https://mobbin.com/screens/f4578579-fbfa-4de1-96f1-b0e9ea1cace5) ; [Oura – Charging case details](https://mobbin.com/screens/5c682ab5-6e7f-4865-b07c-42563e21b74c) | Centered object, one status line ("Đang bật · 120 W"), nothing else above the fold | Location-permission banner, locate/reset actions |
| Stat cards | [Garmin – Shoes 2x2 stats](https://mobbin.com/screens/ae95aee8-2da3-4c87-9649-eb1c1f45c486) ; [stoic – Stats groups](https://mobbin.com/screens/00afb23e-3be8-47b5-aea8-48f6e800d270) | Big number, tiny caption; 2 hero cards then a quiet 2x2 grid for the rest (peak, month kWh, share, per year) | Group titles in caps for each cluster; progress bar |
| Days chart | [Instagram – Daily average bars](https://mobbin.com/screens/6892e8a6-67cb-4e74-aa62-73aeef07590b) | One bold number ("37m" style) above 7 bars, today in solid accent, others tint; weekday initials below | Underlined link copy under the number |
| Forecast with range | [Aave – Future projection bars](https://mobbin.com/screens/cd8d1f9c-bff8-4d2d-a63c-028664b83273) ; [Wealthfront – Projected net worth](https://mobbin.com/screens/37948ee2-09e6-4f1e-8ac9-a4ecf2966952) | Headline number first ("~ 14 kWh tuần tới"), range as a band behind the bars, one segmented control | Dark theme, edit-simulation bar, milestone pins |
| Tip + "Thêm vào kế hoạch" | [Thumbtack – summary + "Looks good"](https://mobbin.com/screens/fa8edad8-7481-496f-9b57-3503ebfed60e) | Icon + 1 line summary, single pill CTA | Illustration, long "how we use AI" link |
| Anomaly feedback | [Instagram – About this post sheet (Interested / Not interested)](https://mobbin.com/screens/7ee996f7-f555-424d-9674-0c0cbe289db0) ; [DoorDash – Disliked/Liked/Loved](https://mobbin.com/screens/c6c06969-b9bc-4e90-88c9-7d901a36dce9) ; [Medium – "fewer stories" undo sheet](https://mobbin.com/screens/d4793cee-8fdf-47d8-ba6e-94b7cefbc1e6) | Two icon rows "Hữu ích / Không phải bất thường" under each anomaly; after tap show toast with Undo | Star ratings, 3-level emoji |
| Watch switches | [Rainbow – per-kind switches with icons](https://mobbin.com/screens/3fc8d17d-b462-4abd-8660-e6bca4eb7cbf) | Icon + label + switch in one grouped card; level as a trailing grey value | Master "Allow" row |
| Settings sheet (rename, merge, report, delete) | [Slack – message actions sheet, red Delete at bottom](https://mobbin.com/screens/dbe56f0c-811b-4b85-b8ec-33dd0528d10b) ; [Instagram – effect sheet, red Report](https://mobbin.com/screens/21d27f9e-8d9f-4c0f-ba96-8f15226aaf01) ; [Crumbl – Rename inline sheet](https://mobbin.com/screens/ee6abf21-f11f-4fa2-8a65-bc08bca0b7cf) ; [Imprint – Report list with chevrons](https://mobbin.com/screens/af7c5fec-f207-4e14-9d10-b05346cacfc0) | Handle bar, 4-6 icon rows, one separator before the red row; rename as in-place field with Cancel/Save; report as 3 chevron reasons | Emoji reaction strip, header artwork |

**Icons/style:** icon rows 52px with 20px outline icons, red text + red icon only on the final destructive row (Oura "Remove device" is the closest device example). Prev/next device arrows live in the header as plain chevrons.

---

## 3. Wappi chat agent

**Sense anchor:** none (Sense has no chat). Borrow only the rounded chevron cards and uppercase eyebrow for the history list and widget cards.
**Web content to cover:** history, new chat, empty state with chips, consent, composer, privacy hold "Sửa / Gửi", message with sources / SQL disclosure / follow-ups / speak / share, inline chart and table widgets. Voice is suspended: do not draw a mic.

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Empty state with mascot | [Muse – Kit mascot in chat](https://mobbin.com/screens/b478b6cf-ec17-45f5-81d1-90fa34b87c70) ; [Claude – new chat, star mark](https://mobbin.com/screens/e4c51fae-e8b6-4e42-8a4c-23d1ec12b06a) ; [OpenTable – Concierge](https://mobbin.com/screens/b40a33ea-1ad0-44fe-be24-2000f89b4af3) | Mascot or mark centered in empty space, one greeting line, chips docked just above the composer (OpenTable) | Muse bottom tab bar inside chat, "Limit reached" banner |
| Suggestion chips | [DoorDash – Hi Alex chips + AI disclaimer](https://mobbin.com/screens/50355271-1076-45df-a1f9-deec4b86072e) ; [Venmo – outlined chips](https://mobbin.com/screens/c9fd30ac-7762-4c6c-aa0f-c34ff0c85c45) ; [Craft – suggestion list rows](https://mobbin.com/screens/83a6463b-f511-442e-9ad3-02ff5bac9722) | Grey pill chips, left-aligned wrap, 4 max, 1 line of grey disclaimer under greeting. Chips pre-fill the composer, do not send | Camera icons in chips, "Your prompts" section |
| Composer | [Claude – composer with +, model chip](https://mobbin.com/screens/e4c51fae-e8b6-4e42-8a4c-23d1ec12b06a) ; [Grok – Ask Anything composer](https://mobbin.com/screens/ffae3303-20cb-443f-8dcb-b9cad46a78cd) ; [Copilot – Message Copilot](https://mobbin.com/screens/f7046e88-81cf-4ca0-9e84-24bb5498832f) | Floating rounded rect, placeholder, round send button right (dark when active); optional left chip for detail level (Chi tiết AI) | Mic/voice button, model picker, "Expert" chip |
| Message bubbles | [Pi – bubbles, serif, no avatar](https://mobbin.com/screens/f3a4b4e8-1955-4d90-96e0-2de81ef91f47) ; [Grok – answer as plain text, pill user message](https://mobbin.com/screens/f3e94c18-3c19-4c46-8ec0-812c7d84aa9b) ; [Meta AI in Instagram – tinted user bubble](https://mobbin.com/screens/88097486-754f-4c33-8a66-3951993593a6) | User = tinted pill right; agent = plain text on page, no bubble. Less chrome than a chat app | Pi green footer, Meta reaction row |
| Thinking / steps | [Copilot – "Thinking… about 30 seconds"](https://mobbin.com/screens/f7046e88-81cf-4ca0-9e84-24bb5498832f) ; [Craft – collapsible "2 steps"](https://mobbin.com/screens/1d35b204-38ba-4727-9911-c4aee6c7264e) | Single grey line while working; collapsed step count can hold the SQL disclosure ("Xem truy vấn") | Long progress text |
| Inline chart/table widget | prior note: [Cash App – answer with bar chart](https://mobbin.com/screens/2d543e0f-4c65-44d5-8828-a35df58ba902) ; [Rover – answer then link cards](https://mobbin.com/screens/45e3d06e-9733-42bc-8b9e-d2007876ba1d) ; [Perplexity – PDF result card](https://mobbin.com/screens/f87751c7-b02e-47be-bb2d-d3ffad90e242) | Full-width rounded card inside the thread with eyebrow, 1 chart or 4-row table, "Mở rộng" chevron. Reuse dashboard chart parts | A second legend; nested scroll tables (cap at 5 rows + "Xem thêm") |
| Sources | [Perplexity – "10 sources" row + inline source chips](https://mobbin.com/screens/fe1aa2bb-e46b-45b2-ac6f-e2cb4916cbf1) ; [Instagram – Sources link](https://mobbin.com/screens/88097486-754f-4c33-8a66-3951993593a6) ; [Rover – source cards with domain](https://mobbin.com/screens/45e3d06e-9733-42bc-8b9e-d2007876ba1d) | One "Nguồn · 3" row with stacked avatars that opens a sheet; for WattPrint sources are data tables, show as small mono chips | Per-sentence citation chips (too noisy on a phone) |
| Follow-ups | [Perplexity – ↳ follow-up list](https://mobbin.com/screens/fe1aa2bb-e46b-45b2-ac6f-e2cb4916cbf1) ; [TikTok Tako – outlined follow-up chips with arrow](https://mobbin.com/screens/ccfbc6dd-339b-4a90-b5e3-3f2c83020f04) ; [Klook – Try these out + Refresh ideas](https://mobbin.com/screens/a20cb62a-4cef-4d32-96b4-1ba272cff7ce) | 3 one-line outlined rows or pills under the last answer only; arrow at the end | Refresh button, "Was this helpful" purple card |
| Action row (speak, share, copy, feedback) | [Claude – icon row under answer](https://mobbin.com/screens/ed3e4d7f-e3e5-44e8-a0ad-649a958ce5fa) ; [Grok – icon row + 2/2 pager](https://mobbin.com/screens/ffae3303-20cb-443f-8dcb-b9cad46a78cd) ; [TikTok – thumbs + share](https://mobbin.com/screens/ccfbc6dd-339b-4a90-b5e3-3f2c83020f04) | 4 tiny 18px outline icons, left-aligned, only under the last message; "AI có thể sai" caption beside | Retry, pager |
| History list | [ChatGPT – chat list with search + New chat pill](https://mobbin.com/screens/b0f251c5-cf1e-4551-a63c-5a574672b227) ; [ChatGPT – drawer with Pinned/Recents](https://mobbin.com/screens/bd97b35c-d52b-43e0-b59e-33ad6040c8cf) ; [Venmo – "Show recent conversations" menu](https://mobbin.com/screens/c9fd30ac-7762-4c6c-aa0f-c34ff0c85c45) | Full screen (not drawer, tab is centre of nav): grouped Hôm nay / Tuần này, title + 1 grey line, bottom pill search + New chat | Projects, Library, Images, Scheduled |
| Private / no-history mode | [Grok – Private Chat empty state](https://mobbin.com/screens/f45e0722-a1e1-4327-ae23-460cebb21d81) | Pattern for the "AI detail level = none" state: ghost icon + 2 lines | Dark composer |
| Consent before sending data | [Avec – "Avec and AI" sheet](https://mobbin.com/screens/51f4924f-0846-4c18-bed7-1ae28d883a97) ; [Translate – Share/Not Now](https://mobbin.com/screens/9b28ebff-2705-4eb3-bc9b-51df08fb4af8) ; [ASOS – I agree & continue / Cancel](https://mobbin.com/screens/56072f90-7edd-45b9-927e-0ef804365dcd) ; [YouTube – AI features Back/Continue dialog](https://mobbin.com/screens/f7b37979-69f4-4d89-823c-4d067621ef6c) | First send only: bottom sheet, icon, 3 bullets (what, to whom, not trained), primary + quiet secondary, link to Privacy. Privacy hold "Sửa / Gửi" = same sheet shown with the exact text to be sent | Terms toggles (stoic), full-screen blur (ASOS), long bullets (Avec) |

**Icons/style:** keep chat surface near-white with no gradient; mascot is the only colour. Chips 36px high, radius full. Copy: greeting + chips only, no feature list.

---

## 4. Account profile

**Sense anchor:** frame 21 top block (avatar/name/email on the Settings root). Keep the grouped-card rows and quiet header.
**Web content to cover:** name, email, edit, sign out, security links (password, 2FA, sessions), theme, language, delete account.

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Identity block | [Grok Bot (Cursor) – Account sheet](https://mobbin.com/screens/7ed0fd81-e883-4b70-bf04-c77b7a0a264f) ; [Sesame – Account](https://mobbin.com/screens/d0547566-53d6-4953-9ee7-5ef6944f7b33) | Initials avatar + name + grey email in one card; "Sửa" as a row below or pencil on avatar | Usage meter row |
| Edit | [Slack – Edit profile (email locked)](https://mobbin.com/screens/8d49e429-18ce-4c8b-9f2c-4002ddc9f19e) | Sheet with X and Save; email field greyed with lock | Pronunciation, phone |
| Security links | [Opal – My Account rows](https://mobbin.com/screens/d5e4b0a7-4221-461a-b7b1-3f1ead469c61) ; [Aave – Login & Security](https://mobbin.com/screens/a62a4a59-cdbf-4027-ba9e-973648ede9e5) | 3 rows (Mật khẩu, 2FA, Phiên đăng nhập) icon + chevron in one card | Setup CTAs ("Set Up") |
| Theme / language | [GitHub – Appearance list with check](https://mobbin.com/screens/c90437ac-f75d-49a2-9dd1-e62aa45b78a1) ; [Lightyear – App theme sheet with previews](https://mobbin.com/screens/e9952e8e-09bf-4282-888b-0006171dbac5) ; [Garmin – Language list with check](https://mobbin.com/screens/2ae6014c-f4d4-4e16-a395-0061b0cfb4f3) | Row shows current value; tap opens sheet with 3 radio rows (Tự động / Sáng / Tối); language = 2 rows | Phone-preview thumbnails, long language lists |
| Sign out | [Waymo – Sign out confirm sheet](https://mobbin.com/screens/b05daab5-2fd1-41ee-936f-5470b6348cf6) ; [Sesame – outlined Sign out](https://mobbin.com/screens/d0547566-53d6-4953-9ee7-5ef6944f7b33) | Full-width outlined button; confirm in bottom sheet with red label + Cancel | Alert dialog |
| Delete account | [Grok Bot – red row with trash and 1-line caption](https://mobbin.com/screens/7ed0fd81-e883-4b70-bf04-c77b7a0a264f) ; [Dott – type "Delete" sheet](https://mobbin.com/screens/51dc7c5a-bf45-4d4a-9a68-93ba286b4d7e) ; [Partiful – type DELETE with keyboard](https://mobbin.com/screens/6bc325bd-a22c-4d0c-bebd-a30ce0565688) | Separate card at the very bottom, red icon + label, grey caption "Không thể hoàn tác"; confirm sheet with typed word and red button | Tinted red wide button (Opal), plain alert (Brick, Cal AI) |

**Icons/style:** rows 52-56px, 20px outline icons. Destructive = red text and icon on white card, never filled red until the final confirm sheet.

---

## 5. Settings root

**Sense anchor:** frame 21 (grouped list with icons and section headers) and 22 (status sub-lines). Keep both; add the web groups: Nhà, Thành viên, Thông tin điện, Thông báo, Quyền riêng tư, Giao diện, Giới thiệu.
**Web content to cover:** grouped list (home, members, electricity info / billing cycle, notifications, privacy, appearance, about).

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Group + header | [Avec – App Preferences cards](https://mobbin.com/screens/12c7ba41-39b2-4d01-88c1-52e31dc63ac4) ; [Slack – Preferences with 1-line sub-labels](https://mobbin.com/screens/86035426-4c4a-4c49-a564-4a16c173dc4a) | Small caps-free grey header, white rounded group, title + one grey sub-line ("Ngày 5 hàng tháng") | Switches on the root (move to sub-screens) |
| Coloured icon chips | [Rainbow – Settings coloured icon chips](https://mobbin.com/screens/5f66e434-6533-4f12-a43c-9661bb1ee334) | Optional: 28px tint squares per group colour, not per row | Emoji icons in the second block |
| Value + chevron | [Citi Bike – Home / Security center rows](https://mobbin.com/screens/46024be8-2dcc-4aad-859c-5cb4719ff385) ; [Rainbow – Theme "System", Language "English"](https://mobbin.com/screens/5f66e434-6533-4f12-a43c-9661bb1ee334) | Value right in grey for Giao diện, Ngôn ngữ, Chu kỳ; chevron elsewhere | Trial/upsell row |
| Footer | [Rainbow – version text under list](https://mobbin.com/screens/5f66e434-6533-4f12-a43c-9661bb1ee334) | Version in tiny grey centred | Share/Review/Follow rows |

**Icons/style:** outline icons, row 52px, section gap 24px. Out-of-card "Đăng xuất" at the bottom as plain text (Citi Bike "Log out").

---

## 6. Home and members

**Sense anchor:** frame 23 (My Home sheet with X / check, labelled selects). Keep the X + check header and labelled select rows; use frame 22 grouping for the members list.
**Web content to cover:** home form (name, type, area, occupants, bill cycle day, province), invite code, member access level, join with code.

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Form sheet header | [Apple Maps – Details sheet, X and blue check](https://mobbin.com/screens/062e8dee-706f-4520-8dc8-e55806f827fe) | X left, round check right, labelled grouped fields; saves without a bottom button | Map backdrop |
| Select rows | [Apple Maps – Type list with check](https://mobbin.com/screens/062e8dee-706f-4520-8dc8-e55806f827fe) ; [Wolt – personal label tiles](https://mobbin.com/screens/a2f88df0-6dad-41ae-9888-2fb53dd88ee0) | Home type as 3 tile choices (căn hộ / nhà phố / biệt thự); others as value-chevron rows opening a picker | Dropdown inside a card (Wolt apartment) |
| Number fields (area, occupants) | [DoorDash – Address details chips](https://mobbin.com/screens/6f9f3dfe-3af9-4a8f-b00f-6c64f1993fd8) | Chips for occupants (1-2, 3-4, 5+); plain numeric field for m2 | Free-text instruction box |
| Invite code | [Flo – Share your pairing code](https://mobbin.com/screens/ade2efb3-8757-483b-ae1d-220438bd10ad) ; [Partiful – Copy link row](https://mobbin.com/screens/c8794bd3-f658-4a3c-8d4f-fe082e993c32) ; [Mindtrip – Share invite link](https://mobbin.com/screens/bc7de208-2563-48dd-acfa-e0cd589c235c) | Big code in a grey block, one "Chia sẻ mã" pill, tiny trust note; regenerate as a quiet text link | QR (talabat), gradient logo |
| Member row + access level | [Savee – Collaborators, role popover (Admin/Editor/Viewer, Remove)](https://mobbin.com/screens/763c9eb1-34ab-4926-bef7-210ab30445d4) ; [Instagram – People with ··· menu](https://mobbin.com/screens/4ad60876-b969-4dec-a7da-efb79f33f25c) ; [Insight Timer – action sheet with red Remove](https://mobbin.com/screens/ecef02e8-a609-4aa6-b66b-a0b91e4a9f16) | Row: avatar, name, grey role at right with chevron; tap opens small menu with check on current role and red "Xóa" last; owner shown as "Chủ nhà" label | Pending section, Block/Restrict items, big Message button |
| Join with code | [Places – "Have an invite? Enter code"](https://mobbin.com/screens/ebf4726c-e37e-461d-9d05-ab63278f5ad9) ; [Hinge – 6 pills + numeric keypad](https://mobbin.com/screens/1903a501-442d-4e35-8738-df7671f04cb5) ; [Discord – Join with invite link](https://mobbin.com/screens/f71c99bd-aa7a-45bc-bbbf-8b26ee4e1932) | Join = 6-cell code entry with auto-advance, one grey help line; entry point as "Có mã mời?" row on empty home | Student hub secondary button, resend timer |
| Leave home | [Insight Timer – red Remove from Group](https://mobbin.com/screens/ecef02e8-a609-4aa6-b66b-a0b91e4a9f16) | Red row at the bottom of members for non-owners | — |

**Icons/style:** members use initials avatars (Mindtrip), roles as plain text not coloured badges. Destructive: red text only.

---

## 7. Notifications

**Sense anchor:** frame 20 (notification switches on the device sheet) and 24 (Show cost switch). Keep: icon-less label + switch rows with a grey explanation line.
**Web content to cover:** email permission, per-kind switches.

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Kind switches with sub-lines | [Wealthfront – switch rows with sub-lines](https://mobbin.com/screens/0cbb6192-4d60-4c95-aff0-fcaf7f5164ba) ; [Shopify – Critical alerts with sub-line](https://mobbin.com/screens/769bf1fa-74c9-45d5-a70f-9b0c7d24bd73) ; [Venmo – sectioned switches](https://mobbin.com/screens/c9e32778-c869-4879-8982-878356e69632) | Group by intent (Cảnh báo / Gợi ý / Tổng kết), label + 1 grey line, switch right; ~6 rows | "Allow all" links, tick-in-thumb switches |
| Icon + switch | [Rainbow – Sent/Received switches with icons](https://mobbin.com/screens/3fc8d17d-b462-4abd-8660-e6bca4eb7cbf) | Optional small coloured icon per kind (bill, anomaly, plan) | Master "Allow Notifications" at top |
| Permission/channel block | [Fresha – Appointment vs Marketing channels](https://mobbin.com/screens/fda7f9f7-3b82-413d-ac4b-0a98251a657a) ; [ASOS – Select all + info banner](https://mobbin.com/screens/b11bdbb7-9cbc-4b80-bca7-a75783170812) | Email permission as one top row with state ("Đã cho phép / Bật") that deep-links; no marketing group | Opt-out copy, bottom nav |

**Icons/style:** switches iOS-like green or brand emerald; track 51x31. Row 56-64 with sub-line.

---

## 8. Privacy

**Sense anchor:** none directly; use frame 21 groups. This is the screen where text is justified, but keep each block to a title + one line.
**Web content to cover:** what is sent outside and to whom, AI detail level, retention, export, erase history (before date / all), delete data, how AI handles data.

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Reassurance header | [Muse – Data controls header card](https://mobbin.com/screens/a3996e8b-f0fa-4320-8beb-56b7b4da5ccb) | Shield icon + one line + "Tìm hiểu thêm" link | Marketing tone |
| "What goes where" list | [Google Calendar – Data & privacy](https://mobbin.com/screens/9a904cb8-bca2-4314-a1f9-de4062a367e0) ; [Shopify – Data storage hosting location](https://mobbin.com/screens/3c520aff-af73-444b-b24c-b553dea6d8db) | Rows: icon, "Dữ liệu gửi đi", chip of destination (Qdrant, Google, LLM), tap for detail; hosting region as a single row with flag | Service-icon strip |
| AI detail level | [Lightyear – 3-card theme picker](https://mobbin.com/screens/e9952e8e-09bf-4282-888b-0006171dbac5) ; [Joi – Regular/Mono/Minimal tiles](https://mobbin.com/screens/41961fb1-776b-4dc1-9bdb-8544fe5c02c7) | 3 tiles (Không / Tóm tắt / Chi tiết) with tiny preview, selected = outlined; one caption below | Extra toggles under the tiles |
| Retention | [stoic – Storage / Import & Export rows](https://mobbin.com/screens/93bfce51-edf4-4ec2-9155-dccc2211d2da) | Value-chevron row ("Giữ 12 tháng") opening a 3-choice sheet | Face ID row |
| Export | [Muse – Download your agent data](https://mobbin.com/screens/a3996e8b-f0fa-4320-8beb-56b7b4da5ccb) ; [Google Calendar – Download your data](https://mobbin.com/screens/9a904cb8-bca2-4314-a1f9-de4062a367e0) | Normal row with download icon, result arrives as notification | Embedded external-link arrow |
| Erase history / delete data | [Muse – red "Reset Kit" + grey consequence line](https://mobbin.com/screens/a3996e8b-f0fa-4320-8beb-56b7b4da5ccb) ; [Starbucks – "Delete account" card with Open request](https://mobbin.com/screens/01d0a472-67bb-48de-a712-0f9b505ce992) ; [Atoms – permanent delete sheet](https://mobbin.com/screens/8cd2db8e-8735-40ca-82be-828bdea73cf5) ; [Phantom – Reset app sheet](https://mobbin.com/screens/329c0d86-da3d-49a1-8716-e34b38f1a789) | Danger zone as its own card at the bottom: red label, grey consequence line. Erase: date choice then sheet with trash icon, red "Xóa vĩnh viễn", Cancel | Full red tinted card, dark Phantom styling |

**Icons/style:** neutral grey icons; red is only used in the danger card. Sheet buttons 52px, primary red only on final confirm.

---

## 9. Sign-in and demo

**Sense anchor:** none (Sense frames start after login). Use the dashboard's tone: logo, one line, buttons.
**Web content to cover:** Google, email, demo picker of seeded homes with "Chỉ đọc" badge.

| Component | Mobbin refs | Take | Skip |
|---|---|---|---|
| Sign-in sheet | [ChatGPT – Log in or sign up](https://mobbin.com/screens/a7612b0e-eed6-4d9b-97dc-6f21dc8094c7) ; [On – Log in or create account](https://mobbin.com/screens/f87f11be-abfc-48d9-b9be-8cbe44a872d6) | Logo, one headline, Google button first (outlined, brand glyph), "hoặc", email field + Continue, one legal line | Apple/phone buttons, Facebook (Expedia) |
| Demo entry | [Places – "Have an invite?" with Skip](https://mobbin.com/screens/ebf4726c-e37e-461d-9d05-ab63278f5ad9) | Quiet outlined "Xem thử bản demo" below the legal line | Hero card art |
| Demo picker (home list) | [DoorDash – Choose an account sheet](https://mobbin.com/screens/ff19e2b2-7a22-41ba-abd9-53ce73b7cc2c) ; [WhatsApp – account sheet with check](https://mobbin.com/screens/1b02dff9-2386-4eac-910e-f103fbf1ec7b) ; [Instagram – Select profile](https://mobbin.com/screens/96cc4868-7b64-47c1-aac2-5d43813a683f) | Sheet or list: row = initials avatar, home name, grey "Hà Nội · 4 người", chevron; "Chỉ đọc" as a small pill at right | "Use a different account", Switch button |
| Switch home later | [Avec – Accounts popover with Add account](https://mobbin.com/screens/267afbc1-dd90-4411-bf7a-963881474236) ; [YouTube Music – Accounts list](https://mobbin.com/screens/fca9303b-3912-4982-9c4f-b5fcd2e71847) | Avatar-tap sheet listing homes with check and "Tham gia bằng mã" last | "Edit accounts" |

**Icons/style:** buttons 52px, full radius or 16; no illustration. Read-only badge: neutral grey pill with a lock glyph, not amber.

---

## Cross-screen patterns

- One grouped white rounded card per cluster, hairline dividers, row 52-64px, small grey sub-line instead of a paragraph (Avec, Slack, Citi Bike).
- Value on the right in grey, chevron only if it navigates; switches only on notification-type rows (Rainbow, Wealthfront).
- Every picker is a bottom sheet with 2-4 radio rows (GitHub, Lightyear); no full pages for short choices.
- Destructive: red text and red icon only, always last, always separated, grey one-line consequence; fill red only on the confirm sheet button (Grok Bot, Muse, Atoms).
- Typed-word confirm only for account deletion; erase-history and leave-home use a plain two-button sheet (Dott, Atoms).
- AI surfaces: tinted user pill, assistant text without a bubble, chips only above empty composer and under the last answer, tiny action row only on the last message (Claude, Grok, TikTok).
- Consent shown once as a sheet with 3 bullets and primary + quiet secondary; same sheet doubles as the "Sửa / Gửi" hold (Avec, Translate, ASOS).
- Feedback is two icons and an Undo toast, not a card (Instagram, Medium).

## Open questions

1. Mobbin returned iOS only; should Android-native (Material 3 switch/sheet/list) look be checked on another source before locking switch and sheet styles?
2. Do we show a visible "~ ước tính" marker as text or a dotted ring on the device row? No Mobbin ref shows an estimate marker.
3. Wappi history: full screen from a header icon or a slide-over like ChatGPT? The centre tab suggests full screen; confirm.
4. Is the 6-cell code entry right for invite codes, or are codes alphanumeric (Flo-style block with paste)?
5. Should "Chỉ đọc" demo homes hide Sửa/Mời/Xóa entirely, or show them disabled with a lock?
