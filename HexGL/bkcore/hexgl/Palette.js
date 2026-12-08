/*!
 * ACME palette (charte graphique interne v1.0 - 09/2026), 3D rendering side.
 * CSS counterpart: custom properties in css/multi.css (:root). Keep both in sync.
 */

var bkcore = bkcore || {};
bkcore.hexgl = bkcore.hexgl || {};

bkcore.hexgl.Palette = {
	black: 0x08090d,   // main background
	violet: 0x7628ff,  // brand accent
	blue: 0x315bff,    // digital accent
	cyan: 0x00c4e8,    // secondary accent
	white: 0xffffff,
	grey: 0xe6e8ee,    // secondary surfaces
	damage: 0x992020   // functional low-shield warning, intentionally outside the palette
};
