'use strict';

// Reads a QR code of version 3 with error correction M, as a scanner would:
// the format, the mask, the bytes, a check of every error correction byte, and the
// text. On its own, so that it doesn't repeat a mistake of the code that made it.
const SIZE = 29;
const DATA = 44;
const CHECK = 26;

const MASKS = [
  (r, c) => (r + c) % 2,
  (r) => r % 2,
  (r, c) => c % 3,
  (r, c) => (r + c) % 3,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2,
  (r, c) => ((r * c) % 2) + ((r * c) % 3),
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2,
];

// Squares that are the same in every code of this version, or hold the format.
function isFixed(r, c) {
  const corner = (r < 9 && c < 9) || (r < 9 && c >= SIZE - 8) || (r >= SIZE - 8 && c < 9);
  const small = r >= 20 && r <= 24 && c >= 20 && c <= 24;
  return corner || small || r === 6 || c === 6;
}

function checkCorners(grid) {
  for (const [top, left] of [[0, 0], [0, SIZE - 7], [SIZE - 7, 0]]) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
        if (grid[top + r][left + c] !== (ring !== 2)) throw new Error('A corner is wrong');
      }
    }
  }
}

function readFormat(grid) {
  let bits = 0;
  for (let c = 0; c < 9; c++) if (c !== 6) bits = (bits << 1) | grid[8][c];
  for (let r = 7; r >= 0; r--) if (r !== 6) bits = (bits << 1) | grid[r][8];
  bits ^= 0b101010000010010;
  // The last ten bits check the first five.
  let rest = bits;
  for (let i = 14; i >= 10; i--) if (rest & (1 << i)) rest ^= 0b10100110111 << (i - 10);
  if (rest !== 0) throw new Error('The format is damaged');
  if (bits >> 13 !== 0) throw new Error('Not error correction M');
  return (bits >> 10) & 7;
}

function checkBytes(bytes) {
  const multiply = (a, b) => {
    let product = 0;
    for (; b; b >>= 1) {
      if (b & 1) product ^= a;
      a = a & 128 ? (a << 1) ^ 0x11d : a << 1;
    }
    return product;
  };
  let root = 1;
  for (let i = 0; i < CHECK; i++) {
    if (bytes.reduce((sum, byte) => multiply(sum, root) ^ byte, 0) !== 0) throw new Error('The bytes are damaged');
    root = multiply(root, 2);
  }
}

function readQr(grid) {
  checkCorners(grid);
  const mask = MASKS[readFormat(grid)];
  const bits = [];
  let up = true;
  for (let right = SIZE - 1; right > 0; right -= 2) {
    if (right === 6) right--; // The column of the timing line.
    for (let i = 0; i < SIZE; i++) {
      const r = up ? SIZE - 1 - i : i;
      for (const c of [right, right - 1]) if (!isFixed(r, c)) bits.push(Number(grid[r][c] !== (mask(r, c) === 0)));
    }
    up = !up;
  }
  const number = (from, length) => parseInt(bits.slice(from, from + length).join(''), 2);
  const bytes = Array.from({ length: DATA + CHECK }, (_, i) => number(i * 8, 8));
  checkBytes(bytes);
  if (number(0, 4) !== 4) throw new Error('Not a text of bytes');
  return Buffer.from(Array.from({ length: number(4, 8) }, (_, i) => number(12 + i * 8, 8))).toString('utf8');
}

module.exports = { readQr };
