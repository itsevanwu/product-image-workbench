# Stillroom Studio

[简体中文](README.md) · **English**　　[Open the studio ↗](https://wuxuefeng.cloud/workbench/open/en) (sign-in required) · [Public preview](https://wuxuefeng.cloud/?lang=en#work) · [Run locally](#run-locally)

A fragrance launches tomorrow. The store needs a square photo for search and a wide banner with room for a headline on the left. You have one photo of the bottle.

**Stillroom Studio** turns that photo into a set of product images. Put each one next to the original before you approve it. The light can move across the room. The width of the cap, the tint of the glass and the little “N° 01” on the label should all match.

![Four compositions of an amber perfume bottle, shown as a listing image, a lifestyle shot, a banner and a social ad](doc/images/amber-four-uses.webp)

## One bottle, four briefs

Choose just the shots you need today. Each selection produces one image. When the social team comes back next week, open the same project and add the extra shot. Each link below opens the full brief.

| Shot | Default size | What to look for |
| --- | --- | --- |
| [Listing image](src/features/product-images/skills/hero.en.skill.md) | 1:1 · 1024 × 1024 | At the size of a search thumbnail, can you still recognize the bottle and read the logo? |
| [Lifestyle shot](src/features/product-images/skills/lifestyle.en.skill.md) | 3:2 · 1536 × 1024 | Does the bottle sit naturally on the vanity? Could a shopper think the tray comes with it? |
| [Brand banner](src/features/product-images/skills/banner.en.skill.md) | 16:9 · 1536 × 864 | Try a headline in the left 40%. Is it easy to read with the whole bottle in view on the right? |
| [Social ad](src/features/product-images/skills/social.en.skill.md) | 4:5 · 1024 × 1280 | Cover the top and bottom with feed controls. Is the brand still visible in the center? |

## Try it with the sample

Start with the [amber bottle](public/studio/amber-study.webp) or a product photo you have permission to use. Choose one still JPEG, PNG or WebP file up to 8 MB.

1. **Start a new project.** Drop in the photo and name the launch. For a one-off check, use **Quick review** in the footer. That tool leaves the results out of your projects.
2. **Review the original.** For a distracting background, confirm what to retouch and check the result against the original. If the top of the cap is missing, take a new photo and replace it in the same project.
3. **Pick two shots.** The project below has **Listing image** and **Brand banner** selected. Once you submit them, you can close the tab and find the project by name later.

![The English project screen with an approved amber bottle reference and two selected shots, a listing image and a brand banner](doc/images/project-production-en.webp)

**Finish with “Compare with original”.** Open the images at full size. Follow the shoulder of the bottle, then read the label again. Once the final review is in, choose **Approve for delivery** to download a WebP. If one image misses the brief, reject and regenerate just that one.

<details>
<summary>See the studio home screen</summary>

![English home screen with the new project button, project archive, language switcher and four production steps](doc/images/studio-home-en.webp)

</details>

<details>
<summary>Which photos would you send back for a reshoot?</summary>

| [Clear perfume bottle](data/main-image-review-samples/04-transparent-perfume-bottle.jpg) | [Cropped nail polish cap](data/main-image-review-samples/08-nail-polish-cropped-cap.jpg) | [Four shades side by side](data/main-image-review-samples/12-opi-nail-polish-assortment.jpg) |
| --- | --- | --- |
| See if you can trace the edge of the glass against the wood grain. | Part of the cap is outside the frame. Take another photo. | Selling just one shade? Photograph that bottle on its own. |

Photos by Santeri Viinamäki, Romina Campos and Ruth Johnston, respectively. [All 12 photos and licenses](data/main-image-review-samples/README.md) · [Design notes in Chinese](doc/产品灵感.md)

</details>

## Questions that come up on a shoot

**The image is ready but the review failed.** Choose **Retry review only** to keep the image. If the model recommends rejection, you can still **Approve anyway**. The project keeps both the model’s findings and your decision. Revoking approval blocks future downloads. It cannot recall copies already saved.

**Where did my project go on another computer?** The studio has a team login, but project access follows a cookie in the browser that created the project. Clearing it loses that access. Keep your camera originals separately. The studio corrects orientation, scales down large uploads and converts them to WebP.

**Can I switch languages mid-project?** Yes. Use the switch in the top right. Your browser remembers the choice. New reviews request feedback in the language selected at submission. Existing notes and project names keep their original wording. Built-in guides are available in both languages. Edits are shared across the studio and apply to future calls.

## Run locally

Use Node.js 22.x starting at 22.13, or Node.js 24 or later. Create a PostgreSQL development database with permission to create tables. CI uses Node.js 24 and PostgreSQL 17.

```bash
git clone https://github.com/itsevanwu/product-image-workbench.git
cd product-image-workbench
npx --yes pnpm@11.25.0 install --frozen-lockfile
cp -n .env.example .env.dev
```

Set `DATABASE_URL` in `.env.dev`. You can create projects, browse the archive and edit guides without a model key. Review, retouching and generation require a server-side `OPENAI_API_KEY` and send images to the configured model provider.

```bash
npm run db:check
npm run db:migrate
npm run dev
```

Open the [local studio](http://127.0.0.1:3000/open/en). On a Mac with the repository’s Postgres.app cluster already initialized, use `npm run db:dev:start` to start that database first.

<details>
<summary>Configuration and default models</summary>

| Variable | What it controls |
| --- | --- |
| `DATABASE_URL` | Use separate databases for development, testing and production. Run migrations against the database for that environment. |
| `OPENAI_API_KEY` | Keep this on the server. Check that you have permission to send each image to the provider. |
| `OPENAI_REVIEW_MODEL` | Defaults to `gpt-6.1-terra`. Choose a model available to your account with image input and structured output. |
| `OPENAI_IMAGE_MODEL` | Defaults to `gpt-image-2.6-sunburst`. It must support image editing, the selected dimensions and WebP output. |
| `WORKBENCH_USER`, `WORKBENCH_PASSWORD` | HTTP Basic credentials for production over HTTPS. Leave both blank for local development. |
| `WORKBENCH_BASE_PATH` | Set at build time. Production uses `/workbench`. Rebuild after changing it. |
| `WORKBENCH_SKILLS_DIR` | Stores edited instructions. Defaults to `data/skills`. Choose a persistent directory across releases. |
| `WORKBENCH_QUEUE_SWEEP` | The standalone server checks for queued jobs by default. Set to `0` if another process handles them. |

See the [example environment file](.env.example). Keep real credentials, connection strings and keys out of Git and release bundles.

</details>

## Development and deployment

| Area | Start here |
| --- | --- |
| Interface and languages | [Studio](src/features/studio) · [Project views](src/features/projects/view) · [Translations](src/i18n) |
| Photo workflow | [Review and retouching](src/features/main-image) · [Templates and final review](src/features/product-images) · [Guide editor](src/features/skills) |
| Projects and queue | [API](src/app/api/projects) · [Workers](src/features/projects/server) · [Schema](prisma/schema.prisma) · [Migrations](prisma/migrations) |

<details>
<summary>Run the same checks as CI</summary>

Create a dedicated database with a name ending in `_test`. Replace the example connection string below.

```bash
npm run lint
npm run typecheck
npm run db:validate
WORKBENCH_BASE_PATH=/workbench npm run build
bash deploy/package-standalone.sh
TEST_DATABASE_URL=postgresql://USER:PASSWORD@127.0.0.1:5432/studio_test npm run test:workflow
```

The [workflow tests](scripts/testing) use a local model fixture. They cover language selection, reshoots, retouching, individual retries, approvals, revocation, version conflicts, restarts and access isolation. For image quality and product fidelity, use authorized photos and the [manual checklist in Chinese](doc/工作流验收.md).

</details>

<details>
<summary>Deploy, recover jobs and back up the studio</summary>

[GitHub Actions](.github/workflows/workbench.yml) checks pushes to `dev` and builds and deploys merges to `main`. [systemd](deploy/product-image-workbench.service) runs the standalone server. [Nginx](deploy/workbench.nginx.conf) forwards HTTPS requests under `/workbench`. Production settings live in `/etc/product-image-workbench/.env.product`.

Nginx and the app use the same credentials. The [login installer](deploy/install-login.py) reads a file with mode `0600` containing just `WORKBENCH_USER` and `WORKBENCH_PASSWORD`, one per line. Test the first proxy configuration with `nginx -t` before reloading. Restart the app after rotating credentials.

```bash
sudo python3 deploy/install-login.py < .env.studio-login
```

Each database supports four concurrent jobs, with up to two outputs per project at a time. Unclaimed jobs resume after a restart. If a call was interrupted, retry it manually after its five-minute lease expires.

The [release script](deploy/receive-release.sh) checks `/workbench/api/health` for database tables and login configuration without calling a model. If the check fails, it attempts to restore the previous app. Applied migrations remain in place. Append backward-compatible SQL migrations and keep released files unchanged.

Back up the project database with `pg_dump -Fc` and save `WORKBENCH_SKILLS_DIR` separately. The database contains private images, template snapshots and review decisions. Rehearse recovery with `pg_restore` into an isolated database and verify images, decisions and download access.

</details>
