// How a player is shown. A role is given by the owner, so it is a coloured badge. A title is earned by playing, so it is gold words with a cup. A crew has its own colour as a dot.
import { esc, icon } from '../ui.js';

// Dark letters on light colours and white ones on dark colours, because the owner can pick any colour for a role.
const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2); return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.32; };
const CROWN = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 7.5l4.8 4L12 4.5l4.2 7 4.8-4-1.8 11.2H4.8z"/></svg>';
export const roleBadge = (r) => (r ? `<span class="role ${light(r[1]) ? 'lit' : ''}" style="--k:${esc(r[1])}">${r[0] === 'Owner' ? CROWN : icon('shield')}${esc(r[0])}</span>` : '');
export const titleText = (t) => (t ? `<span class="earned">${icon('trophy')}${esc(t)}</span>` : '');
export const crewText = (c) => (c ? `<span class="increw"><i style="background:${esc(c.color)}"></i>${esc(c.name)}</span>` : '');
// Whoever once reached the top keeps this for good. Whoever has no home yet is called homeless, until they take a room or buy a house.
export const goatTag = (p) => (p.top ? `<span class="role goat">${CROWN}The GOAT</span>` : '');
export const homeTag = (p) => (p.home === 'homeless' ? '<span class="role homeless">Homeless</span>' : '');
// Over the head: the badge, the name, and small under it what they earned and their crew.
export const nameTag = (p) => { const top = (p.wanted ? '<span class="role hunted">Wanted</span>' : '') + goatTag(p) + roleBadge(p.role) + homeTag(p); const low = titleText(p.title) + crewText(p.crew); return `${top ? `<div class="ranks">${top}</div>` : ''}<b>${esc(p.name)}</b>${low ? `<small>${low}</small>` : ''}`; };
