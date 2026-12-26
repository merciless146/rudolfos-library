# The drydock has traffic control of its own

The owner, 2026-12-25: "Yes, the drydock has separate air-traffic control since the ships docking there are in different
weight-classes." And of small ships using it when the port is full: "No, it may be in proximity to the starport but it's a separate
structure." (docs/plan-rifthelm-drydock-sectors.md, Part 1.)

- **Two controllers.** A space port's own has its Small and Medium pads; its drydock's has the Large and X-Large berths, with its
  own queue, its own five minutes and its own arrivals and departures. Asking for clearance (N), a Large or X-Large ship is
  answered by the drydock ("... Halo Drydock: clearance granted, berth 3"), any other by the port.
- **Never the other's.** A Small or Medium ship is never sent to the drydock, however full the port: it queues at the port. A
  Large or X-Large ship is never given a pad at the port; where there is no drydock it is told so. (A Small ship may still take
  a Medium pad, a Large one an X-Large berth. Surface ports are as they were.)
- **Every Large and X-Large ship docks at the drydock**, by its class: before, a Large hull short enough for a big port's mouth
  still used the port.
- **The drydock's traffic** is the big ships': they fly in and out by the drydock's mouth, one at a time (hulls that long cannot
  pass each other in it), and no longer through the port's wall. The port's traffic is Small and Medium. The autopilot at the
  drydock gives way to the drydock's traffic, and says so in the drydock's name.

Tests: `rifthelm_traffic_t.js` (17, two new), `rifthelm_drydock_t.js` (13), `rifthelm_drydock_browser_t.js` (11, three new),
`rifthelm_lanes_browser_t.js` (its give-way checks moved to the drydock, with X-Large hulls).
