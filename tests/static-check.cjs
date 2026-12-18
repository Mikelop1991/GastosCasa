const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const html = fs.readFileSync('index.html','utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.ok(scripts.length);
for (const s of scripts) new vm.Script(s[1]);
for (const f of ['sw.js','Code.gs']) new vm.Script(fs.readFileSync(f,'utf8'));
const sw=fs.readFileSync('sw.js','utf8');
assert.ok(sw.includes("const PREFIJO='gastoscasa-'"));
assert.ok(sw.includes("k.startsWith(PREFIJO)"));
assert.ok(html.includes('guardarCopiaLocal'));
assert.ok(html.includes('rechazados'));
console.log('Comprobaciones estáticas correctas');

// Un selector singular no devuelve una colección de nodos.
assert.equal([...html.matchAll(/(?<!\$)\$\([^\n)]+\)\.forEach\b/g)].length,0,'Selector singular utilizado como colección');
