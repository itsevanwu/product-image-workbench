# 商品图工作台

Next.js App Router、TypeScript、HeroUI v3、Tailwind CSS v4 和 Prisma 的项目骨架，已安装 OpenAI TypeScript SDK 和 Zod。

## 本地开发

使用 `dev` 分支和本地 PostgreSQL `workbench_dev`。使用 Node.js 22.13 及以上的 22.x 版本，或 Node.js 24 及以上版本。

```bash
git switch dev
npx --yes pnpm@11.25.0 install --frozen-lockfile
npm run db:dev:start
npm run db:check
npm run dev
```

打开 [http://127.0.0.1:3000](http://127.0.0.1:3000)。`db:dev:start` 启动此 Mac 已初始化的 PostgreSQL 17 集群。已有本地 PostgreSQL 的开发机器可以直接在 `.env.dev` 配置独立的开发数据库。

## 环境配置

| 文件 | 用途 |
| --- | --- |
| `.env.example` | 提交到 Git 的变量说明和本地示例。 |
| `.env.dev` | 本地开发环境，由 `npm run dev` 和 Prisma 配置读取。 |
| `.env.product` | VPS 生产环境，由 systemd 从 `/etc/product-image-workbench/.env.product` 读取。 |

实际环境文件和图片目录由 Git 忽略。两套环境各用独立的数据库及上传目录。

## 检查与发布

```bash
npm run lint
npm run typecheck
npm run db:validate
npm run build
```

推送 `dev` 或向 `main` 提 PR 会运行检查及生产构建。合并到 `main` 时，GitHub Actions 构建独立发布包，通过生产环境的专用 SSH 密钥部署到 VPS。生产地址是 [wuxuefeng.cloud/workbench](https://wuxuefeng.cloud/workbench)。

VPS 使用 systemd 运行 Next.js，Nginx 只转发 `/workbench` 路径。生产数据库为 `workbench_prod`，上传目录为 `/srv/product-image-workbench/uploads`。发布包不会包含运行时环境文件。应用发布失败时恢复上一个可用版本。
