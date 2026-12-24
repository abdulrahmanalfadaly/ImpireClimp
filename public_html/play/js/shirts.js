// The same six shirts in each look's own colours. A saved shirt changes shade with the look and keeps its place in the list.
const SETS = [['#ff5d47', '#ffc02e', '#22c58b', '#2e9bff', '#8b5cf6', '#ff7eb6'], ['#a8332e', '#d0952f', '#35694d', '#2f5c91', '#4a3f6b', '#d8d4cb']];
export const shirtFor = (color, shirts) => { for (const set of SETS) { const i = set.indexOf(color); if (i >= 0) return shirts[i]; } return color; };
