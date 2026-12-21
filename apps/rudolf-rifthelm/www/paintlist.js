/* ===== Rifthelm: the paints (0.9.59; docs/plan-rifthelm-paint.md) =====
   Made by tools/rifthelm-skins (paintspec.js, then paints.py): do not edit by hand.
   - areas: where each part lies on every paint's 512 px sheet (x, y, w, h as fractions of it, rows down): the light
     and dark plating and the trim repeat; the engine art and the insignia (with its own transparency) don't.
   - engineFrom: where the engines' art lies on a skin's atlas (x, y, w, h, rows down), which a painted ship's
     engines take from its paint's engine area instead (0.9.60).
   - paints: each paint: its id (its sheet, paints/<id>.js), name, kind (service: a great power's security forces';
     fleet: its other ships'; minor: a minor faction's; pirate; yard: neutral), faction, where it is sold (never, at
     its faction's ports, or at any shipyard), its price as a share of the hull's, and look: its light plating's mean
     colour (CIE Lab), for the tests. */
'use strict';
(function (root) {
const RiftPaintList = {
	areas: {"light": [0.015625, 0.015625, 0.71875, 0.34375], "dark": [0.015625, 0.390625, 0.71875, 0.34375], "trim": [0.015625, 0.765625, 0.71875, 0.09375], "engine": [0.015625, 0.890625, 0.09375, 0.09375], "insignia": [0.765625, 0.015625, 0.21875, 0.21875]},
	engineFrom: [0.166016, 0.003418, 0.016602, 0.01123],
	paints: [
		{"id": "service-major0", "name": "Nyarmos Hegemony service colours", "kind": "service", "faction": "major0", "sold": "never", "share": 0, "look": [61.7, -5.4, -14.8]},
		{"id": "fleet-major0", "name": "Nyarmos Hegemony fleet colours", "kind": "fleet", "faction": "major0", "sold": "faction", "share": 0.03, "look": [72.1, -4.7, -12.7]},
		{"id": "service-major1", "name": "Isharroias Republic service colours", "kind": "service", "faction": "major1", "sold": "never", "share": 0, "look": [30.9, -1.1, -9.8]},
		{"id": "fleet-major1", "name": "Isharroias Republic fleet colours", "kind": "fleet", "faction": "major1", "sold": "faction", "share": 0.03, "look": [43.7, 2.1, -6.3]},
		{"id": "service-major2", "name": "Voral Compact service colours", "kind": "service", "faction": "major2", "sold": "never", "share": 0, "look": [30.9, -1.1, -9.8]},
		{"id": "fleet-major2", "name": "Voral Compact fleet colours", "kind": "fleet", "faction": "major2", "sold": "faction", "share": 0.03, "look": [43.8, -0.9, -6.6]},
		{"id": "service-major3", "name": "Calarx Assembly service colours", "kind": "service", "faction": "major3", "sold": "never", "share": 0, "look": [62.3, -13.4, 30.4]},
		{"id": "fleet-major3", "name": "Calarx Assembly fleet colours", "kind": "fleet", "faction": "major3", "sold": "faction", "share": 0.03, "look": [73.0, -9.6, 29.9]},
		{"id": "service-major4", "name": "Calia Republic service colours", "kind": "service", "faction": "major4", "sold": "never", "share": 0, "look": [44.6, -20.6, 5.4]},
		{"id": "fleet-major4", "name": "Calia Republic fleet colours", "kind": "fleet", "faction": "major4", "sold": "faction", "share": 0.03, "look": [56.0, -16.3, 4.6]},
		{"id": "service-major5", "name": "Ishumquaiard Throne service colours", "kind": "service", "faction": "major5", "sold": "never", "share": 0, "look": [44.6, -20.5, 5.5]},
		{"id": "fleet-major5", "name": "Ishumquaiard Throne fleet colours", "kind": "fleet", "faction": "major5", "sold": "faction", "share": 0.03, "look": [56.1, -11.1, 9.1]},
		{"id": "service-major6", "name": "Kaak Compact service colours", "kind": "service", "faction": "major6", "sold": "never", "share": 0, "look": [61.0, -1.6, 13.5]},
		{"id": "fleet-major6", "name": "Kaak Compact fleet colours", "kind": "fleet", "faction": "major6", "sold": "faction", "share": 0.03, "look": [71.5, -1.2, 17.0]},
		{"id": "service-major7", "name": "Zeuth Theocracy service colours", "kind": "service", "faction": "major7", "sold": "never", "share": 0, "look": [31.9, 8.6, 6.7]},
		{"id": "fleet-major7", "name": "Zeuth Theocracy fleet colours", "kind": "fleet", "faction": "major7", "sold": "faction", "share": 0.03, "look": [45.1, 12.1, 9.9]},
		{"id": "service-major8", "name": "Halumtori Directorate service colours", "kind": "service", "faction": "major8", "sold": "never", "share": 0, "look": [30.9, -7.0, 1.0]},
		{"id": "fleet-major8", "name": "Halumtori Directorate fleet colours", "kind": "fleet", "faction": "major8", "sold": "faction", "share": 0.03, "look": [44.0, -0.1, 5.5]},
		{"id": "service-major9", "name": "Routoraetis Directorate service colours", "kind": "service", "faction": "major9", "sold": "never", "share": 0, "look": [61.3, 2.0, 29.5]},
		{"id": "fleet-major9", "name": "Routoraetis Directorate fleet colours", "kind": "fleet", "faction": "major9", "sold": "faction", "share": 0.03, "look": [71.8, 7.1, 39.7]},
		{"id": "service-major10", "name": "Roumx Collective service colours", "kind": "service", "faction": "major10", "sold": "never", "share": 0, "look": [43.2, 22.1, 21.1]},
		{"id": "fleet-major10", "name": "Roumx Collective fleet colours", "kind": "fleet", "faction": "major10", "sold": "faction", "share": 0.03, "look": [54.9, 20.0, 18.2]},
		{"id": "service-major11", "name": "Halal Directorate service colours", "kind": "service", "faction": "major11", "sold": "never", "share": 0, "look": [40.2, -2.6, -22.0]},
		{"id": "fleet-major11", "name": "Halal Directorate fleet colours", "kind": "fleet", "faction": "major11", "sold": "faction", "share": 0.03, "look": [52.1, -0.6, -15.8]},
		{"id": "minor-nomad0", "name": "Pelol Wanderers colours", "kind": "minor", "faction": "nomad0", "sold": "faction", "share": 0.025, "type": "nomad", "look": [57.5, 7.6, 25.1]},
		{"id": "minor-nomad1", "name": "Brearbreor Drift colours", "kind": "minor", "faction": "nomad1", "sold": "faction", "share": 0.025, "type": "nomad", "look": [53.7, 8.3, 26.5]},
		{"id": "minor-criminal0", "name": "Othis Syndicate colours", "kind": "minor", "faction": "criminal0", "sold": "faction", "share": 0.04, "type": "criminal", "look": [24.8, 0.0, -2.7]},
		{"id": "minor-criminal1", "name": "Kaumvorumos Cartel colours", "kind": "minor", "faction": "criminal1", "sold": "faction", "share": 0.04, "type": "criminal", "look": [21.9, 13.1, 4.0]},
		{"id": "minor-criminal2", "name": "Calenyatis Reavers colours", "kind": "minor", "faction": "criminal2", "sold": "faction", "share": 0.04, "type": "criminal", "look": [22.7, -5.9, 0.8]},
		{"id": "minor-criminal3", "name": "Toriaroumvin Knives colours", "kind": "minor", "faction": "criminal3", "sold": "faction", "share": 0.04, "type": "criminal", "look": [21.3, 10.1, -13.1]},
		{"id": "minor-prospector0", "name": "Nyiscaluml Guild colours", "kind": "minor", "faction": "prospector0", "sold": "faction", "share": 0.025, "type": "prospector", "look": [63.7, 23.3, 59.6]},
		{"id": "minor-prospector1", "name": "Calorcales Combine colours", "kind": "minor", "faction": "prospector1", "sold": "faction", "share": 0.025, "type": "prospector", "look": [76.4, -7.5, 70.7]},
		{"id": "minor-freeport0", "name": "Vorars Free Port colours", "kind": "minor", "faction": "freeport0", "sold": "faction", "share": 0.025, "type": "freeport", "look": [71.7, -5.3, -0.7]},
		{"id": "minor-freeport1", "name": "Calath Haven colours", "kind": "minor", "faction": "freeport1", "sold": "faction", "share": 0.025, "type": "freeport", "look": [69.3, -2.5, -11.3]},
		{"id": "minor-freeport2", "name": "Junumzeenlon Exchange colours", "kind": "minor", "faction": "freeport2", "sold": "faction", "share": 0.025, "type": "freeport", "look": [71.9, -4.7, 9.7]},
		{"id": "minor-freeport3", "name": "Astisjuniamos Freehold colours", "kind": "minor", "faction": "freeport3", "sold": "faction", "share": 0.025, "type": "freeport", "look": [71.2, -1.0, 3.9]},
		{"id": "pirate-0", "name": "Pirate black", "kind": "pirate", "faction": null, "sold": "never", "share": 0, "look": [16.8, 0.8, 0.2]},
		{"id": "pirate-1", "name": "Pirate rust", "kind": "pirate", "faction": null, "sold": "never", "share": 0, "look": [39.3, 10.5, 27.2]},
		{"id": "yard-white", "name": "Yard white", "kind": "yard", "faction": null, "sold": "any", "share": 0.02, "look": [90.5, -0.1, -1.1]},
		{"id": "yard-gunmetal", "name": "Gunmetal", "kind": "yard", "faction": null, "sold": "any", "share": 0.02, "look": [41.7, -0.6, -5.2]},
		{"id": "yard-survey", "name": "Survey orange", "kind": "yard", "faction": null, "sold": "any", "share": 0.02, "look": [65.1, 32.5, 49.0]},
		{"id": "yard-racing", "name": "Racing two-tone", "kind": "yard", "faction": null, "sold": "any", "share": 0.02, "look": [40.7, 14.3, -38.6]},
		{"id": "yard-hazard", "name": "Hazard yellow", "kind": "yard", "faction": null, "sold": "any", "share": 0.02, "look": [77.1, -4.6, 71.5]},
		{"id": "yard-matte", "name": "Matte black", "kind": "yard", "faction": null, "sold": "any", "share": 0.02, "look": [17.6, -0.0, -2.8]}
	]};
if (typeof module != 'undefined') module.exports = RiftPaintList; else root.RiftPaintList = RiftPaintList;
})(typeof window != 'undefined' ? window : this);
