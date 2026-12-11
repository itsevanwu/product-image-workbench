# 商品图工作台

Next.js App Router、TypeScript、HeroUI v3 和 Tailwind CSS v4 的项目骨架。已安装 PostgreSQL 所用的 Prisma 依赖，以及 OpenAI TypeScript SDK 和 Zod。

## 本地开发

使用 Node.js 22.13 及以上的 22.x 版本，或 Node.js 24 及以上版本。首次安装用 `npx` 运行项目锁定的 pnpm 版本。

```bash
npx --yes pnpm@11.25.0 install --frozen-lockfile
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000) 查看起始页。

## 环境配置

接入服务时，把 `.env.example` 复制为 `.env`，再填写自有 PostgreSQL 的 `DATABASE_URL` 和服务端的 `OPENAI_API_KEY`。`UPLOAD_DIR` 用于配置服务器的持久化图片目录。空白起始页可以在没有这些配置时运行。

## 检查

```bash
npm run lint
npm run typecheck
npm run db:validate
npm run build
```
