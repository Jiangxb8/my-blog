# Cloudflare 运行时配置

首页的 QQ 歌单代理与共享访问量/点赞使用根目录下的 `functions/`，应由 Cloudflare Pages 与静态目录一起部署。

## 构建设置

- 构建命令：`npm run build`
- 输出目录：`public`
- Functions 目录：仓库根目录的 `functions`

## 统计数据绑定

1. 在 Cloudflare 创建一个 Workers KV namespace。
2. 在 Pages 项目的 Settings → Bindings 中新增 KV namespace binding。
3. Variable name 必须填写 `SITE_STATS`，生产与预览环境分别绑定所需 namespace。
4. 重新部署后访问 `/api/site-stats`；应返回 `views`、`likes`、`liked` 与 `mode: "cloud"`。

未配置 `SITE_STATS` 时接口返回 503，页面显示“暂不可用”，不会伪造统计数据。本地 Hexo 预览会明确显示“本机预览”，计数只保存在当前浏览器。

## 音乐说明

`/api/music/playlist` 只代理并清洗歌单元数据，实际音频仍受 QQ 音乐版权、地区与第三方解析服务可用性影响。首页播放键始终留在站内；音源不可用时会提示，并保留“QQ 歌单”备用链接。
