'use strict';

const { renderMusicDock } = require('./lib/personal-music-template');
const { buildHomeModel } = require('./lib/personal-desktop-model');

// Injects the collapsed music player into theme-rendered post pages.
// Custom home/inner pages render their own dock and are not affected by the injector.
let registered = false;

hexo.on('generateBefore', () => {
  if (registered) return;
  const data = hexo.locals.get('data') || {};
  const desktop = data['personal-desktop'] || {};
  const music = buildHomeModel({ posts: [], config: hexo.config, data: desktop }).music;
  if (!music) return;
  registered = true;

  hexo.extend.injector.register('head_end',
    '<link rel="stylesheet" href="/css/personal-music.css">'
    + '<script>document.documentElement.setAttribute("data-personal-inner", "");</script>',
    'post');
  hexo.extend.injector.register('body_end',
    renderMusicDock(music)
    + '<script src="/js/personal-music-core.js" defer></script>'
    + '<script src="/js/personal-music.js" defer></script>',
    'post');
});
