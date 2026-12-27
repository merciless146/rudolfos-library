# Your fleet carrier flies a route of several jumps by itself, and the powers notice it arrive

The carriers plan, Part 4, item 2 ("Several jumps make a route, one at a time") and item 5 (the power's notice on arrival);
track C.

- **"Move carrier here" now works for a star farther than one jump.** The carrier finds its own stops, each within 40 pc of
  the last, never on a front or anywhere else it may not park, up to sixteen jumps. You are told how many jumps, how far, the
  Fuel for all of it, and the hour it will be there. (It used to say "Send it there in stages".)
- It flies the route one jump at a time, as before: ten hours making ready, the jump, five hours' rest, then the next by
  itself. At each stop it parks by the star; at the end, by the world it would have parked by.
- The Fuel for the whole route must be in its hold when you give the order. It is set aside jump by jump; if the next jump
  cannot be made when its turn comes (the Fuel taken out, a front come), the route ends where the carrier is and you are told.
- **The star map draws the route:** the stops joined in turn from the carrier's mark, a hollow diamond at the end. The same
  button on the end star, or "Withdraw the order" on the carrier's screen, gives the whole route up, also between two jumps.
- Aboard, you are carried from stop to stop; its screen says the jump in hand, how many follow and where the route ends.
- **The power's notice.** When your carrier has jumped into a great power's space, that power says so: a welcome from a
  friendly one, a note from a neutral one, a warning that it is watched from an unfriendly one. A power you are Hostile to
  fines the carrier 50,000 SU in its own coin on each arrival, owed at its ports as a bounty is. Nothing in space no power
  holds, nor in the Rift; a move within a system is no arrival.

Tests: `rifthelm_carrierroute_t.js` (19) and `rifthelm_carrierroute_browser_t.js` (11), new.
