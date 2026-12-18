import test from "node:test";
import assert from "node:assert/strict";
import { calendar } from "./calendar.ts";

const board = { id: "abc", name: "一班" };
const entry = {
  id: "xyz", course: "数学", content: "习题",
  due_at: "2026-12-21T00:15:00+08:00",
  updated_at: "2026-12-16T08:00:00.123Z",
};

test("空看板保留日历外层和名称", () => {
  const result = calendar(board, []);
  assert.ok(result.startsWith("BEGIN:VCALENDAR\r\n"));
  assert.ok(result.includes("X-WR-CALNAME:一班\r\n"));
  assert.ok(result.endsWith("END:VCALENDAR\r\n"));
  assert.ok(!result.includes("VEVENT"));
});

test("跨日换算 UTC，更新后 UID 不变且事件无时长", () => {
  for (const content of ["习题", "新习题"]) {
    const result = calendar(board, [{ ...entry, content }]);
    assert.ok(result.includes("UID:abc.xyz@ddl-board\r\n"));
    assert.ok(result.includes("DTSTART:20261220T161500Z\r\n"));
    assert.ok(result.includes("DTSTAMP:20261216T080000Z\r\nLAST-MODIFIED:20261216T080000Z\r\n"));
    assert.doesNotMatch(result, /^(DTEND|DURATION):/m);
  }
});

test("转义名称、课程、内容中的标点和换行", () => {
  const result = calendar({ ...board, name: "甲,乙" }, [
    { ...entry, course: "甲;乙", content: "a\\b,c;d\r\nEND:VEVENT" },
  ]);
  assert.ok(result.includes("X-WR-CALNAME:甲\\,乙\r\n"));
  const escaped = "a\\\\b\\,c\\;d\\nEND:VEVENT";
  assert.ok(result.includes("SUMMARY:甲\\;乙：" + escaped + "\r\nDESCRIPTION:" + escaped + "\r\n"));
});

test("中英文与四字节字符折行后可无损展开", () => {
  const content = "中文📚a".repeat(50);
  const result = calendar(board, [{ ...entry, content }]);
  assert.ok(result.includes("\r\n "));
  for (const line of result.split("\r\n")) {
    assert.ok(Buffer.byteLength(line) <= 75);
    assert.doesNotMatch(line, /[\r\n]/);
  }
  const unfolded = result.replaceAll("\r\n ", "");
  assert.ok(unfolded.includes("SUMMARY:数学：" + content + "\r\nDESCRIPTION:" + content + "\r\n"));
});
