import { format, parseISO, differenceInHours, addDays, addWeeks, isSameDay, getDay } from 'date-fns';
import { zhCN } from 'date-fns/locale';

/**
 * 格式化日期
 * @param date - 日期对象、时间戳或ISO字符串
 * @param formatStr - 格式化字符串，如 'yyyy-MM-dd HH:mm:ss'
 * @returns 格式化后的日期字符串
 */
export function formatDate(date: Date | number | string, formatStr: string): string {
  const d = typeof date === 'string' ? parseISO(date) : new Date(date);
  return format(d, formatStr, { locale: zhCN });
}

/**
 * 解析时间字符串
 * @param timeStr - 时间字符串，如 'HH:mm' 或 'HH:mm:ss'
 * @returns 包含小时和分钟的对象
 */
export function parseTime(timeStr: string): { hours: number; minutes: number } {
  const parts = timeStr.split(':');
  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  return { hours, minutes };
}

/**
 * 计算时长（小时）
 * @param startTime - 开始时间，格式为 'HH:mm'
 * @param endTime - 结束时间，格式为 'HH:mm'
 * @returns 时长（小时，保留2位小数）
 */
export function calculateDuration(startTime: string, endTime: string): number {
  const start = parseTime(startTime);
  const end = parseTime(endTime);

  let startMinutes = start.hours * 60 + start.minutes;
  let endMinutes = end.hours * 60 + end.minutes;

  if (endMinutes < startMinutes) {
    endMinutes += 24 * 60;
  }

  const durationMinutes = endMinutes - startMinutes;
  return Math.round((durationMinutes / 60) * 100) / 100;
}

/**
 * 生成未来N周的日期
 * @param startDate - 开始日期
 * @param weeks - 周数
 * @returns 日期数组
 */
export function generateWeekDates(startDate: Date | string, weeks: number): Date[] {
  const start = typeof startDate === 'string' ? parseISO(startDate) : new Date(startDate);
  const dates: Date[] = [];
  const totalDays = weeks * 7;

  for (let i = 0; i < totalDays; i++) {
    dates.push(addDays(start, i));
  }

  return dates;
}

/**
 * 获取星期名称
 * @param day - 0-6（0为周日）或日期对象
 * @returns 星期名称，如 '周一'
 */
export function getDayOfWeekName(day: number | Date): string {
  const dayIndex = typeof day === 'number' ? day : getDay(day);
  const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return dayNames[dayIndex];
}

/**
 * 判断是否今天
 * @param date - 日期对象、时间戳或ISO字符串
 * @returns 是否为今天
 */
export function isToday(date: Date | number | string): boolean {
  const d = typeof date === 'string' ? parseISO(date) : new Date(date);
  return isSameDay(d, new Date());
}

/**
 * 日期加减
 * @param date - 日期对象、时间戳或ISO字符串
 * @param days - 天数，正数为加，负数为减
 * @returns 计算后的日期对象
 */
export function addDaysToDate(date: Date | number | string, days: number): Date {
  const d = typeof date === 'string' ? parseISO(date) : new Date(date);
  return addDays(d, days);
}

export { addWeeks };
