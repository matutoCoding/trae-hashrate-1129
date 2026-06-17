import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Calendar, Eye, Edit, X, FileText, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Table, TableHeader, TableBody, TableRow, TableCell } from '@/components/ui/Table';
import { Empty } from '@/components/ui/Empty';
import { Badge } from '@/components/ui/Badge';
import { StatusBadge } from '@/components/common';
import { useBookingStore } from '@/store';
import { useCourtStore } from '@/store';
import { useUserStore } from '@/store';
import { useBillStore } from '@/store';
import { bookingService } from '@/services';
import { billService } from '@/services';
import { formatDate } from '@/utils/dateUtils';
import { cn } from '@/lib/utils';
import type { Booking, BookingType, BookingStatus } from '@/mock/bookings';
import BookingDetail from './BookingDetail';
import BookingEdit from './BookingEdit';

type FilterType = 'all' | BookingType;
type SortField = 'bookingDate' | 'finalAmount';
type SortOrder = 'asc' | 'desc';

const PAGE_SIZE = 10;

const typeOptions = [
  { value: 'all', label: '全部' },
  { value: 'weekly', label: '周期订场' },
  { value: 'single', label: '散客订场' },
  { value: 'monthly', label: '拼场订场' },
];

const statusOptions = [
  { value: 'all', label: '全部状态' },
  { value: 'pending', label: '待确认' },
  { value: 'confirmed', label: '已确认' },
  { value: 'completed', label: '已完成' },
  { value: 'cancelled', label: '已取消' },
  { value: 'no_show', label: '未到场' },
];

const typeLabelMap: Record<BookingType, string> = {
  single: '散客订场',
  weekly: '周期订场',
  monthly: '拼场订场',
};

