// Countdowns follow the real clock, in seconds since this was made. Counting frames would run slow on a weak phone, and stand still while the page is in the background.
export class Timed { born = performance.now(); get t() { return (performance.now() - this.born) / 1000; } }
