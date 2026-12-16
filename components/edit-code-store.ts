// 在本机浏览器里记住某个看板的编辑码，省得每次改 DDL 都重新输入。
// 只存在这台设备的 localStorage 里，不上传；公用电脑上不要勾选"记住"。

function key(boardId: string) {
  return `ddl-board:code:${boardId}`;
}

export function saveEditCode(boardId: string, code: string) {
  try {
    localStorage.setItem(key(boardId), code);
  } catch {
    // 隐私模式等情况下存不了，就每次手动输入
  }
}

export function loadEditCode(boardId: string): string | null {
  try {
    return localStorage.getItem(key(boardId));
  } catch {
    return null;
  }
}

export function forgetEditCode(boardId: string) {
  try {
    localStorage.removeItem(key(boardId));
  } catch {
    // 忽略
  }
}