export default function Bookings() {
  const navigate = useNavigate();
  const { bookings } = useBookingStore();
  const { courts } = useCourtStore();
  const { users } = useUserStore();
  const { bills } = useBillStore();

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [courtFilter, setCourtFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<FilterType>('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('bookingDate');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [currentPage, setCurrentPage] = useState(1);

  const [showDetail, setShowDetail] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | undefined>();
  const [showEdit, setShowEdit] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | undefined>();

  const courtOptions = [
    { value: 'all', label: '全部球场' },
    ...courts.map((c) => ({ value: c.id, label: c.name })),
  ];

  const filteredBookings = useMemo(() => {
    let result = [...bookings];

    if (startDate) {
      result = result.filter((b) => b.bookingDate >= startDate);
    }
    if (endDate) {
      result = result.filter((b) => b.bookingDate <= endDate);
    }
    if (courtFilter !== 'all') {
      result = result.filter((b) => b.courtId === courtFilter);
    }
    if (typeFilter !== 'all') {
      result = result.filter((b) => b.bookingType === typeFilter);
    }
    if (statusFilter !== 'all') {
      result = result.filter((b) => b.status === statusFilter);
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter((b) =>
        b.playerNames?.some((name) => name.toLowerCase().includes(query)) ||
        users.find((u) => u.id === b.userId)?.realName.toLowerCase().includes(query)
      );
    }

    result.sort((a, b) => {
      let comparison = 0;
      if (sortField === 'bookingDate') {
        comparison = new Date(a.bookingDate).getTime() - new Date(b.bookingDate).getTime();
      } else if (sortField === 'finalAmount') {
        comparison = a.finalAmount - b.finalAmount;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [bookings, startDate, endDate, courtFilter, typeFilter, statusFilter, searchQuery, sortField, sortOrder, users]);

  const totalPages = Math.ceil(filteredBookings.length / PAGE_SIZE);
  const paginatedBookings = filteredBookings.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const handleViewDetail = (booking: Booking) => {
    setSelectedBooking(booking);
    setShowDetail(true);
  };

  const handleEdit = (booking: Booking) => {
    setEditingBooking(booking);
    setShowEdit(true);
  };

  const handleCancel = (booking: Booking) => {
    if (window.confirm('确定要取消此订场吗？')) {
      try {
        bookingService.cancelBooking(booking.id);
        alert('取消成功');
      } catch (error) {
        console.error('取消失败:', error);
        alert('取消失败');
      }
    }
  };

  const handleGenerateBill = (booking: Booking) => {
    try {
      const existingBill = bills.find((b) => b.bookingId === booking.id);
      if (existingBill) {
        alert('该订场已有账单');
        return;
      }
      billService.createBillFromBooking({
        bookingId: booking.id,
        userId: booking.userId,
      });
      alert('账单生成成功');
    } catch (error) {
      console.error('生成账单失败:', error);
      alert('生成账单失败');
    }
  };

  const getCourtName = (courtId: string) => {
    return courts.find((c) => c.id === courtId)?.name || '未知球场';
  };

  const getUserName = (userId: string) => {
    return users.find((u) => u.id === userId)?.realName || '未知用户';
  };

  const hasBill = (bookingId: string) => {
    return bills.some((b) => b.bookingId === bookingId);
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevronUp className="w-4 h-4 text-gray-300" />;
    return sortOrder === 'asc' ? (
      <ChevronUp className="w-4 h-4 text-primary-500" />
    ) : (
      <ChevronDown className="w-4 h-4 text-primary-500" />
    );
  };

  return (
    <div className="animate-fade-in-up">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">订场记录</h1>
        <p className="text-gray-500 mt-1">查看和管理所有订场记录</p>
      </div>

      <Card className="mb-6">
        <CardContent className="py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <Input
              label="开始日期"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setCurrentPage(1);
              }}
            />
            <Input
              label="结束日期"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setCurrentPage(1);
              }}
            />
            <Select
              label="球场"
              value={courtFilter}
              onChange={(value) => {
                setCourtFilter(value as string);
                setCurrentPage(1);
              }}
              options={courtOptions}
            />
            <Select
              label="类型"
              value={typeFilter}
              onChange={(value) => {
                setTypeFilter(value as FilterType);
                setCurrentPage(1);
              }}
              options={typeOptions}
            />
            <Select
              label="状态"
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value as string);
                setCurrentPage(1);
              }}
              options={statusOptions}
            />
            <Input
              label="搜索球友"
              placeholder="输入姓名搜索"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              prefixIcon={<Search className="w-4 h-4" />}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>订场列表</CardTitle>
            <span className="text-sm text-gray-500">
              共 {filteredBookings.length} 条记录
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredBookings.length === 0 ? (
            <div className="py-12">
              <Empty
                icon={<Calendar className="w-16 h-16 text-gray-300" />}
                title="暂无订场记录"
                description="根据筛选条件未找到订场记录"
              />
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableCell
                      header
                      className="cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('bookingDate')}
                    >
                      <div className="flex items-center gap-1">
                        日期
                        <SortIcon field="bookingDate" />
                      </div>
                    </TableCell>
                    <TableCell header>球场</TableCell>
                    <TableCell header>时段</TableCell>
                    <TableCell header>类型</TableCell>
                    <TableCell header>参与人</TableCell>
                    <TableCell
                      header
                      className="cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('finalAmount')}
                    >
                      <div className="flex items-center gap-1">
                        原价/实付
                        <SortIcon field="finalAmount" />
                      </div>
                    </TableCell>
                    <TableCell header>状态</TableCell>
                    <TableCell header className="text-right">操作</TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedBookings.map((booking, index) => (
                    <TableRow key={booking.id} className="animate-fade-in-up" style={{ animationDelay: `${index * 30}ms` }}>
                      <TableCell>
                        <div className="font-medium text-gray-900">
                          {formatDate(booking.bookingDate, 'yyyy-MM-dd')}
                        </div>
                        <div className="text-xs text-gray-500">
                          {getUserName(booking.userId)}
                        </div>
                      </TableCell>
                      <TableCell>{getCourtName(booking.courtId)}</TableCell>
                      <TableCell>
                        {booking.startTime} - {booking.endTime}
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-gray-600">
                          {typeLabelMap[booking.bookingType]}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-xs truncate" title={booking.playerNames?.join('、')}>
                          {booking.playerNames?.join('、') || '-'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-0.5">
                          <div className="text-sm text-gray-500 line-through">
                            ¥{booking.price}
                          </div>
                          <div className="font-semibold text-primary-600">
                            ¥{booking.finalAmount}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {booking.status === 'no_show' ? (
                          <Badge variant="danger" dot>未到场</Badge>
                        ) : (
                          <StatusBadge status={booking.status as Exclude<Booking['status'], 'no_show'>} type="booking" />
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewDetail(booking)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(booking)}
                            disabled={booking.status === 'cancelled' || booking.status === 'completed'}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCancel(booking)}
                            disabled={booking.status === 'cancelled' || booking.status === 'completed'}
                            className="text-red-500 hover:text-red-600 hover:bg-red-50"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleGenerateBill(booking)}
                            disabled={hasBill(booking.id) || booking.status === 'cancelled'}
                          >
                            <FileText className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {totalPages > 1 && (
                <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
                  <div className="text-sm text-gray-500">
                    第 {currentPage} / {totalPages} 页
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum: number;
                        if (totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (currentPage <= 3) {
                          pageNum = i + 1;
                        } else if (currentPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i;
                        } else {
                          pageNum = currentPage - 2 + i;
                        }
                        return (
                          <Button
                            key={pageNum}
                            variant={currentPage === pageNum ? 'primary' : 'ghost'}
                            size="sm"
                            className={cn(
                              'min-w-8',
                              currentPage === pageNum && 'shadow-btn'
                            )}
                            onClick={() => setCurrentPage(pageNum)}
                          >
                            {pageNum}
                          </Button>
                        );
                      })}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <BookingDetail
        isOpen={showDetail}
        onClose={() => setShowDetail(false)}
        booking={selectedBooking}
        onViewRule={() => navigate('/rules')}
      />

      <BookingEdit
        isOpen={showEdit}
        onClose={() => setShowEdit(false)}
        booking={editingBooking}
      />
    </div>
  );
}
