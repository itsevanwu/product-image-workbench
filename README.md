# 物影工作室

物影工作室面向需要为同一件商品制作多个渠道素材的电商编辑。创建项目时上传一次照片，原图审核、修复复审、按用途生成、逐张终审和人工放行都在项目内完成。批准的素材以 WebP 交付。刷新页面或重启服务后可以接着做。

[在线工作室（需登录）](https://wuxuefeng.cloud/workbench) · [作者主页](https://wuxuefeng.cloud/)

## 启动本地工作室

需要 Node.js 22.13 以上的 22.x 或 Node.js 24 以上，以及 PostgreSQL。仓库在这台 Mac 上已有独立的开发数据库。

```bash
npx --yes pnpm@11.25.0 install --frozen-lockfile
# 首次配置新机器时，从 .env.example 复制为 .env.dev 并填写连接信息
npm run db:dev:start
npm run db:check
npm run db:migrate
npm run dev
```

打开 [本地工作室](http://127.0.0.1:3000)。在其他机器上可将 `.env.dev` 的 `DATABASE_URL` 指向已经创建的开发库，略过 Mac 专用的 `db:dev:start`。

1. 在首页选「新建项目」，上传有权使用的静态 JPEG、PNG 或 WebP，每张最多 8 MB。
2. 打开原图审核。需要补拍时可在原项目换图，可修复时先确认修复说明，再对照原图复审。
3. 从启用的用途中选择要制作的图种。页面会显示各张进度，失败的图可以单独重试，已生成的图也能只重试终审。
4. 打开「对照原图」核对商品外观和包装小字，再批准或退回。即使模型建议退回，也可以点击「仍然保留并交付」。所有人工决定均无需填写备注，原模型意见会保留。批准后可以下载，也可以撤回后续下载权限。已下载的文件仍在接收者手中。

首页的项目档案支持按名称搜索和分页，每页展示 12 个项目，只显示当前浏览器有权访问的项目。清除站点 Cookie、更换浏览器或设备会失去原项目入口。生产使用团队入口凭据，项目仍按浏览器隔离。团队凭据不会把所有项目合并成共享图库。底部「单图预审」是临时工具。旧的单次生成 API 保留兼容，其结果不写入项目。正式制作与交付请从项目进入。

## 配置

| 变量 | 用途 |
| --- | --- |
| `DATABASE_URL` | 运行时与迁移使用同一个 PostgreSQL 连接。生产和开发须使用不同的数据库。 |
| `OPENAI_API_KEY` | 配置在服务端，启用模型审核、修复和生成。未配置时仍可建项目和浏览已有记录。 |
| `OPENAI_IMAGE_MODEL`、`OPENAI_REVIEW_MODEL` | 可覆盖仓库的模型默认值。审核模型需要支持图像输入和结构化输出，图像编辑模型需要支持模板使用的尺寸和 WebP 输出。 |
| `WORKBENCH_USER`、`WORKBENCH_PASSWORD` | 生产站点的 HTTP Basic 入口用户名和强随机密码。仅经 HTTPS 对外使用。开发默认绑定本机，两个值均空时免登录。 |
| `WORKBENCH_BASE_PATH` | 构建阶段指定生产路径前缀，现有部署使用 `/workbench`。变更后需要重新构建。 |
| `WORKBENCH_SKILLS_DIR` | 制作规范、审核规则及其覆盖文件的目录。生产建议指向跨版本保留的绝对路径。线上编辑接口只读。 |

公开仓库只提供 [.env.example](.env.example)。真实登录密码、数据库连接和模型密钥由部署者单独保管。

生产站点在 Nginx 和应用两层检查同一组工作室凭据。这样即使回滚到旧应用，入口保护仍然有效。在 Ubuntu 主机上通过 `sudo python3 deploy/install-login.py < .env.studio-login` 安装或轮换凭据。输入文件权限设为 0600，仅含 `WORKBENCH_USER` 和 `WORKBENCH_PASSWORD` 两行，密码可用 `secrets.token_urlsafe(32)` 生成。脚本保留生产环境文件的其他设置，并为 Nginx 写入密码哈希。轮换后重启应用；首次安装反向代理片段时先运行 `nginx -t`，再重载 Nginx。

## 实现与数据

- `src/features/studio` 是创作首页、建项目和档案。项目客户端在 `src/features/projects`，原图、用途选择、成片和对照视图分别组织在 `view/`。视觉 tokens 在 [studio-tokens.css](src/app/studio-tokens.css)。
- `src/app/api/projects` 提供项目入口。`src/features/projects/server` 负责所有权校验、数据库事务、流程状态变更和模型任务。模型客户端及审核实现沿用主图与商品图模块。
- [数据库模型](prisma/schema.prisma)由项目、输出和人工决定历史组成。原图以校正方向并压缩的 WebP 存储，数据库保留审核用原图、修复基准图和当前成片。图片均经有权限的接口读取。保留上传的原始文件请使用商家自己的素材库。
- 每个输出保留当次图种模板快照、终审意见、人工决定及版本。批准、退回会校验版本，避免覆盖另一标签页的新决定。人工操作历史写入 `workflow_decision`。同一数据库最多并行处理 4 个项目任务，每个项目最多同时制作两张图。
- standalone 启动后会巡检数据库队列，无需打开页面即可续跑尚未认领的任务。正在调用模型时若服务中断，5 分钟租约到期后会显示可重试。已生成的候选图会保留，避免自动重复计费。需要外部接管队列时可设 `WORKBENCH_QUEUE_SWEEP=0` 关闭定时巡检，页面触发的任务仍可运行。
- [SQL 迁移](prisma/migrations)通过 `npm run db:migrate` 执行，使用事务、数据库锁和校验和维护 `workbench_migration` 记录。发布包使用同一迁移入口。新增变更请新增迁移目录，保留已发布 SQL 的内容。不混用 Prisma 的迁移账本。
- 备份项目使用 PostgreSQL 的 `pg_dump -Fc`，并另存 `WORKBENCH_SKILLS_DIR` 内容。恢复时先向独立数据库执行 `pg_restore`，再用对应版本的应用运行探活与样片恢复验证。备份包含私有商品素材，需按生产数据保护。

## 验证与发布

```bash
npm run lint
npm run typecheck
npm run db:validate
WORKBENCH_BASE_PATH=/workbench npm run build
bash deploy/package-standalone.sh
TEST_DATABASE_URL=postgresql://USER:PASSWORD@127.0.0.1:5432/studio_test npm run test:workflow
```

测试库须独立且库名以 `_test` 结尾。集成测试会向测试库写入项目，通过本地模型替身覆盖补拍、修复复审、部分失败、退回复做、人工交付、重启恢复、版本冲突与权限隔离，无需生产模型密钥。真实模型的商品保真度、审核质量和耗时需要按[工作流验收清单](doc/工作流验收.md)另行评估。

生产由 systemd 运行 standalone，Nginx 在 HTTPS 下转发 `/workbench`。首次升级前，在 `/etc/product-image-workbench/.env.product` 设置工作室凭据、模型和数据库连接，备份现有数据，并将服务器上的接收脚本同步为 [receive-release.sh](deploy/receive-release.sh)。新版探活使用 `/workbench/api/health`，检查数据库表可读及团队凭据已配置，不调用计费模型。应用端口仅监听环回地址。密钥文件不进入 Git 或发布包。

[GitHub Actions](.github/workflows/workbench.yml) 在开发分支和合并请求中构建并验收独立发布包。合并到 main 会触发既有部署流程。新版本启动时执行迁移，探活失败时恢复上一版程序。应用回滚不会撤销数据库变更，后续迁移应保持与上一版本兼容。
