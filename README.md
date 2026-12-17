# aiasee-friends

友链投稿仓库，供 [aiasee](https://github.com/99966/aiasee) 博客构建时拉取。本站主仓库是私有的，无法直接接收 PR，故独立放这里收集。

## 如何添加友链

1. Fork 本仓库；
2. 在 `friends/` 目录下新建一个 YAML 文件，文件名不限（建议英文短名，如 `my-blog.yaml`）；
3. 内容只写展示字段：

```yaml
title: 网站名称
description: 一句话介绍下你的网站或者你自己
link: https://your-site.com
avatar: https://your-site.com/avatar.png
```

4. 提交 PR，审核合并后重新构建即可展示。

`id` 与 `order` 由博客本站本地维护，不需要（也不要）在 PR 中提供。新友链按 `link` 识别并自动分配 id，展示顺序在博客本地的 `src/content/friends/friends.yaml` 中调整。
