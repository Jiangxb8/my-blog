'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function configValueAt(source, key) {
  const match = source.match(new RegExp(`^\\s*${key}:\\s*(.+)$`, 'm'));
  return match ? match[1].trim() : '';
}

test('no installed dependency registers a second generator that always owns the root index', () => {
  const root = path.resolve(__dirname, '..');
  const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

  assert.equal(
    Object.hasOwn(packageJson.dependencies, 'hexo-generator-index-pin-top'),
    false,
    'hexo-generator-index-pin-top ignores index_generator.path and races the Personal Desktop root route'
  );
});

test('custom page generators own homepage and writing routes without index generator races', () => {
  const root = path.resolve(__dirname, '..');
  const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const themeConfig = fs.readFileSync(path.join(root, '_config.anzhiyu.yml'), 'utf8');

  assert.equal(Object.hasOwn(packageJson.dependencies, 'hexo-generator-index'), false);
  assert.equal(
    Object.hasOwn(packageJson.dependencies, 'hexo-related-popular-posts'),
    false,
    'the unconfigured legacy analytics plugin is incompatible with the supported Node runtime'
  );
  assert.match(themeConfig, /\/css\/anzhiyu-custom\.css/);
  assert.match(themeConfig, /\/vendor\/phosphor\/regular\/style\.css/);
  assert.match(themeConfig, /\/js\/personal-inner\.js/);
  assert.match(themeConfig, /postTopWave:\s*false/);
  assert.match(themeConfig, /aside:\n\s+enable:\s+true/);
  assert.match(themeConfig, /card_announcement:\n\s+enable:\s+false/);
  assert.match(themeConfig, /card_recent_post:\n\s+enable:\s+false/);
  assert.match(themeConfig, /card_categories:\n\s+enable:\s+false/);
  assert.match(themeConfig, /card_tags:\n\s+enable:\s+false/);
  assert.match(themeConfig, /card_webinfo:\n\s+enable:\s+false/);
});

test('theme social links match the approved personal profiles', () => {
  const root = path.resolve(__dirname, '..');
  const themeConfig = fs.readFileSync(path.join(root, '_config.anzhiyu.yml'), 'utf8');
  const desktopData = fs.readFileSync(path.join(root, 'source/_data/personal-desktop.yml'), 'utf8');

  assert.equal(configValueAt(themeConfig, 'Github').split(' || ')[0], 'https://github.com/Jiangxb8');
  assert.equal(configValueAt(themeConfig, 'Email').split(' || ')[0], 'mailto:jiangxb0504@gmail.com');
  assert.match(desktopData, /https:\/\/juejin\.cn\/user\/2134597740270281/);
  assert.match(desktopData, /https:\/\/www\.researchgate\.net\/profile\/Ruijie-Yao-2\?ev=hdr_xprf/);
});

test('article masthead keeps labels, title and metadata in independent wrapping rows', () => {
  const root = path.resolve(__dirname, '..');
  const css = fs.readFileSync(path.join(root, 'source/css/anzhiyu-custom.css'), 'utf8');

  assert.match(css, /#post-info #post-firstinfo\s*\{[^}]*position:\s*static[^}]*width:\s*100%/s);
  assert.match(css, /#post-info #post-firstinfo \.meta-firstline\s*\{[^}]*flex-wrap:\s*wrap[^}]*height:\s*auto/s);
  assert.match(css, /#post-info \.post-title\s*\{[^}]*position:\s*static[^}]*overflow-wrap:\s*anywhere/s);
  assert.match(css, /#post-info #post-meta\s*\{[^}]*position:\s*static[^}]*width:\s*100%/s);
});

test('the inner page generator owns the scene route', () => {
  const source = fs.readFileSync(path.join(path.resolve(__dirname, '..'), 'scripts/personal-inner-pages.js'), 'utf8');
  assert.match(source, /PAGE_ROUTES\s*=\s*\[[^\]]*'scene'/s);
});
