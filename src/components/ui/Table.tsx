import { cn } from '@/lib/utils';

export interface TableProps extends React.HTMLAttributes<HTMLTableElement> {
  children: React.ReactNode;
}

export function Table({ className, children, ...props }: TableProps) {
  return (
    <div className="w-full overflow-x-auto">
      <table
        className={cn('w-full border-collapse text-sm', className)}
        {...props}
      >
        {children}
      </table>
    </div>
  );
}

export interface TableHeaderProps extends React.HTMLAttributes<HTMLTableSectionElement> {
  children: React.ReactNode;
}

export function TableHeader({ className, children, ...props }: TableHeaderProps) {
  return (
    <thead
      className={cn('bg-gray-50 border-b border-gray-200', className)}
      {...props}
    >
      {children}
    </thead>
  );
}

export interface TableBodyProps extends React.HTMLAttributes<HTMLTableSectionElement> {
  children: React.ReactNode;
}

export function TableBody({ className, children, ...props }: TableBodyProps) {
  return (
    <tbody
      className={cn('divide-y divide-gray-100', className)}
      {...props}
    >
      {children}
    </tbody>
  );
}

export interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  children: React.ReactNode;
  hover?: boolean;
}

export function TableRow({ className, children, hover = true, ...props }: TableRowProps) {
  return (
    <tr
      className={cn(
        'transition-colors',
        hover && 'hover:bg-gray-50',
        className
      )}
      {...props}
    >
      {children}
    </tr>
  );
}

export interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  children: React.ReactNode;
  header?: boolean;
}

export function TableCell({ className, children, header = false, ...props }: TableCellProps) {
  if (header) {
    return (
      <th
        className={cn(
          'px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider',
          className
        )}
        {...props}
      >
        {children}
      </th>
    );
  }

  return (
    <td
      className={cn('px-4 py-3 text-gray-700 align-middle', className)}
      {...props}
    >
      {children}
    </td>
  );
}

export default Table;
