/**
 * 获取本地存储
 * @param key - 存储键名
 * @returns 解析后的值，若不存在或解析失败则返回 null
 */
export function getLocalStorage<T>(key: string): T | null {
  try {
    const item = localStorage.getItem(key);
    if (item === null) return null;
    return JSON.parse(item) as T;
  } catch {
    return null;
  }
}

/**
 * 设置本地存储
 * @param key - 存储键名
 * @param value - 要存储的值
 */
export function setLocalStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    console.error(`Failed to set localStorage item: ${key}`);
  }
}

/**
 * 删除本地存储
 * @param key - 存储键名
 */
export function removeLocalStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    console.error(`Failed to remove localStorage item: ${key}`);
  }
}
