// The name of the game in big square letters, for the terminal and for the dark look of the window.
const LETTERS = { E: '111 100 110 100 111', M: '10001 11011 10101 10001 10001', P: '111 101 111 100 100', I: '1 1 1 1 1', R: '110 101 110 101 101', C: '111 100 100 100 111', L: '100 100 100 100 111', B: '110 101 110 101 110', ' ': '0 0 0 0 0' };
// Five rows of true and false.
export const pixels = (text) => Array.from({ length: 5 }, (_, y) => [...text].flatMap((c, i) => [...(i ? [false] : []), ...[...LETTERS[c].split(' ')[y]].map((d) => d === '1')]));
