# 班级 DDL 看板接口约定（v1 草案）

拿到分享链接即可查看看板和订阅日历。修改 DDL 时，服务端每次都要校验该看板的编辑码。“我已完成”只存在当前浏览器的 localStorage，按看板和 DDL 区分，不上传、不影响订阅。

## 通用规则

有请求体时使用 UTF-8 JSON 对象，发送 `Content-Type: application/json`。只接受各接口列出的字段。成功响应默认是 JSON，204 没有响应体，日历成功时返回 iCalendar。所有错误都返回 JSON，例如 HTTP 400 的响应如下。

```json
{"error":{"code":"INVALID_INPUT","message":"截止时间必须包含时区偏移，例如 +08:00。"}}
```

| HTTP | error.code | 含义 |
| --- | --- | --- |
| 400 | INVALID_INPUT | JSON 无法解析、字段缺失或多余、类型或取值不符合要求、路径参数格式错误 |
| 401 | INVALID_EDIT_CODE | 编辑码缺失或错误，两种情况统一提示“编辑码无效。” |
| 404 | BOARD_NOT_FOUND | 找不到看板 |
| 404 | DDL_NOT_FOUND | 当前看板中找不到该 DDL，包括编号属于其他看板的情况 |

| 字段 | 校验规则 |
| --- | --- |
| 路径中的 `id`、`ddlId` | 分别为看板编号和 DDL 编号。长度均为 1–64 个字符、区分大小写，只含英文字母、数字、下划线或短横线。由服务端生成，客户端原样使用 |
| `name`、`course` | 字符串，去除首尾空白后各为 1–40 个 Unicode 码点 |
| `content` | 字符串，去除首尾空白后为 1–200 个 Unicode 码点 |
| `dueAt` | 字符串，格式为 `YYYY-MM-DDTHH:mm:ss±HH:mm`，日期、时间及偏移必须有效。零偏移写作 `+00:00`。缺少数字偏移、只写日期、使用 Z 或不存在的日期均返回 400。允许今天到期和已过期的时间 |

服务端将不同偏移的截止时间换算到同一时刻对应的北京时间，统一按固定宽度的 `+08:00` 格式保存和返回。这样按文本排序也能得到正确的时间顺序。例如 `2026-12-20T15:59:00+00:00` 返回 `2026-12-20T23:59:00+08:00`。

### 编辑码

服务端使用安全随机数生成至少 16 位的编辑码，排除易混字符（如 0、O、1、I、l）。仅在创建看板时返回一次明文，创建响应加 `Cache-Control: no-store`。客户端通过请求头 `X-Edit-Code` 原样发送，区分大小写。禁止将编辑码写入 URL、请求体、日志或日历。

每个看板独立生成 16 字节随机盐。将盐的原始字节与编辑码的 UTF-8 字节依次拼接，计算 SHA-256。将算法标识、盐和摘要以 `sha256$<盐的十六进制>$<摘要的十六进制>` 存入同一个字段。此方案用于服务端生成的高熵随机码。校验时用相同的盐重新计算，以常量时间比较固定长度摘要。验证成功不会建立会话。

## 1. 创建看板

**POST /api/boards** · 无需编辑码。请求体只含必填的 `name`（1–40 字）。

```json
{"name":"示例班级"}
```

**201 Created** · `shareUrl` 为站点下的绝对地址，路径为 `/b/{id}`。示例中的编辑码仅为占位符。

```json
{"id":"b7Qp3xN9Ks","name":"示例班级","editCode":"<仅创建时返回>","shareUrl":"https://example.org/b/b7Qp3xN9Ks"}
```

错误为 400 INVALID_INPUT（请求体或名称不合法）。

## 2. 查看看板

**GET /api/boards/{id}** · 无需编辑码，无请求体。校验看板编号。

**200 OK**

```json
{
  "id":"b7Qp3xN9Ks",
  "name":"示例班级",
  "ddls":[
    {"id":"d9Km2s","course":"高等数学","content":"提交第三章习题","dueAt":"2026-12-20T23:59:00+08:00"}
  ]
}
```

按 `dueAt` 升序返回全部记录，含已过期项。没有记录时返回 `"ddls":[]`。前端统一按北京时间展示、计算剩余天数并折叠过期项，不随设备时区变化。

错误为 400 INVALID_INPUT（编号格式错误）、404 BOARD_NOT_FOUND。

## 3. 验证编辑码

**POST /api/boards/{id}/verify** · 需要 `X-Edit-Code`，无请求体。校验看板编号及对应编辑码。

**204 No Content**，响应体为空。

错误为 400 INVALID_INPUT（编号格式错误）、401 INVALID_EDIT_CODE、404 BOARD_NOT_FOUND。

