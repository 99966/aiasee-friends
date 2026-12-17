# aiasee-friends

友链投稿仓库，供 [aiasee](https://github.com/99966/aiasee) 博客使用。本站主仓库是私有的，无法直接接收 PR，故独立放这里收集。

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

4. 提交 PR，审核合并后即可。

## 合并后会发生什么

PR 合并进 `main` 后，GitHub Action（`.github/workflows/sync-friends.yml`）会自动把 `friends/` 下的所有 YAML 合并进私有仓库 `99966/aiasee` 的 `src/content/friends/friends.yaml` 并提交，随后博客重新构建即可展示。

`id` 与 `order` 由博客本站本地维护，不需要（也不要）在 PR 中提供。同步时按 `link` 识别：已收录的站点沿用原有 `id`/`order`，新站点自动分配。

## 维护者配置

Action 需要向私有仓库推送，依赖仓库 Secret `AIASEE_TOKEN`：一个具备 `99966/aiasee` 写权限的 Personal Access Token（fine-grained token 仅需该仓库 `Contents: read and write`）。在本仓库 Settings → Secrets and variables → Actions 中添加该 Secret 即可。

本地可手动试跑同步（需已 clone 两个仓库）：

```bash
npm install
node scripts/sync.mjs friends <aiasee仓库路径>/src/content/friends/friends.yaml
```
