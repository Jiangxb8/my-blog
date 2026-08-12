'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('no installed dependency registers a second generator that always owns the root index', () => {
  const root = path.resolve(__dirname, '..');
  const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

  assert.equal(
    Object.hasOwn(packageJson.dependencies, 'hexo-generator-index-pin-top'),
    false,
    'hexo-generator-index-pin-top ignores index_generator.path and races the Personal Desktop root route'
  );
});
