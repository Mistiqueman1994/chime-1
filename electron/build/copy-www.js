// Copies the shared web app into electron/www so electron-builder can
// package it without reaching outside the app's own directory.
const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, '..', '..', 'www');
const dest = path.join(__dirname, '..', 'www');

fs.rmSync(dest, { recursive: true, force: true });
fs.cpSync(src, dest, { recursive: true });
console.log(`Copied ${src} -> ${dest}`);
