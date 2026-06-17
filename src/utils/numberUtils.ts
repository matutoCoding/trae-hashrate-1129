/**
 * 格式化金额（保留2位小数）
 * @param amount - 金额数值
 * @param prefix - 前缀，默认为 '¥'
 * @returns 格式化后的金额字符串
 */
export function formatCurrency(amount: number, prefix: string = '¥'): string {
  return `${prefix}${roundToTwo(amount).toFixed(2)}`;
}

/**
 * 四舍五入到2位小数
 * @param num - 原始数值
 * @returns 四舍五入后的数值
 */
export function roundToTwo(num: number): number {
  return Math.round(num * 100) / 100;
}

/**
 * 计算百分比
 * @param part - 部分值
 * @param total - 总值
 * @param decimals - 保留小数位数，默认为2
 * @returns 百分比数值
 */
export function calculatePercentage(part: number, total: number, decimals: number = 2): number {
  if (total === 0) return 0;
  const percentage = (part / total) * 100;
  const factor = Math.pow(10, decimals);
  return Math.round(percentage * factor) / factor;
}
