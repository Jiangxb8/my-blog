'use strict';

const { buildHomeModel } = require('./lib/personal-desktop-model');
const { renderHome } = require('./lib/personal-desktop-template');

hexo.extend.generator.register('personal-desktop-home', function personalDesktopGenerator(locals) {
  const allData = locals.data || hexo.locals.get('data') || {};
  const data = allData['personal-desktop'] || {};
  const model = buildHomeModel({
    posts: locals.posts,
    config: hexo.config,
    data,
    now: new Date()
  });

  return {
    path: 'index.html',
    data: renderHome(model)
  };
});
