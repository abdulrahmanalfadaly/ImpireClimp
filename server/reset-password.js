// Forgets the owner's dashboard password, so a new one can be chosen on this computer. Everything else stays.
// Double-click "Reset dashboard password.bat" to run it. The city may be open or closed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const file = path.join(process.env.CITY_DATA || path.join(path.dirname(fileURLToPath(import.meta.url)), 'data'), 'dashboard.json');
if (!fs.existsSync(file)) console.log('There is no password yet. Open the dashboard on this computer to choose one.');
else {
  const d = JSON.parse(fs.readFileSync(file, 'utf8')); d.owner = d.owner && { name: d.owner.name }; const tmp = `${file}.new`; fs.writeFileSync(tmp, JSON.stringify(d), { mode: 0o600 }); fs.renameSync(tmp, file);
  console.log('Done. The old password does not work any more.\n\nNow open your dashboard on this computer. It asks you to choose a new password.');
}
