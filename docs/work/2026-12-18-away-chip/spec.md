# Away rule on today's vs-usual note; dead /add-watch deviceId (lane M)

Goal: the now tab's "-84% vs usual" chip must not judge a day spent away.

## Requirements
1. Expo now tab: when away periods cover half or more of Vietnam midnight to now, show the neutral "Vắng nhà"
   badge instead of the vs-usual chip (same rule as the 24h stats card, `isMostlyAway`). Not for daily-only homes
   (they have no chip). A failed away read changes nothing.
2. Web dashboard (wattprint-nextjs) Overview bill tile has the same vs-usual sentence: same rule there.
3. Expo debt: the `deviceId` param on `/add-watch` has no caller (device alerts moved to `DeviceAlertOptions`).
   Remove the dead path, its tests and the debt entry. The home-level add flow must behave as before.
