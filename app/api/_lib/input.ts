import { invalid } from "./api";

async function body(request: Request, fields: string[]): Promise<Record<string, unknown>> {
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") invalid("请发送 JSON 请求体。");
  const data = await request.json().catch(() => invalid("JSON 格式错误。"));
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    invalid("请求体必须是 JSON 对象。");
  }
  const keys = Object.keys(data);
  if (!keys.length || keys.some((key) => !fields.includes(key))) {
    invalid("请求体为空或包含未知字段。");
  }
  return data as Record<string, unknown>;
}

function text(value: unknown, label: string, max: number) {
  const result = typeof value === "string" ? value.trim() : "";
  if (!result || [...result].length > max) invalid(`${label}须为 1–${max} 字。`);
  return result;
}

function beijing(value: unknown) {
  const format = /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d[+-](?:[01]\d|2[0-3]):[0-5]\d$/;
  if (typeof value !== "string" || !format.test(value)) {
    invalid("截止时间须包含日期、时分秒和数字时区偏移，例如 +08:00。");
  }
  // Date.parse 会把 2 月 30 日等日期自动进位，先核对原始日历日期。
  const day = value.slice(0, 10);
  const midnight = new Date(day + "T00:00:00Z");
  if (!Number.isFinite(midnight.getTime()) || !midnight.toISOString().startsWith(day)) {
    invalid("截止日期不存在。");
  }
  const local = new Date(Date.parse(value) + 8 * 3600000).toISOString();
  if (local.length !== 24) invalid("截止时间超出范围。");
  return local.slice(0, 19) + "+08:00";
}

export async function boardName(request: Request) {
  const data = await body(request, ["name"]);
  return text(data.name, "看板名称", 40);
}

export async function ddlInput(request: Request) {
  const data = await body(request, ["course", "content", "dueAt"]);
  const patch = request.method === "PATCH";
  return {
    course: patch && !("course" in data) ? null : text(data.course, "课程", 40),
    content: patch && !("content" in data) ? null : text(data.content, "内容", 200),
    dueAt: patch && !("dueAt" in data) ? null : beijing(data.dueAt),
  };
}
