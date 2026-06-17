import { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Empty } from '@/components/ui/Empty';
import { useCourtStore } from '@/store/courtStore';
import { useBookingStore } from '@/store/bookingStore';
import { cn } from '@/lib/utils';
import type { Court } from '@/mock/courts';
import CourtForm from './CourtForm';
import { CourtCard, FilterBar, Pagination } from './components';

const PAGE_SIZE = 6;

export default function Courts() {
  const { courts, deleteCourt } = useCourtStore();
  const { bookings } = useBookingStore();
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCourt, setEditingCourt] = useState<Court | null>(null);

  const today = new Date().toISOString().slice(0, 10);

  const filteredCourts = useMemo(() => {
    return courts.filter((court) => {
      if (typeFilter !== 'all' && court.type !== typeFilter) return false;
      if (statusFilter !== 'all' && court.status !== statusFilter) return false;
      if (searchQuery && !court.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [courts, typeFilter, statusFilter, searchQuery]);

  const totalPages = Math.ceil(filteredCourts.length / PAGE_SIZE);
  const paginatedCourts = filteredCourts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const getBookingCount = (courtId: string) => {
    return bookings.filter(
      (b) => b.courtId === courtId && b.bookingDate === today && b.status !== 'cancelled'
    ).length;
  };

  const handleAdd = () => {
    setEditingCourt(null);
    setFormOpen(true);
  };

  const handleEdit = (court: Court) => {
    setEditingCourt(court);
    setFormOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('确定要删除这个球场吗？')) {
      deleteCourt(id);
    }
  };

  const handleViewSchedule = (court: Court) => {
    console.log('View schedule for court:', court.name);
  };

  return (
    <div className="space-y-6 p-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">球场管理</h1>
          <p className="text-gray-500 mt-1">共 {courts.length} 个球场</p>
        </div>
      </div>

      <FilterBar
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onAdd={handleAdd}
      />

      {filteredCourts.length === 0 ? (
        <Card>
          <CardContent className="p-12">
            <Empty title="暂无球场" description="暂无球场数据，点击右上角新增球场" />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {paginatedCourts.map((court, index) => (
              <div
                key={court.id}
                className={cn('stagger-' + ((index % 5) + 1))}
              >
                <CourtCard
                  court={court}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onViewSchedule={handleViewSchedule}
                  bookingCount={getBookingCount(court.id)}
                />
              </div>
            ))}
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      <CourtForm
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        court={editingCourt}
      />
    </div>
  );
}
