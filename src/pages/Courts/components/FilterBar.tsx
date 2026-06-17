import { Search, Plus, Filter } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

interface FilterBarProps {
  typeFilter: string;
  setTypeFilter: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  onAdd: () => void;
}

const typeOptions = [
  { value: 'all', label: '全部类型' },
  { value: 'indoor', label: '室内' },
  { value: 'outdoor', label: '室外' },
];

const statusOptions = [
  { value: 'all', label: '全部状态' },
  { value: 'available', label: '营业中' },
  { value: 'maintenance', label: '维护中' },
  { value: 'closed', label: '已关闭' },
];

export function FilterBar({
  typeFilter,
  setTypeFilter,
  statusFilter,
  setStatusFilter,
  searchQuery,
  setSearchQuery,
  onAdd,
}: FilterBarProps) {
  return (
    <Card className="animate-fade-in-up opacity-0 stagger-1">
      <CardContent className="p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 flex flex-col sm:flex-row gap-3">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <Select
                options={typeOptions}
                value={typeFilter}
                onChange={(v) => setTypeFilter(v as string)}
                className="w-full sm:w-32"
              />
            </div>
            <Select
              options={statusOptions}
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as string)}
              className="w-full sm:w-32"
            />
            <Input
              placeholder="搜索球场名称..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              prefixIcon={<Search className="w-4 h-4" />}
              className="flex-1"
            />
          </div>
          <Button onClick={onAdd} className="gap-2">
            <Plus className="w-4 h-4" />
            新增球场
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default FilterBar;
