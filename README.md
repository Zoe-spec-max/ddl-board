# 班级 DDL 看板

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-F38020?style=flat&logo=cloudflare&logoColor=white)

全班的作业和考试截止时间放在一处，一眼看出最近要交什么。

**在线使用：<https://ddl.zoespecmax.top>**

[English](#english)

## 功能

- **不用注册登录**：拿到链接就能看，有编辑码才能改。
- **按紧急程度排列**：分成“今天 / 这周 / 以后”三组，显示还剩多久，过期的自动折叠。
- **标记已完成**：打勾只保存在自己的浏览器里，不上传，也不影响别人。
- **订阅到手机日历**：每个看板有一个 `.ics` 订阅地址，看板有改动，日历会跟着更新。
- **我的看板**：首页列出这台设备上建过或打开过的看板，以及各自的待办数量。
- **深浅色模式**：跟随系统、浅色、深色三档。

时间一律按北京时间填写和显示，不随设备时区变化。

## 怎么用

1. 打开[首页](https://ddl.zoespecmax.top)，填班级名称，点“建看板”。
2. 保存好**编辑码**。它只显示一次，丢了无法找回，也不要发到群里。
3. 把**分享链接**发给同学，他们打开就能看。
4. 要增删改时，在看板页点“编辑”，输入编辑码。每条 DDL 填课程、内容和截止时间。
5. 想在日历里看，就到看板页下方的“订阅到手机日历”：iPhone 和 Mac 点一键订阅；安卓或电脑复制链接，在 Google 日历里选“添加日历 → 通过网址添加”。多久刷新一次由日历应用决定。

## 技术栈

| 部分 | 用的是什么 |
| --- | --- |
| 前端和接口 | Next.js 16（App Router）、React 19、TypeScript |
| 样式 | Tailwind CSS 4 |
| 数据库 | Cloudflare D1 |
| 部署 | Cloudflare Workers，通过 OpenNext 适配 |
| 自动检查 | GitHub Actions：每个 PR 和推送到 `main` 时跑 ESLint 和构建 |

编辑码由服务端随机生成，数据库里只存加盐后的 SHA-256 摘要，不存明文。

## 本地运行

需要 Node.js 24（和 CI 使用的版本一致）。

```bash
git clone https://github.com/Zoe-spec-max/ddl-board.git
cd ddl-board
npm ci
npx wrangler d1 migrations apply ddl-board --local
npm run dev
```

然后打开 <http://localhost:3000>。本地数据存在自己电脑上，不会动到线上的看板。

其他命令：

```bash
npm run lint       # 代码检查
npm run preview    # 构建后在本地的 Workers 环境里预览
node --test app/api/_lib/calendar.test.mjs    # 日历格式测试
```

## 部署一份自己的

1. 登录 Cloudflare，新建一个 D1 数据库：

   ```bash
   npx wrangler login
   npx wrangler d1 create ddl-board
   ```

2. 修改 `wrangler.jsonc`：把 `database_id` 换成上一步得到的编号，把 `routes` 里的域名换成自己的；没有域名就删掉 `routes`。
3. 建表并部署：

   ```bash
   npx wrangler d1 migrations apply ddl-board --remote
   npm run deploy
   ```

## 目录结构

```text
app/            页面
app/api/        接口：看板、DDL、编辑码校验、日历订阅
components/     界面组件和浏览器端逻辑
db/migrations/  D1 建表语句
docs/api.md     接口说明
```

接口的字段、错误码和示例见 [docs/api.md](docs/api.md)。

## 怎么做的

这个项目由我分派任务，两个 AI 编程工具分工写代码：Claude Code 写界面（`ui` 分支），Codex 写接口和数据库（`api` 分支）。两边先约定好 [接口说明](docs/api.md)，再各自开发，通过 Pull Request 合并到 `main`。

## English

**Class Deadline Board** keeps a class's assignment and exam deadlines in one place. Live at <https://ddl.zoespecmax.top> (the interface is in Chinese).

- No sign-up: anyone with the link can view a board, and only people with its edit code can change it.
- Deadlines are grouped into today, this week and later, and past ones are folded away.
- "Done" ticks stay in your own browser.
- Each board has an `.ics` feed you can subscribe to in a calendar app.

Built with Next.js, TypeScript and Tailwind CSS, running on Cloudflare Workers with a D1 database. To run it locally with Node.js 24:

```bash
npm ci
npx wrangler d1 migrations apply ddl-board --local
npm run dev
```
