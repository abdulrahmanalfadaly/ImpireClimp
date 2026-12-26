// The key for the picture service. It lives in pictures/key.local.php, which Git ignores.
// The file ends in .php on purpose: this folder can also be opened through XAMPP, which would show a text file to anyone who asks for it.
// PHP stops at the first line instead and shows nothing.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const FIRST = '<?php exit; // Private: never share this file. Git ignores it. ?>';
const shaped = (key) => /^[\w.-]{20,400}$/.test(key);

export function readKey(file, name) {
  let text; try { text = fs.readFileSync(file, 'utf8'); } catch { return null; }
  const key = text.match(new RegExp(`^${name}=[ \\t"']*([^\\s"']+)`, 'm'))?.[1]; return key && shaped(key) ? key : null;
}
// Says what is wrong with something that was pasted, or nothing when it can be a key.
export function wrongKey(key) {
  if (!key) return 'Nothing was pasted.';
  if (/^sk-/.test(key)) return 'This looks like an OpenAI key. The picture maker uses Google, so it needs a Google key.';
  return shaped(key) ? null : 'This does not look like a key. Copy it again with the copy button on the page.';
}
export function saveKey(file, name, key) {
  // Asks Git itself. 0: ignored. 1: not ignored. Anything else: no Git here, so nothing can be pushed from here either.
  const git = spawnSync('git', ['check-ignore', '-q', path.basename(file)], { cwd: path.dirname(file) });
  if (git.status === 1) throw new Error('Git does not ignore the key file, so the key was not saved. It could end up on GitHub.');
  const others = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l.trim() && l !== FIRST && !l.startsWith(`${name}=`)) : [];
  const tmp = file.replace(/\.local\.php$/, '.new.local.php'); fs.writeFileSync(tmp, `${[FIRST, `${name}=${key}`, ...others].join('\n')}\n`, { mode: 0o600 }); fs.renameSync(tmp, file);
}

// Reads one line and shows a star for each letter, so the key is not on the screen.
export function askHidden(question, input = process.stdin, output = process.stdout) {
  return new Promise((done, stop) => {
    let key = ''; output.write(question); input.setRawMode?.(true); input.setEncoding('utf8'); input.resume();
    const end = (f, v) => { input.off('data', on); input.off('end', closed); input.setRawMode?.(false); input.pause(); output.write('\n'); f(v); };
    const closed = () => end(done, key.trim());
    const on = (chunk) => {
      for (const c of chunk.replace(/\x1b\[20[01]~/g, '')) { // the marks some terminals put around pasted text
        if (c === '\r' || c === '\n') { if (key.trim()) return end(done, key.trim()); } else if (c === '\x03') return end(stop, new Error('Stopped. Nothing was saved.'));
        else if (c === '\b' || c === '\x7f') { if (key) { key = key.slice(0, -1); output.write('\b \b'); } } else if (c >= ' ') { key += c; output.write('*'); }
      }
    };
    input.on('data', on); input.on('end', closed);
  });
}
