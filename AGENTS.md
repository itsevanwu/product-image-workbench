<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Git 提交规则

- 每个提交聚焦一个小而完整的逻辑变更。按文件或按片段暂存同一变更的内容，并在提交前用 `git diff --cached` 检查暂存区。代码改动运行适用的验证，让每个提交都可以独立理解和检验。[GitHub Flow](https://docs.github.com/en/get-started/using-github/github-flow) · [GitHub 的提交实践](https://github.blog/developer-skills/github/write-better-commits-build-better-projects/)
- 标题用一句简短的祈使句概括改动，首字母大写，尽量控制在 50 个字符以内。沿用仓库现有的英文标题风格，例如 `Update README production link`。[GitHub 的提交消息格式](https://github.blog/news-insights/the-library/shiny-new-commit-styles/)
- 需要解释背景时，在标题后空一行写正文，交代改动原因及影响。正文每行约 72 个字符。[GitHub 的提交消息格式](https://github.blog/news-insights/the-library/shiny-new-commit-styles/) · [GitHub 的提交实践](https://github.blog/developer-skills/github/write-better-commits-build-better-projects/)
