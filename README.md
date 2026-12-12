# 物影工作室

**简体中文** · [English](README.en.md)　　[进入工作室 ↗](https://wuxuefeng.cloud/workbench/open/zh)（需登录） · [公开预览](https://wuxuefeng.cloud/?lang=zh#work) · [本地运行](#本地运行)

一瓶香水，明天上新。商品列表要一张方图，首页要一张横幅，标题还得放在左边。你手里只有一张照片。

**物影工作室**让你用这张照片做出几种构图，再把每张图放回原图旁边检查。光可以换个方向，瓶盖的宽度、玻璃的颜色和标签上的「N° 01」都得对得上。

![琥珀香水的四种构图示意，依次为商品主图、生活场景图、品牌横幅图和社媒广告图](doc/images/amber-four-uses-zh.webp)

## 同一瓶香水，四种拍法

只选这次要用的图，每个用途生成一张。下周要发社媒时，回到同一个项目补选就行。点击图名可以读到完整的制作要求。

| 用途 | 默认画幅 | 我会怎么验图 |
| --- | --- | --- |
| [商品主图](src/features/product-images/skills/hero.skill.md) | 1:1 · 1024 × 1024 | 缩到手机搜索结果那么小，还能看清瓶型和商标吗？ |
| [生活场景图](src/features/product-images/skills/lifestyle.skill.md) | 3:2 · 1536 × 1024 | 瓶子真的落在台面上吗？旁边的托盘会让人以为是赠品吗？ |
| [品牌横幅图](src/features/product-images/skills/banner.skill.md) | 16:9 · 1536 × 864 | 把标题放进左侧四成的空间，文字能读清，右边的瓶子也完整吗？ |
| [社媒广告图](src/features/product-images/skills/social.skill.md) | 4:5 · 1024 × 1280 | 盖上信息流的顶部和底部，品牌标识还留在画面中间吗？ |

## 跟着做一遍

从[琥珀香水样片](public/studio/amber-study.webp)开始，或选一张你有权使用的商品照片。支持单张静态 JPEG、PNG、WebP，最大 8 MB。

1. **新建项目。** 拖入照片，给这次上新起个名字。只想知道照片能不能用，也可以从页脚打开「单图预审」，结果不会存入项目。
2. **开始原图审核。** 背景太乱，可以确认清理范围，修复后再「对照原图复审」。如果瓶盖被裁掉了，就补拍一张，在原项目里换图。
3. **选两张图。** 下面的项目勾选了「商品主图」和「品牌横幅图」。提交后可以离开页面，稍后从「项目档案」按名称找回来。

![琥珀香氛项目已通过原图审核，右侧勾选了商品主图和品牌横幅图，准备生成两张图](doc/images/project-production.webp)

**最后一步，点「对照原图」。** 打开大图，沿瓶肩看一圈，再读一次标签。终审完成后，由你逐张决定。点「确认可交付」即可下载 WebP。发现问题就「退回此图」，只重做这一张。

<details>
<summary>看看工作室首页</summary>

![物影工作室中文版首页，包含新建项目、项目档案、语言切换和制作流程](doc/images/studio-home.webp)

</details>

<details>
<summary>有几张照片拿不准？试试这三个例子</summary>

| [透明香水瓶](data/main-image-review-samples/04-transparent-perfume-bottle.jpg) | [裁掉瓶盖的指甲油](data/main-image-review-samples/08-nail-polish-cropped-cap.jpg) | [四个色号并排](data/main-image-review-samples/12-opi-nail-polish-assortment.jpg) |
| --- | --- | --- |
| 看玻璃边缘能否从木纹中分出来。 | 瓶盖的一部分在画外，需要补拍。 | 如果只卖一个色号，先单独拍清那瓶。 |

摄影依次为 Santeri Viinamäki、Romina Campos 和 Ruth Johnston。[全部 12 张实拍及许可](data/main-image-review-samples/README.md) · [设计灵感](doc/产品灵感.md)

</details>

## 用到一半，可能会问

**生成成功，终审却断了？** 选「仅重试终审」就能保留已有图片。模型建议退回时，你仍可选择「仍然保留并交付」。项目会同时保留模型意见和人工决定。撤回交付会关闭后续下载，已下载的副本仍然存在。

**为什么换了电脑找不到项目？** 工作室用团队凭据登录，项目访问权则跟随浏览器 Cookie。请用创建项目的浏览器回来，清除 Cookie 会失去原项目入口。上传后工作室会自动校正方向、缩小过大的图片并转成 WebP，拍摄原件请另存。

**中英文可以随时切换吗？** 可以。右上角切换语言，浏览器会记住选择。新审核按提交时的语言返回意见，已有记录和项目名保留原文。内置「制作指南」有双语版本，手动保存的规则由两种界面共用。改动会影响后续调用，请在保存前核对。

## 本地运行

准备 Node.js 22.13+（22.x）或 24 及以上版本，以及一个已创建、允许建表的 PostgreSQL 开发库。仓库的 CI 使用 Node.js 24 和 PostgreSQL 17。

```bash
git clone https://github.com/itsevanwu/product-image-workbench.git
cd product-image-workbench
npx --yes pnpm@11.25.0 install --frozen-lockfile
cp -n .env.example .env.dev
```

在 `.env.dev` 填好 `DATABASE_URL`。只建项目、浏览档案或编辑指南可以先不填模型密钥。审核、修复和生成需要服务端的 `OPENAI_API_KEY`，图片会发送给配置的模型服务。

```bash
npm run db:check
npm run db:migrate
npm run dev
```

打开[本地工作室](http://127.0.0.1:3000/open/zh)。如果这台 Mac 已经初始化了仓库专用的 Postgres.app 集群，可以先用 `npm run db:dev:start` 启动它。

<details>
<summary>环境变量与默认模型</summary>

| 变量 | 说明 |
| --- | --- |
| `DATABASE_URL` | 开发、测试和生产分别用独立的数据库。运行与迁移连接同一环境的库。 |
| `OPENAI_API_KEY` | 只放在服务端。调用前确认你有权把素材交给模型服务处理。 |
| `OPENAI_REVIEW_MODEL` | 默认 `gpt-6.1-terra`。可换成账户可用且支持图片输入和结构化输出的审核模型。 |
| `OPENAI_IMAGE_MODEL` | 默认 `gpt-image-2.6-sunburst`。需支持图片编辑、目标尺寸和 WebP 输出。 |
| `WORKBENCH_USER`、`WORKBENCH_PASSWORD` | 生产站的 HTTP Basic 登录凭据，仅经 HTTPS 使用。本地开发可同时留空。 |
| `WORKBENCH_BASE_PATH` | 在构建时设置。生产使用 `/workbench`，改变前缀后需要重新构建。 |
| `WORKBENCH_SKILLS_DIR` | 保存手动编辑的制作规则，默认在 `data/skills`。部署时请使用跨版本保留的目录。 |
| `WORKBENCH_QUEUE_SWEEP` | standalone 默认巡检队列。有其他进程接管时可设为 `0`。 |

[查看配置示例](.env.example)。真实密钥、数据库连接和登录密码请留在 Git 和发布包之外。

</details>

## 开发与部署

| 想改什么 | 从哪里开始 |
| --- | --- |
| 界面与翻译 | [工作室](src/features/studio) · [项目视图](src/features/projects/view) · [中英文文案](src/i18n) |
| 审核与生成 | [原图审核和修复](src/features/main-image) · [成片模板和终审](src/features/product-images) · [指南编辑器](src/features/skills) |
| 项目与队列 | [API](src/app/api/projects) · [任务处理](src/features/projects/server) · [数据模型](prisma/schema.prisma) · [迁移](prisma/migrations) |

<details>
<summary>运行和 CI 一致的检查</summary>

先创建库名以 `_test` 结尾的独立测试库，并替换下面的示例连接。

```bash
npm run lint
npm run typecheck
npm run db:validate
WORKBENCH_BASE_PATH=/workbench npm run build
bash deploy/package-standalone.sh
TEST_DATABASE_URL=postgresql://USER:PASSWORD@127.0.0.1:5432/studio_test npm run test:workflow
```

[工作流测试](scripts/testing)通过本地模型替身验证双语入口、补拍与修复、单张重试、人工放行、撤回、版本冲突、重启恢复和访问隔离。画质和商品保真度请用获授权的素材按[验收清单](doc/工作流验收.md)另行检查。

</details>

<details>
<summary>部署、任务恢复与备份</summary>

[GitHub Actions](.github/workflows/workbench.yml) 在推送到 `dev` 时检查代码，合并到 `main` 后构建并发布。[systemd](deploy/product-image-workbench.service) 启动 standalone，[Nginx](deploy/workbench.nginx.conf) 通过 HTTPS 转发 `/workbench`。生产环境文件为 `/etc/product-image-workbench/.env.product`。

Nginx 和应用使用同一组登录凭据。[安装脚本](deploy/install-login.py)从权限为 `0600` 的文件读取 `WORKBENCH_USER` 和 `WORKBENCH_PASSWORD` 两行。首次安装代理配置后运行 `nginx -t`，检查通过再重载。轮换凭据后重启应用。

```bash
sudo python3 deploy/install-login.py < .env.studio-login
```

同一数据库最多并行 4 个任务，每个项目最多并行制作 2 张成片。服务重启会继续处理未认领的任务。中断的调用在 5 分钟租约到期后可手动重试。

[发布脚本](deploy/receive-release.sh)检查 `/workbench/api/health`，确认数据库表和入口配置可用，探活不调用模型。失败时尝试切回上一版程序，已执行的迁移保留。请追加向后兼容的 SQL 迁移，保留已发布的文件。

用 `pg_dump -Fc` 备份项目库，另行备份 `WORKBENCH_SKILLS_DIR`。数据库包含私有图片、模板快照和审核决定。恢复演练用 `pg_restore` 写入独立库，核对图片、决定与下载权限。

</details>
