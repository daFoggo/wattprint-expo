# Switch and alerts polish (lane M, 2026-12-16)

Reported by the owner on the phone.

1. An empty alerts tab is untidy: two "add" actions and the "automatic anomaly" row floating mid-screen.
   - Empty tab: the header "+" is hidden (the body button is the action); the empty state fills the screen and
     the automatic row sits at the bottom.
2. Toggling one notification switch makes the others flash.
   - A save in flight never dims or drops other switches. Saves run one at a time; an earlier answer never
     undoes a later tap; a failure rolls back only its own field and always shows the snackbar.
   - Same rule for Wappi privacy rows and device on/off alert switches: a tap shows at once and queues.
3. The switch looks native, not like the design gallery.
   - `Switch` is drawn: 52x32 track, 24 thumb sliding 20, tokens primary/input/switch-thumb (primary-strong gave the thumb 1.94:1 in dark), 48 dp touch
     target when used alone, no animation under reduced motion.

Out of scope: other components, backend.
