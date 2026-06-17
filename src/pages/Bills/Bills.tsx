import { useState, useMemo, useEffect } from 'react';
import { Search, Calendar, Filter, Eye, CreditCard, RefreshCw, XCircle, ChevronUp, ChevronDown, FileText, ChevronRight, Users } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Table, TableHeader, TableBody, TableRow, TableCell } from '@/components/ui/Table';
import Modal from '@/components/ui/Modal';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { billService } from '@/services/billService';
import { formatDate } from '@/utils/dateUtils';
import { formatCurrency } from '@/utils/numberUtils';
import { cn } from '@/lib/utils';
import { usePeriodStore, useBookingStore, useCourtStore, useBillStore, useUserStore } from '@/store';
import type { Bill, BillStatus } from '@/mock/bills';
import BillDetail from './BillDetail';
import PaymentModal from './PaymentModal';

type SortField = 'billNo' | 'createdAt' | 'originalAmount' | 'finalAmount';
type SortOrder = 'asc' | 'desc';

const statusOptions = [
  { value: 'all', label: '全部状态' },
  { value: 'pending', label: '待支付' },
  { value: 'paid', label: '已支付' },
  { value: 'refunded', label: '已退款' },
  { value: 'cancelled', label: '已取消' },
  { value: 'overdue', label: '已逾期' },
];

const today = new Date();
const defaultStartDate = formatDate(new Date(today.getFullYear(), today.getMonth(), 1), 'yyyy-MM-dd');
const defaultEndDate = formatDate(today, 'yyyy-MM-dd');

