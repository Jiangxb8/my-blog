'use strict';

const { renderInnerPage, normalizeInnerPost } = require('./lib/personal-inner-template');

const PAGE_ROUTES = ['writing', 'about', 'projects', 'moments', 'recommendations', 'links', 'scene'];

function flattenLinks(groups) {
  return (Array.isArray(groups) ? groups : []).flatMap(group => Array.isArray(group.link_list) ? group.link_list : []);
}

hexo.extend.generator.register('personal-desktop-inner-pages', function personalInnerPagesGenerator(locals) {
  const allData = locals.data || hexo.locals.get('data') || {};
  const desktop = allData['personal-desktop'] || {};
  const pages = allData['personal-pages'] || {};
  const posts = locals.posts.toArray().filter(post => post.published !== false && post.draft !== true).map(normalizeInnerPost);
  const context = {
    site: { title: hexo.config.title, url: hexo.config.url },
    routes: desktop.routes || {},
    social: desktop.social || [],
    pages,
    posts,
    links: flattenLinks(allData.link)
  };

  return PAGE_ROUTES.map(route => ({
    path: `${route}/index.html`,
    data: renderInnerPage({ ...context, route })
  }));
});
