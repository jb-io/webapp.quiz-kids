import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const folder = new URL('../src/app/styles/', import.meta.url);

function classesOf(file: string): Set<string> {
  const css = readFileSync(new URL(file, folder), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const selectors = [...css.matchAll(/([^{}]+)\{/g)].map(([, selector]) => selector).join(' ');
  return new Set([...selectors.matchAll(/\.([a-zA-Z][\w-]*)/g)].map(([, name]) => name));
}

// All stylesheets apply everywhere: the "next" button of the page once made
// the next dot of a drawing disappear.
test('a class belongs to one stylesheet, shared ones to base.css', () => {
  const shared = classesOf('base.css');
  const owner = new Map<string, string>();
  for (const file of readdirSync(folder).filter((f) => f.endsWith('.css') && f !== 'base.css')) {
    for (const name of classesOf(file)) {
      if (shared.has(name)) continue;
      assert.equal(owner.get(name), undefined, `.${name} steht in ${owner.get(name)} und ${file}`);
      owner.set(name, file);
    }
  }
});