## 4. 新增 DDL

**POST /api/boards/{id}/ddls** · 需要 `X-Edit-Code`。校验看板编号。以下三项全部必填，课程 1–40 字，内容 1–200 字，截止时间必须带数字偏移。

```json
{"course":"高等数学","content":"提交第三章习题","dueAt":"2026-12-20T23:59:00+08:00"}
```

**201 Created** · 返回新增的完整条目。

```json
{"id":"d9Km2s","course":"高等数学","content":"提交第三章习题","dueAt":"2026-12-20T23:59:00+08:00"}
```

错误为 400 INVALID_INPUT（编号或请求体不合法）、401 INVALID_EDIT_CODE、404 BOARD_NOT_FOUND。

## 5. 修改 DDL

**PATCH /api/boards/{id}/ddls/{ddlId}** · 需要 `X-Edit-Code`。校验两个编号。请求体至少含 `course`、`content`、`dueAt` 中的一项，所传字段沿用新增规则。未传字段保持原值，空对象和 null 值均不接受。

```json
{"dueAt":"2026-12-21T23:59:00+08:00"}
```

**200 OK** · 返回修改后的完整条目。

```json
{"id":"d9Km2s","course":"高等数学","content":"提交第三章习题","dueAt":"2026-12-21T23:59:00+08:00"}
```

错误为 400 INVALID_INPUT（编号或请求体不合法）、401 INVALID_EDIT_CODE、404 BOARD_NOT_FOUND 或 DDL_NOT_FOUND。

## 6. 删除 DDL

**DELETE /api/boards/{id}/ddls/{ddlId}** · 需要 `X-Edit-Code`，无请求体。校验两个编号，只删除当前看板内的指定条目。

**204 No Content**，响应体为空。

错误为 400 INVALID_INPUT（编号格式错误）、401 INVALID_EDIT_CODE、404 BOARD_NOT_FOUND 或 DDL_NOT_FOUND。重复删除返回 404 DDL_NOT_FOUND。

## 7. 订阅日历

**GET /api/boards/{id}/calendar.ics** · 无需编辑码，无请求体。校验看板编号。

**200 OK** · `Content-Type: text/calendar; charset=utf-8`。以下示例对应第 5 节修改后的条目。

```text
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//DDL Board//Class Deadlines//ZH
X-WR-CALNAME:示例班级
X-PUBLISHED-TTL:PT1H
REFRESH-INTERVAL;VALUE=DURATION:PT1H
BEGIN:VEVENT
UID:b7Qp3xN9Ks.d9Km2s@ddl-board
DTSTAMP:20261216T080000Z
LAST-MODIFIED:20261216T080000Z
DTSTART:20261221T155900Z
SUMMARY:高等数学：提交第三章习题
DESCRIPTION:提交第三章习题
END:VEVENT
END:VCALENDAR
```

在 VCALENDAR 中用 `X-WR-CALNAME` 指定看板名（`name`），供支持该扩展的客户端显示。每次返回全量日历，每条 DDL 对应一个 VEVENT。空看板保留 VCALENDAR 外层及版本和产品标识。按 [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545) 生成，使用 CRLF 换行、每行最多 75 个 UTF-8 字节（含续行开头的一个空格，不含 CRLF），折行时保留完整字符，对文本中的反斜杠、逗号、分号和换行做转义。

| VEVENT 属性 | 来源 |
| --- | --- |
| UID | `{id}.{ddlId}@ddl-board`，与域名、标题和截止时间无关，修改时保持不变 |
| DTSTART | `dueAt` 转成 UTC，按示例格式输出。事件标记截止瞬间，省略 `DTEND` 和 `DURATION`，结束时间默认为开始时间 |
| SUMMARY | `{course}：{content}`，中间使用中文全角冒号 |
| DESCRIPTION | `content` |
| DTSTAMP、LAST-MODIFIED | `updated_at` 转成 UTC。创建时取创建时间，修改时更新，重复拉取不改变 |

待用安卓手机实测日历订阅。如果瞬时事件不显示，再改为 `DTSTART` 取截止前 30 分钟、`DTEND` 取截止时间。

修改后在同一订阅地址返回相同 UID 和更新后的时间及内容，删除后从全量日历移除。`X-PUBLISHED-TTL` 和 `REFRESH-INTERVAL` 建议每小时刷新，实际周期由客户端决定，单次导入文件不会自动刷新。

错误为 400 INVALID_INPUT（编号格式错误）、404 BOARD_NOT_FOUND，均返回 JSON。

## 8. 删除看板

