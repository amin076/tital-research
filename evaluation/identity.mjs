import {readFile, readdir} from 'node:fs/promises';
import {join, relative, sep} from 'node:path';
import {createHash} from 'node:crypto';
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export function requireSHA256(value, label) {
  if (typeof value !== 'string' || !/^[a-f0-9]{64}$/u.test(value)) throw Error('Missing or invalid identity: ' + label);
  return value;
}
export async function evaluatorIdentity(root) {
  const files = [];
  for (const name of (await readdir(root)).filter(name => name.endsWith('.mjs')).sort()) {
    files.push({path:name,sha256:sha256(await readFile(join(root,name)))});
  }
  return {evaluatorBundleSHA256:sha256(JSON.stringify(files)),evaluatorFiles:files};
}
export async function sourceIdentity(repository) {
  const root = join(repository, 'src'), files = [];
  async function walk(path) {
    for (const entry of (await readdir(path, {withFileTypes:true})).sort((a,b) => a.name.localeCompare(b.name))) {
      const full = join(path, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile()) files.push({path:relative(root,full).split(sep).join('/'),sha256:sha256(await readFile(full))});
    }
  }
  await walk(root);
  return {repositorySourceSHA256:sha256(JSON.stringify(files)),sources:files};
}
