/**
 * 手机号校验
 * @param phone - 手机号字符串
 * @returns 校验结果，true表示有效
 */
export function validatePhone(phone: string): boolean {
  const phoneRegex = /^1[3-9]\d{9}$/;
  return phoneRegex.test(phone);
}

/**
 * 必填校验
 * @param value - 待校验的值
 * @returns 校验结果，true表示非空
 */
export function validateRequired(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

/**
 * 时间范围校验
 * @param start - 开始时间，格式为 'HH:mm'
 * @param end - 结束时间，格式为 'HH:mm'
 * @returns 校验结果，true表示结束时间晚于开始时间
 */
export function validateTimeRange(start: string, end: string): boolean {
  const timeRegex = /^([01]?\d|2[0-3]):[0-5]\d$/;

  if (!timeRegex.test(start) || !timeRegex.test(end)) {
    return false;
  }

  const parseTime = (time: string): number => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const startMinutes = parseTime(start);
  const endMinutes = parseTime(end);

  return endMinutes > startMinutes;
}