export default function Bills() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [filteredBills, setFilteredBills] = useState<Bill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(defaultEndDate);
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  const [expandedRule, setExpandedRule] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [showMonthlyDetail, setShowMonthlyDetail] = useState(false);
  const [selectedMonthlyBill, setSelectedMonthlyBill] = useState<Bill | null>(null);

  const { rules } = usePeriodStore();
  const { bookings } = useBookingStore();
  const { courts } = useCourtStore();

  const periodSummary = useMemo(() => {
    const billStore = useBillStore.getState();
    
    return rules
      .filter((rule) => rule.status === 'active')
      .map((rule) => {
        const ruleBookings = bookings.filter(
          (b) => b.ruleId === rule.id && b.bookingDate.startsWith(selectedMonth) && b.status !== 'cancelled'
        );
        const ruleBills = bills.filter(
          (b) => ruleBookings.some((rb) => rb.id === b.bookingId)
        );

        const court = courts.find((c) => c.id === rule.courtId);
        const totalOriginal = ruleBills.reduce((s, b) => s + b.originalAmount, 0);
        const totalDiscount = ruleBills.reduce((s, b) => s + (b.discountAmount || 0), 0);
        const totalFinal = ruleBills.reduce((s, b) => s + b.finalAmount, 0);
        const totalPaid = ruleBills
          .filter((b) => b.status === 'paid')
          .reduce((s, b) => s + (b.paidAmount || b.finalAmount), 0);
        const totalUnpaid = ruleBills
          .filter((b) => b.status === 'pending' || b.status === 'overdue')
          .reduce((s, b) => s + b.finalAmount - (b.paidAmount || 0), 0);

        const participantNames = (rule.participantIds || [])
          .map((id) => useUserStore.getState().users.find((u) => u.id === id)?.realName)
          .filter(Boolean) as string[];

        const monthlyBill = billStore.getMonthlyBillByRuleAndMonth(rule.id, selectedMonth);

        return {
          ruleId: rule.id,
          ruleName: rule.name,
          courtName: court?.name || '未知球场',
          participantNames,
          participantIds: rule.participantIds || [],
          cycleType: rule.cycleType,
          bookingCount: ruleBookings.length,
          billCount: ruleBills.length,
          totalOriginal,
          totalDiscount,
          totalFinal,
          totalPaid,
          totalUnpaid,
          monthlyBill,
          bookingIds: ruleBookings.map((b) => b.id),
          details: ruleBills.map((bill) => ({
            bill,
            booking: ruleBookings.find((rb) => rb.id === bill.bookingId),
          })),
        };
      })
      .filter((s) => s.bookingCount > 0);
  }, [rules, bookings, bills, courts, selectedMonth]);

  useEffect(() => {
    loadBills();
  }, []);

  useEffect(() => {
    filterAndSortBills();
  }, [bills, searchKeyword, statusFilter, startDate, endDate, sortField, sortOrder]);

  const loadBills = () => {
    setIsLoading(true);
    try {
      const data = billService.getBillList();
      setBills(data);
    } catch (error) {
      console.error('加载账单列表失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterAndSortBills = () => {
    let result = [...bills];

    if (searchKeyword) {
      const keyword = searchKeyword.toLowerCase();
      result = result.filter(
        (bill) =>
          bill.billNo.toLowerCase().includes(keyword) ||
          bill.title.toLowerCase().includes(keyword) ||
          bill.description?.toLowerCase().includes(keyword)
      );
    }

    if (statusFilter !== 'all') {
      result = result.filter((bill) => bill.status === statusFilter);
    }

    if (startDate) {
      const start = new Date(startDate).toISOString();
      result = result.filter((bill) => bill.createdAt >= start);
    }

    if (endDate) {
      const end = new Date(endDate + 'T23:59:59.999').toISOString();
      result = result.filter((bill) => bill.createdAt <= end);
    }

    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'billNo':
          comparison = a.billNo.localeCompare(b.billNo);
          break;
        case 'createdAt':
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case 'originalAmount':
          comparison = a.originalAmount - b.originalAmount;
          break;
        case 'finalAmount':
          comparison = a.finalAmount - b.finalAmount;
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    setFilteredBills(result);
    setCurrentPage(1);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const statistics = useMemo(() => {
    const totalAmount = filteredBills.reduce((sum, bill) => sum + bill.originalAmount, 0);
    const paidAmount = filteredBills
      .filter((b) => b.status === 'paid')
      .reduce((sum, bill) => sum + (bill.paidAmount || bill.finalAmount), 0);
    const unpaidAmount = filteredBills
      .filter((b) => b.status === 'pending' || b.status === 'overdue')
      .reduce((sum, bill) => sum + (bill.finalAmount - (bill.paidAmount || 0)), 0);
    return { totalAmount, paidAmount, unpaidAmount };
  }, [filteredBills]);

  const paginatedBills = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredBills.slice(start, start + pageSize);
  }, [filteredBills, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredBills.length / pageSize);

  const handleViewDetail = (bill: Bill) => {
    setSelectedBill(bill);
    setIsDetailOpen(true);
  };

  const handlePayment = (bill: Bill) => {
    setSelectedBill(bill);
    setIsPaymentOpen(true);
  };

  const handleRefund = (bill: Bill) => {
    if (!confirm(`确定要退款账单 ${bill.billNo} 吗？`)) return;
    try {
      billService.processRefund(bill.id);
      loadBills();
      alert('退款成功');
    } catch (error) {
      alert(error instanceof Error ? error.message : '退款失败');
    }
  };

  const handleCancel = (bill: Bill) => {
    if (!confirm(`确定要取消账单 ${bill.billNo} 吗？`)) return;
    try {
      billService.cancelBill(bill.id);
      loadBills();
      alert('取消成功');
    } catch (error) {
      alert(error instanceof Error ? error.message : '取消失败');
    }
  };

  const handlePaymentSuccess = () => {
    setIsPaymentOpen(false);
    loadBills();
  };

  const SortIcon = ({ field }: { field: SortField }) => (
    <span className="inline-flex ml-1">
      {sortField === field ? (
        sortOrder === 'asc' ? (
          <ChevronUp className="w-4 h-4" />
        ) : (
          <ChevronDown className="w-4 h-4" />
        )
      ) : (
        <ChevronDown className="w-4 h-4 opacity-30" />
      )}
    </span>
  );

  return (
    <div className="min-h-screen animate-fadeIn p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">账单管理</h1>
          <p className="text-gray-500">管理所有订单账单，支持收款、退款等操作</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardContent className="py-4">
              <div className="text-sm text-gray-500 mb-1">总金额</div>
              <div className="text-2xl font-bold text-gray-900">
                {formatCurrency(statistics.totalAmount)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-4">
              <div className="text-sm text-gray-500 mb-1">已收金额</div>
              <div className="text-2xl font-bold text-green-600">
                {formatCurrency(statistics.paidAmount)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-4">
              <div className="text-sm text-gray-500 mb-1">待收金额</div>
              <div className="text-2xl font-bold text-orange-600">
                {formatCurrency(statistics.unpaidAmount)}
              </div>
            </CardContent>
          </Card>
        </div>

        {periodSummary.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary-500" />
                  <CardTitle>周期规则月结汇总</CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">选择月份：</span>
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="w-40 h-8 text-sm px-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {periodSummary.map((summary) => (
                <div key={summary.ruleId} className="border border-gray-200 rounded-lg overflow-hidden">
                  <div
                    className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div
                      className="flex-1 flex items-center gap-4 cursor-pointer"
                      onClick={() => setExpandedRule(expandedRule === summary.ruleId ? null : summary.ruleId)}
                    >
                      <div className="flex items-center gap-2">
                        <ChevronRight className={cn(
                          'w-4 h-4 text-gray-400 transition-transform',
                          expandedRule === summary.ruleId && 'rotate-90'
                        )} />
                        <div>
                          <div className="font-medium text-gray-900">{summary.ruleName}</div>
                          <div className="text-xs text-gray-500 flex items-center gap-2 mt-0.5">
                            <span>{summary.courtName}</span>
                            <span>·</span>
                            <span>{summary.bookingCount}次订场</span>
                            {summary.participantNames.length > 0 && (
                              <>
                                <span>·</span>
                                <span className="flex items-center gap-0.5">
                                  <Users className="w-3 h-3" />
                                  {summary.participantNames.join('、')}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 text-sm">
                      <div className="text-right">
                        <div className="text-gray-500">原价</div>
                        <div className="font-medium text-gray-700">{formatCurrency(summary.totalOriginal)}</div>
                      </div>
                      {summary.totalDiscount > 0 && (
                        <div className="text-right">
                          <div className="text-gray-500">优惠</div>
                          <div className="font-medium text-red-500">-{formatCurrency(summary.totalDiscount)}</div>
                        </div>
                      )}
                      <div className="text-right">
                        <div className="text-gray-500">应付</div>
                        <div className="font-bold text-gray-900">{formatCurrency(summary.totalFinal)}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-gray-500">已付</div>
                        <div className="font-medium text-green-600">{formatCurrency(summary.totalPaid)}</div>
                      </div>
                      {summary.totalUnpaid > 0 && (
                        <div className="text-right">
                          <div className="text-gray-500">待付</div>
                          <div className="font-medium text-orange-600">{formatCurrency(summary.totalUnpaid)}</div>
                        </div>
                      )}
                      <div className="ml-2 flex flex-col gap-1">
                        {summary.monthlyBill ? (
                          <>
                            <div className="flex items-center gap-1 text-xs text-green-600 mb-1">
                              <span className="w-2 h-2 rounded-full bg-green-500" />
                              已生成月结账单
                            </div>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedMonthlyBill(summary.monthlyBill!);
                                setShowMonthlyDetail(true);
                              }}
                            >
                              查看月结
                            </Button>
                          </>
                        ) : (
                          <Button
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              const bill = billService.generateMonthlyBill(
                                summary.ruleId,
                                selectedMonth,
                                summary.ruleName,
                                summary.participantNames,
                                summary.bookingIds
                              );
                              setSelectedMonthlyBill(bill);
                              setShowMonthlyDetail(true);
                            }}
                            disabled={summary.bookingCount === 0}
                          >
                            <FileText className="w-3.5 h-3.5 mr-1" />
                            生成月结
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                  {expandedRule === summary.ruleId && summary.details.length > 0 && (
                    <div className="border-t border-gray-200 bg-gray-50/50">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-xs text-gray-500 border-b border-gray-200">
                            <th className="text-left px-4 py-2 font-medium">日期</th>
                            <th className="text-left px-4 py-2 font-medium">时段</th>
                            <th className="text-left px-4 py-2 font-medium">球场</th>
                            <th className="text-right px-4 py-2 font-medium">原价</th>
                            <th className="text-right px-4 py-2 font-medium">优惠</th>
                            <th className="text-right px-4 py-2 font-medium">实付</th>
                            <th className="text-center px-4 py-2 font-medium">状态</th>
                          </tr>
                        </thead>
                        <tbody>
                          {summary.details.map(({ bill, booking }) => (
                            <tr key={bill.id} className="border-b border-gray-100 last:border-b-0 hover:bg-white">
                              <td className="px-4 py-2 text-gray-700">
                                {booking?.bookingDate || '-'}
                              </td>
                              <td className="px-4 py-2 text-gray-700">
                                {booking?.startTime}-{booking?.endTime || '-'}
                              </td>
                              <td className="px-4 py-2 text-gray-700">
                                {booking ? courts.find((c) => c.id === booking.courtId)?.name || '-' : '-'}
                              </td>
                              <td className="px-4 py-2 text-right text-gray-700">
                                {formatCurrency(bill.originalAmount)}
                              </td>
                              <td className="px-4 py-2 text-right text-red-500">
                                {bill.discountAmount ? `-${formatCurrency(bill.discountAmount)}` : '-'}
                              </td>
                              <td className="px-4 py-2 text-right font-medium text-gray-900">
                                {formatCurrency(bill.finalAmount)}
                              </td>
                              <td className="px-4 py-2 text-center">
                                <StatusBadge status={bill.status as BillStatus} type="bill" />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card className="mb-6">
          <CardContent className="py-4">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="搜索账单号、订场信息..."
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-400" />
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-auto"
                />
                <span className="text-gray-400">至</span>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-auto"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <Select
                  options={statusOptions}
                  value={statusFilter}
                  onChange={(value) => setStatusFilter(value as string)}
                  className="w-36"
                />
              </div>
              <Button variant="secondary" onClick={loadBills}>
                <RefreshCw className="w-4 h-4" />
                刷新
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableCell
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => handleSort('billNo')}
                    >
                      <span className="flex items-center">
                        账单号
                        <SortIcon field="billNo" />
                      </span>
                    </TableCell>
                    <TableCell>订场信息</TableCell>
                    <TableCell
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => handleSort('originalAmount')}
                    >
                      <span className="flex items-center">
                        原价
                        <SortIcon field="originalAmount" />
                      </span>
                    </TableCell>
                    <TableCell>优惠</TableCell>
                    <TableCell
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => handleSort('finalAmount')}
                    >
                      <span className="flex items-center">
                        实付
                        <SortIcon field="finalAmount" />
                      </span>
                    </TableCell>
                    <TableCell>状态</TableCell>
                    <TableCell
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => handleSort('createdAt')}
                    >
                      <span className="flex items-center">
                        创建时间
                        <SortIcon field="createdAt" />
                      </span>
                    </TableCell>
                    <TableCell>操作</TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: 8 }).map((_, j) => (
                          <TableCell key={j}>
                            <div className="h-5 bg-gray-100 rounded animate-pulse" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : paginatedBills.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12 text-gray-500">
                        暂无账单数据
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedBills.map((bill) => (
                      <TableRow key={bill.id} className="hover:bg-gray-50">
                        <TableCell className="font-mono text-sm">{bill.billNo}</TableCell>
                        <TableCell>
                          <div className="max-w-xs truncate" title={bill.description}>
                            {bill.description || '-'}
                          </div>
                        </TableCell>
                        <TableCell>{formatCurrency(bill.originalAmount)}</TableCell>
                        <TableCell className="text-red-500">
                          {bill.discountAmount ? `-${formatCurrency(bill.discountAmount)}` : '-'}
                        </TableCell>
                        <TableCell className="font-semibold">
                          {formatCurrency(bill.finalAmount)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={bill.status as BillStatus} type="bill" />
                        </TableCell>
                        <TableCell className="text-gray-500 text-sm">
                          {formatDate(bill.createdAt, 'MM-dd HH:mm')}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewDetail(bill)}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            {(bill.status === 'pending' || bill.status === 'overdue') && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handlePayment(bill)}
                              >
                                <CreditCard className="w-4 h-4 text-green-600" />
                              </Button>
                            )}
                            {bill.status === 'paid' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRefund(bill)}
                              >
                                <RefreshCw className="w-4 h-4 text-orange-600" />
                              </Button>
                            )}
                            {(bill.status === 'pending') && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleCancel(bill)}
                              >
                                <XCircle className="w-4 h-4 text-red-600" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
                <div className="text-sm text-gray-500">
                  共 {filteredBills.length} 条记录，第 {currentPage} / {totalPages} 页
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => p - 1)}
                  >
                    上一页
                  </Button>
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let page = i + 1;
                    if (totalPages > 5) {
                      if (currentPage > 3) {
                        page = currentPage - 2 + i;
                      }
                      if (currentPage > totalPages - 2) {
                        page = totalPages - 4 + i;
                      }
                    }
                    return (
                      <Button
                        key={page}
                        variant={currentPage === page ? 'primary' : 'secondary'}
                        size="sm"
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </Button>
                    );
                  })}
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => p + 1)}
                  >
                    下一页
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <BillDetail
          isOpen={isDetailOpen}
          onClose={() => setIsDetailOpen(false)}
          bill={selectedBill}
          onPayment={handlePayment}
          onRefund={handleRefund}
          onCancel={handleCancel}
        />

        <PaymentModal
          isOpen={isPaymentOpen}
          onClose={() => setIsPaymentOpen(false)}
          onSuccess={handlePaymentSuccess}
          bill={selectedBill}
        />

        {selectedMonthlyBill && (
          <Modal
            isOpen={showMonthlyDetail}
            onClose={() => setShowMonthlyDetail(false)}
            title="月结账单详情"
            size="xl"
            footer={
              <>
                <Button variant="secondary" onClick={() => setShowMonthlyDetail(false)}>
                  关闭
                </Button>
                {selectedMonthlyBill.status !== 'paid' && (
                  <Button
                    onClick={() => {
                      setSelectedBill(selectedMonthlyBill);
                      setIsPaymentOpen(true);
                      setShowMonthlyDetail(false);
                    }}
                  >
                    <CreditCard className="w-4 h-4 mr-1.5" />
                    收款 {formatCurrency(Math.max(0, selectedMonthlyBill.finalAmount - (selectedMonthlyBill.paidAmount || 0)))}
                  </Button>
                )}
              </>
            }
          >
            <div className="max-h-[70vh] overflow-y-auto">
              <div className="space-y-4">
                <div className="bg-gradient-to-r from-primary-50 to-primary-100 rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-lg font-bold text-gray-900">
                        {selectedMonthlyBill.title}
                      </div>
                      <div className="text-sm text-gray-500 mt-1">
                        账单号：{selectedMonthlyBill.billNo}
                      </div>
                      <div className="text-sm text-gray-500">
                        生成时间：{format(new Date(selectedMonthlyBill.createdAt), 'yyyy-MM-dd HH:mm')}
                      </div>
                    </div>
                    <Badge variant={selectedMonthlyBill.status === 'paid' ? 'success' : 'warning'}>
                      {selectedMonthlyBill.status === 'paid' ? '已结清' : '待收款'}
                    </Badge>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                    <div>
                      <div className="text-xs text-gray-500">参与人员</div>
                      <div className="text-sm font-medium text-gray-900 mt-0.5">
                        {selectedMonthlyBill.participantNames?.join('、') || '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">包含订场</div>
                      <div className="text-sm font-medium text-gray-900 mt-0.5">
                        {selectedMonthlyBill.monthlyBillIds?.length || 0} 场
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">月份</div>
                      <div className="text-sm font-medium text-gray-900 mt-0.5">
                        {selectedMonthlyBill.month}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">截至日期</div>
                      <div className="text-sm font-medium text-gray-900 mt-0.5">
                        {selectedMonthlyBill.dueDate ? format(new Date(selectedMonthlyBill.dueDate), 'yyyy-MM-dd') : '-'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
                    <div>
                      <div className="text-xs text-gray-500">原价合计</div>
                      <div className="text-xl font-bold text-gray-900 mt-1">
                        {formatCurrency(selectedMonthlyBill.originalAmount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">优惠合计</div>
                      <div className="text-xl font-bold text-red-500 mt-1">
                        -{formatCurrency(selectedMonthlyBill.discountAmount || 0)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">应付合计</div>
                      <div className="text-xl font-bold text-primary-600 mt-1">
                        {formatCurrency(selectedMonthlyBill.finalAmount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">已付金额</div>
                      <div className="text-xl font-bold text-green-600 mt-1">
                        {formatCurrency(selectedMonthlyBill.paidAmount || 0)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">待付金额</div>
                      <div className="text-xl font-bold text-orange-600 mt-1">
                        {formatCurrency(Math.max(0, selectedMonthlyBill.finalAmount - (selectedMonthlyBill.paidAmount || 0)))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <h3 className="text-base font-semibold text-gray-900 mb-3">账单明细</h3>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableCell>日期</TableCell>
                          <TableCell>时段</TableCell>
                          <TableCell>球场</TableCell>
                          <TableCell className="text-right">原价</TableCell>
                          <TableCell className="text-right">优惠</TableCell>
                          <TableCell className="text-right">实付</TableCell>
                          <TableCell className="text-center">状态</TableCell>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(() => {
                          const billStore = useBillStore.getState();
                          const bookingStore = useBookingStore.getState();
                          const monthlyBillIds = selectedMonthlyBill.monthlyBillIds || [];
                          return monthlyBillIds.map((billId) => {
                            const subBill = billStore.getBillById(billId);
                            const booking = subBill?.bookingId ? bookingStore.getBookingById(subBill.bookingId) : undefined;
                            const court = booking?.courtId ? courts.find((c) => c.id === booking.courtId) : undefined;
                            
                            return (
                              <TableRow key={billId}>
                                <TableCell className="text-gray-700">
                                  {booking?.bookingDate || '-'}
                                </TableCell>
                                <TableCell className="text-gray-700">
                                  {booking ? `${booking.startTime}-${booking.endTime}` : '-'}
                                </TableCell>
                                <TableCell className="text-gray-700">
                                  {court?.name || '-'}
                                </TableCell>
                                <TableCell className="text-right text-gray-700">
                                  {formatCurrency(subBill?.originalAmount || 0)}
                                </TableCell>
                                <TableCell className="text-right text-red-500">
                                  {subBill?.discountAmount ? `-${formatCurrency(subBill.discountAmount)}` : '-'}
                                </TableCell>
                                <TableCell className="text-right font-medium">
                                  {formatCurrency(subBill?.finalAmount || 0)}
                                </TableCell>
                                <TableCell className="text-center">
                                  <Badge variant={
                                    subBill?.status === 'paid' ? 'success' :
                                    subBill?.status === 'pending' ? 'warning' :
                                    subBill?.status === 'overdue' ? 'danger' : 'info'
                                  }>
                                    {subBill?.status === 'paid' ? '已付' :
                                     subBill?.status === 'pending' ? '待付' :
                                     subBill?.status === 'overdue' ? '逾期' : subBill?.status}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            );
                          });
                        })()}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {selectedMonthlyBill.remark && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                    <div className="text-xs text-amber-700 font-medium">备注</div>
                    <div className="text-sm text-amber-800 mt-1">
                      {selectedMonthlyBill.remark}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Modal>
        )}
      </div>
    </div>
  );
}
