# 物影工作室

给电商编辑的商品图工作台。上传一张实拍，按上新计划选择要做的图，再把每张成片和原图放在一起看。最后由你决定，哪几张可以交付。

工作室默认使用 `gpt-6.1-terra` 审核商品原图和成片，使用 `gpt-image-2.6-sunburst` 修复原图并按用途生成商品图。

[进入工作室（需登录）](https://wuxuefeng.cloud/workbench) · [界面预览](#工作室界面) · [走一遍制作流程](#从原图到交付) · [在本地运行](#在本地运行) · [作者主页](https://wuxuefeng.cloud/)

**先看仓库里的三张商品实拍。** 开工前，编辑要判断哪些细节能从照片里核实，哪些需要补拍。

| 透明香水瓶 · 看轮廓 | 单色指甲油 · 看裁切 | 四个色号 · 选定商品 |
| --- | --- | --- |
| ![透明香水瓶放在木纹表面](data/main-image-review-samples/04-transparent-perfume-bottle.jpg) | ![横放的指甲油瓶，瓶盖左端超出画面](data/main-image-review-samples/08-nail-polish-cropped-cap.jpg) | ![四瓶不同色号的指甲油并排陈列](data/main-image-review-samples/12-opi-nail-polish-assortment.jpg) |
| 透明玻璃的边缘能和木纹分开吗？沿着瓶肩看一圈。 | 瓶盖有一截在画外。要交付完整主图，就需要补拍。 | 如果只上架其中一个色号，先单独拍清那一瓶。 |

照片从左到右由 Santeri Viinamäki、Romina Campos、Ruth Johnston 拍摄。[样本目录](data/main-image-review-samples/README.md)列有每张照片的来源、许可和另外九张实拍的观察点。

## 我们的灵感

我们想从一个编辑手边的小问题出发。一瓶香水准备上新，手里已经有一张能看清瓶身和标签的照片。列表里的小方图要让人一眼认出它，详情页想给人看它放在梳妆台上的样子，活动页还得给标题腾出位置。同一件商品，到了三个地方，摄影师会做三种取舍。

还有一些地方，一处都不能变。瓶盖有多宽，玻璃是什么颜色，标签上印的是哪几个字，都要能回到实拍里逐项核对。于是我们把原图留在每个项目里，把用途放在生成按钮前，把「对照原图」放在交付按钮旁。即使只需要一张横幅，也可以只做、只审、只下载这一张。

## 工作室界面

界面以暖调纸面与轻盈卡片层次替代硬边分割线，减少视觉割裂。顶部采用悬浮胶囊导航，首页的「新建项目」用来上传本次上新的商品照片，下方以四张流程卡片串联审核、出图、核对与交付，「查看项目档案」可以找回上次做到一半的素材。

![工作室首页，顶部为胶囊导航，中间左侧是新建项目和查看项目档案入口、右侧是香水样片，下方为四张制作流程卡片](doc/images/studio-home.webp)

## 四种成片分别怎么用

![同一只琥珀色香水瓶的四种构图，从左到右为白底商品主图、梳妆台场景图、左侧留白的横幅和竖版社媒广告图](doc/images/amber-four-uses.webp)

每个选中的用途生成一张。下面是工作室内置模板的默认画幅，点击名称可以看完整的制作要求。

| 用途 | 默认尺寸 | 交付前看哪里 |
| --- | --- | --- |
| [商品主图](src/features/product-images/skills/hero.skill.md) | 1024 × 1024 · 1:1 | 用于列表和搜索。缩到手机缩略图大小，仍应认得商品，四边完整，包装数量正确。 |
| [生活场景图](src/features/product-images/skills/lifestyle.skill.md) | 1536 × 1024 · 3:2 | 用于详情页。看商品在环境中的比例、接触阴影，以及道具会不会让人误以为随单附送。 |
| [品牌横幅图](src/features/product-images/skills/banner.skill.md) | 1536 × 864 · 16:9 | 用于首页和活动页。商品放在右侧，左侧约四成留给网页排标题和活动文案。 |
| [社媒广告图](src/features/product-images/skills/social.skill.md) | 1024 × 1280 · 4:5 | 用于手机信息流。用光线和明暗引导视线，缩小后仍应看得见商品标识。 |

## 从原图到交付

下面的项目用上方的透明香水瓶实拍作基准。顶部胶囊进度条标出当前所处阶段，左侧基准图卡片随滚动保持可见、方便核对瓶身，右侧用途卡片用画幅标签标出尺寸，当前已勾选商品主图和品牌横幅图，准备生成两张。

![透明香水瓶项目的制作页，顶部为四步胶囊进度条，左侧显示已就绪的商品基准图卡片，右侧的四种用途卡片中已勾选商品主图和品牌横幅图](doc/images/project-production.webp)

1. **建项目，选原图。** 首页点「新建项目」，给这次上新起个名字，上传一张有使用权的静态 JPEG、PNG 或 WebP，最大 8 MB。开始前先确认照片里的商品就是待售的款式和色号。
2. **确定基准图。** 点「开始原图审核」。审核通过即可选用途。背景或曝光可修时，先确认修复范围，再点「对照原图复审」。若瓶盖被裁掉、标识被手挡住，按审核意见补拍，在原项目换图后重新审核。
3. **选择这次要做的图。** 工作室显示每种用途的画幅和进度，之后还能补选。某张生成失败可以单独重做。已有图片但终审中断时，点「仅重试终审」可沿用这张图。
4. **逐张审片，下载 WebP。** 终审完成后点「对照原图」，两边的图片都能打开大图。先看轮廓、颜色和材质，再读商标与包装小字。确认无误点「确认可交付」，有问题点「退回此图」。模型建议退回时，编辑仍可选「仍然保留并交付」，系统会同时保留模型意见和人工决定。放行无需备注，之后可以撤回下载权限，已下载的文件仍由接收者保留。

**回来继续做。** 同一浏览器可在项目档案中按名称搜索，查看图片、审核意见和交付状态。生产站点使用团队入口凭据，项目访问权绑定浏览器 Cookie。清除 Cookie 或换设备会失去原项目入口。首页的「单图预审」适合临时看一张照片，完整制作和交付请从项目进入。

## 在本地运行

准备 Node.js（22.x 从 22.13 起，或 24 及以上）和一个已创建、允许建表的 PostgreSQL 开发库。CI 使用 Node.js 24 和 PostgreSQL 17。在仓库根目录安装依赖，首次配置时复制环境文件。

```bash
npx --yes pnpm@11.25.0 install --frozen-lockfile
cp -n .env.example .env.dev
```

在 `.env.dev` 填入实际的 `DATABASE_URL`。要运行模型审核、修复和生成，还需填入服务端的 `OPENAI_API_KEY`。只建项目、浏览已有档案可以先不配模型密钥。已经初始化仓库专用 Postgres.app 集群的 Mac 可用 `npm run db:dev:start` 唤起该库，其他机器直接连接自己的 PostgreSQL 即可。

```bash
npm run db:check
npm run db:migrate
npm run dev
```

打开[本地工作室](http://127.0.0.1:3000)，可以直接选用上面的实拍样本。开发服务默认只监听本机。

### 配置项

| 变量 | 何时设置 |
| --- | --- |
| `DATABASE_URL` | 开发、测试和生产使用独立数据库。运行时和迁移连接同一套环境的库。 |
| `OPENAI_API_KEY` | 调用模型时图片会发送到配置的模型服务。请先确认素材授权，密钥只保存在服务端。 |
| `OPENAI_IMAGE_MODEL`、`OPENAI_REVIEW_MODEL` | 账户需要覆盖内置模型名时设置。图像模型需支持编辑、所选尺寸和 WebP 输出，审核模型需支持图像输入与结构化输出。 |
| `WORKBENCH_USER`、`WORKBENCH_PASSWORD` | 生产站点的 HTTP Basic 凭据，仅经 HTTPS 对外使用。本地开发可将两项留空。 |
| `WORKBENCH_BASE_PATH` | 构建时设置。现有生产地址使用 `/workbench`，改前缀需要重新构建。 |
| `WORKBENCH_SKILLS_DIR` | 保存制作规范和审核规则的覆盖文件。开发环境可在「制作指南」中编辑，生产页面只读。部署时把需要保留的规则放在跨版本目录。 |

完整示例见 [.env.example](.env.example)。真实数据库连接、模型密钥和入口密码均不应进入 Git 或发布包。

## 实现与维护

| 从哪里读 | 负责什么 |
| --- | --- |
| [工作室首页](src/features/studio) · [项目界面](src/features/projects/view) | 建项目、搜索档案、确认基准图、选用途和成片对照。 |
| [原图审核与修复](src/features/main-image) · [出图与终审](src/features/product-images) | Markdown 制作规范、模型请求、按用途生成，以及原图与成片的核对规则。 |
| [项目 API](src/app/api/projects) · [任务处理](src/features/projects/server) | 校验项目归属，保存流程状态，调度任务，控制下载权限。 |
| [数据模型](prisma/schema.prisma) · [SQL 迁移](prisma/migrations) | PostgreSQL 保存审核用原图、修复基准图、成片、模板快照和人工决定。工作台会校正方向并将上传图片转成 WebP，原始拍摄文件请另存。 |

**任务恢复。** 同一数据库最多同时执行 4 个任务，每个项目最多同时制作 2 张成片。standalone 服务启动后会继续处理未认领的队列，无需让页面保持打开。如果模型调用中途断开，5 分钟租约到期后可重试。候选图已生成时可保留图片、单独重审。需要外部接管队列时，设置 `WORKBENCH_QUEUE_SWEEP=0` 可关闭定时巡检。

**验证。** 下列流程与 [GitHub Actions](.github/workflows/workbench.yml) 一致。集成测试需要提前建立名称以 `_test` 结尾的独立测试库，请把示例连接替换为自己的值。

```bash
npm run lint
npm run typecheck
npm run db:validate
WORKBENCH_BASE_PATH=/workbench npm run build
bash deploy/package-standalone.sh
TEST_DATABASE_URL=postgresql://USER:PASSWORD@127.0.0.1:5432/studio_test npm run test:workflow
```

测试使用本地模型替身，覆盖补拍、修复复审、单张重试、人工放行、撤回、版本冲突、重启恢复和访问隔离。实际画质、商品保真度与耗时需用获授权的素材按[工作流验收清单](doc/工作流验收.md)另行抽检。

**部署与备份。** 合并到 `main` 会触发现有部署。Ubuntu 主机上由 [systemd](deploy/product-image-workbench.service) 启动 standalone，[Nginx](deploy/workbench.nginx.conf) 通过 HTTPS 转发 `/workbench`。发布前在 `/etc/product-image-workbench/.env.product` 设置独立数据库、模型和入口凭据。Nginx 与应用使用同一组入口凭据，可用 [install-login.py](deploy/install-login.py) 安装或轮换。输入文件权限设为 `0600`，仅含用户名和密码两行环境变量。

```bash
sudo python3 deploy/install-login.py < .env.studio-login
```

首次安装反向代理配置时先运行 `nginx -t`，检查通过后重载 Nginx。凭据轮换后重启应用以读取新值。[发布脚本](deploy/receive-release.sh)切换版本后检查 `/workbench/api/health`，该接口检查数据库表和生产入口凭据，不调用模型。探活失败会尝试恢复上一版程序，已执行的数据库迁移仍保留。新增迁移时保留已发布的 SQL，并确保上一版程序仍可运行。

用 `pg_dump -Fc` 备份项目数据库，并单独备份 `WORKBENCH_SKILLS_DIR`。恢复演练先用 `pg_restore` 写入独立库，再用对应版本的应用打开样片、核对决定和下载权限。数据库备份含私有商品图片，应按生产数据保护。