**DELETE /api/boards/{id}** · 需要请求头 `X-Edit-Code`，无请求体。编号须符合通用规则。第一版持有编辑码即可删除看板，面向全班开放前再引入单独的管理码。

**204 No Content**，响应体为空。服务端验码后通过一次 D1 批处理先删除该看板的所有 DDL，再删除看板。任一步失败都会回滚。**删除成功后不可恢复**，其他看板不受影响。

| HTTP | error.code | 原因 |
| --- | --- | --- |
| 400 | INVALID_INPUT | 编号格式错误或超过 64 个字符 |
| 401 | INVALID_EDIT_CODE | 编辑码缺失或无效 |
| 404 | BOARD_NOT_FOUND | 看板不存在或已删除 |

删除后，`GET /api/boards/{id}` 和重复删除均返回 404。`GET /api/boards/{id}/calendar.ics` 也对已删除的看板返回 404。

仅对本地临时看板运行，替换下列占位符。

```powershell
curl.exe -i -X DELETE -H "X-Edit-Code: <编辑码>" "http://localhost:3000/api/boards/<看板编号>"
```

## D1 存储约定（仅设计）

- `boards` 使用 `id TEXT PRIMARY KEY`（随机约 10 位，URL 安全）、`name TEXT`、`edit_code_hash TEXT`、`created_at TEXT`。
- `ddls` 使用 `id TEXT PRIMARY KEY`、`board_id TEXT REFERENCES boards(id)`、`course TEXT`、`content TEXT`、`due_at TEXT`、`created_at TEXT`、`updated_at TEXT`。
- 看板按主键查找。所有 DDL 读取和写入都限定 `board_id`，单条操作同时匹配 DDL 编号。列表和日历按 `board_id` 筛选后按 `due_at` 升序读取，使用以下联合索引。

```sql
CREATE INDEX idx_ddls_board_due ON ddls(board_id, due_at);
```

## 本地自测

使用 Node.js 24 运行 `node --test app/api/_lib/calendar.test.mjs` 可单独验证日历格式。

在 api 工作树的实际目录中运行（Windows 下请避开目录联接，以免 Turbopack 拼错路径），先执行 `npx wrangler d1 migrations apply ddl-board --local`，再运行 `npm run dev`。另开 PowerShell 7 窗口，按终端显示的端口调整下方地址。示例中的 `$board.editCode` 代指本次创建返回的编辑码，不要把实际值写进文档或日志。

```powershell
$base = 'http://localhost:3000/api/boards'
$json = 'Content-Type: application/json'
$board = curl.exe -sS -H $json -d '{"name":"示例班级"}' "$base" | ConvertFrom-Json
$url = "$base/$($board.id)"
$auth = "X-Edit-Code: $($board.editCode)"
curl.exe -i -X POST -H $auth "$url/verify"  # 204
curl.exe -i -X POST -H 'X-Edit-Code: <wrong-code>' "$url/verify"  # 401

$bad = '{"course":"数学","content":"习题","dueAt":"2026-12-20T23:59:00"}'
curl.exe -i -H $auth -H $json -d $bad "$url/ddls"  # 400
$data = '{"course":"数学","content":"习题","dueAt":"2026-12-20T15:59:00+00:00"}'
$ddl = curl.exe -sS -H $auth -H $json -d $data "$url/ddls" | ConvertFrom-Json
$item = "$url/ddls/$($ddl.id)"
curl.exe -i "$url/calendar.ics"  # 200，DTSTART:20261220T155900Z
curl.exe -fsS "$url/calendar.ics" -o "$env:TEMP/ddl-$($board.id).ics"
curl.exe -i "$url"  # 200，截止时间应为 2026-12-20T23:59:00+08:00
curl.exe -i -X PATCH -H $auth -H $json -d '{"content":"第三章习题"}' "$item"  # 200
curl.exe -i -X DELETE -H $auth "$item"  # 204
curl.exe -i "$url"  # 200，ddls 应为空数组
curl.exe -i "$url/calendar.ics"  # 200，有 VCALENDAR、无 VEVENT
# 重新添加一条 DDL，验证非空看板也能删除。仅使用本轮新建的本地看板。
curl.exe -i -H $auth -H $json -d $data "$url/ddls"  # 201
curl.exe -i -X DELETE -H 'X-Edit-Code: <wrong-code>' "$url"  # 401
curl.exe -i "$url"  # 200，条目仍在
curl.exe -i -X DELETE -H $auth "$url"  # 204，不可恢复
curl.exe -i "$url"  # 404
curl.exe -i -X DELETE -H $auth "$url"  # 404
curl.exe -i "$url/calendar.ics"  # 404，JSON 错误 BOARD_NOT_FOUND
Remove-Variable auth, board
```
