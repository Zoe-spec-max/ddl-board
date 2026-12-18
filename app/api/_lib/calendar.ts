export type CalendarEntry = {
  id: string;
  course: string;
  content: string;
  due_at: string;
  updated_at: string;
};

function escapeText(value: string) {
  return value.replace(/[\\;,]/g, "\\$&").replace(/\r\n?|\n/g, "\\n");
}

function utc(value: string) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

const encoder = new TextEncoder();

function fold(line: string) {
  const bytes = encoder.encode(line);
  if (bytes.length <= 75) return line;

  const decoder = new TextDecoder("utf-8", { ignoreBOM: true });
  const parts: string[] = [];
  let start = 0;
  while (start < bytes.length) {
    // 续行的空格占 1 字节。遇到 UTF-8 后续字节时退回到字符开头。
    let end = Math.min(start + (start === 0 ? 75 : 74), bytes.length);
    while (end < bytes.length && (bytes[end] & 0xc0) === 0x80) end--;
    parts.push(decoder.decode(bytes.subarray(start, end)));
    start = end;
  }
  return parts.join("\r\n ");
}

export function calendar(board: { id: string; name: string }, entries: CalendarEntry[]) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DDL Board//Class Deadlines//ZH",
    "X-WR-CALNAME:" + escapeText(board.name),
    "X-PUBLISHED-TTL:PT1H",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
  ];
  for (const entry of entries) {
    const modified = utc(entry.updated_at);
    const content = escapeText(entry.content);
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + board.id + "." + entry.id + "@ddl-board",
      "DTSTAMP:" + modified,
      "LAST-MODIFIED:" + modified,
      "DTSTART:" + utc(entry.due_at),
      "SUMMARY:" + escapeText(entry.course) + "：" + content,
      "DESCRIPTION:" + content,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
