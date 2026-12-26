# The Drydock: where Large and X-Large ships dock in orbit

The owner, 2026-12-25: "Large and X-Large ships will be able to dock at a "Drydock", an orbital structure built as a separate but
complementary structure to an orbital port that is positionally locked at 1.5-2km away within the same instance. The entrance to the
drydock will face away from the starport in the opposite direction and entering it with a Large or X-Large ship will grant access to
the starport's services and contacts the same as docking with the starport itself. Autodock will send L/XL ships to the Drydock by
default and the entrances/exits will similarly be marked with the same kind of right-of-way traffic lights that are used for the
starport."

Before this, no X-Large hull and only some Large ones could pass any port's mouth, though the controller gave them pads.

- **Every space port has a drydock** (not the Precursor anchorages): a hall that does not turn, 1.75 km to the port's side, named
  for its port ("... Halo Drydock"). Its mouth, 560 m by 320 m, looks straight away from the port, so the two entrances' traffic
  never crosses. It takes every Large and X-Large hull (up to 1,000 m); capital ships still set down at a heavy landing field.
- **Docking there is docking at the port:** the same clearance (asked of the port, N), the same screens, services, contacts and
  storage. A ship whose hull does not pass the port's own mouth is cleared to "berth N in the drydock", the drydock becomes its
  navigation target, the **autopilot flies it there**, and it launches from there. Smaller ships dock at the port as before.
  The port's card tells a big ship "Too large for this entrance: dock at the Drydock".
- **Lights:** green and red at its mouth and the two rows of two-faced lane lights out from it, as a port's.
- It is solid, it is in the navigation list, cruise slows and ends for it as for a port, and it is inside the port's mass lock.
- The asteroid port's controller, which had no X-Large pad, now has two (its drydock's).

Not done: other ships (the traffic) still use the port's own mouth; the drydock has no ships of its own going in and out.

Tests: `rifthelm_drydock_t.js` (12) and `rifthelm_drydock_browser_t.js` (7), new.
