// Springdoc often emits response content as star-slash (wildcard media type), which makes
// ng-openapi-gen use HttpClient responseType "blob". Remap to application/json for parsed JSON bodies.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const input = path.join(root, 'openapi', 'delice-api.json');
const output = path.join(root, 'openapi', '.delice-api.processed.json');

function rewriteStarMediaType(node) {
  if (node == null || typeof node !== 'object') {
    return;
  }
  if (
    Object.prototype.hasOwnProperty.call(node, 'content') &&
    node.content &&
    typeof node.content === 'object' &&
    Object.prototype.hasOwnProperty.call(node.content, '*/*')
  ) {
    const star = node.content['*/*'];
    if (!node.content['application/json']) {
      node.content['application/json'] = star;
    }
    delete node.content['*/*'];
  }
  for (const key of Object.keys(node)) {
    rewriteStarMediaType(node[key]);
  }
}

const raw = fs.readFileSync(input, 'utf8');
const spec = JSON.parse(raw);
rewriteStarMediaType(spec);
fs.writeFileSync(output, JSON.stringify(spec));
console.log('Wrote', path.relative(root, output));
