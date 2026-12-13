import React, { useState, useEffect } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getSortedRowModel,
  SortingState,
  getFilteredRowModel,
} from '@tanstack/react-table';
import type { Client } from './ClientsPage';
import { FitnessGoal } from '../../../data/mockClients';
import { Dumbbell, BarChart3, Trash2, ArrowUpDown, Edit2, Utensils, Tag, Sparkles } from 'lucide-react';
import { UnitSystem } from './ClientsPage';

interface ClientDataGridProps {
  data: Client[];
  onDataChange: (newData: Client[]) => void;
  onViewAnalytics: (client: Client) => void;
  onEdit: (client: Client) => void;
  onGenerateWorkout: (client: Client) => void;
  onAssignNutrition?: (client: Client) => void;
  searchQuery: string;
  unitSystem: UnitSystem;
  rowSelection: any;
  setRowSelection: (selection: any) => void;
}

const columnHelper = createColumnHelper<Client>();

const LBS_TO_KG = 0.45359237;

const convertValue = (val: number, to: UnitSystem) => {
  if (to === 'metric') return Math.round(val * LBS_TO_KG * 10) / 10;
  return val;
};
const convertBack = (val: number, from: UnitSystem) => {
  if (from === 'metric') return Math.round(val / LBS_TO_KG);
  return val;
};

const getTrafficLight = (dateStr: string) => {
  if (!dateStr) return 'bg-white/30';
  const diffTime = Math.abs(new Date().getTime() - new Date(dateStr).getTime());
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  if (diffDays < 7) return 'bg-emerald-400';
  if (diffDays <= 14) return 'bg-amber-400';
  return 'bg-red-400';
};

const EditableCell = ({ getValue, row, column: { id }, table }: any) => {
  const initialValue = getValue();
  const unitSystem = table.options.meta?.unitSystem;
  
  const displayVal = convertValue(initialValue, unitSystem);
  const [value, setValue] = useState(displayVal);

  useEffect(() => {
    setValue(convertValue(initialValue, unitSystem));
  }, [initialValue, unitSystem]);

  const onBlur = () => {
    const parsed = parseFloat(value as string);
    if (!isNaN(parsed)) {
      const rawValue = convertBack(parsed, unitSystem);
      table.options.meta?.updateData(row.index, id, rawValue);
    } else {
      setValue(convertValue(initialValue, unitSystem));
    }
  };

  return (
    <input
      value={value}
      onChange={e => setValue(e.target.value)}
      onBlur={onBlur}
      className="w-14 bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-[#d5f602]/30 rounded px-1 transition-all text-left text-white font-mono text-xs"
    />
  );
};

export default function ClientDataGrid({ 
  data, 
  onDataChange, 
  onViewAnalytics, 
  onEdit,
  onGenerateWorkout,
  onAssignNutrition,
  searchQuery, 
  unitSystem, 
  rowSelection, 
  setRowSelection 
}: ClientDataGridProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const weightLabel = unitSystem === 'imperial' ? 'lbs' : 'kg';

  const columns = [
    // Select Checkbox
    columnHelper.display({
      id: 'select',
      header: ({ table }) => (
        <div className="flex items-center justify-center h-full">
          <input
            type="checkbox"
            checked={table.getIsAllRowsSelected()}
            onChange={table.getToggleAllRowsSelectedHandler()}
            className="w-3.5 h-3.5 appearance-none border border-white/20 rounded bg-transparent checked:bg-[#d5f602] checked:border-[#d5f602] transition-colors cursor-pointer relative checked:after:content-['✓'] checked:after:absolute checked:after:text-black checked:after:text-[10px] checked:after:font-bold checked:after:left-[2px] checked:after:-top-[1px]"
          />
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex items-center justify-center h-full">
          <input
            type="checkbox"
            checked={row.getIsSelected()}
            onChange={row.getToggleSelectedHandler()}
            className="w-3.5 h-3.5 appearance-none border border-white/20 rounded bg-transparent checked:bg-[#d5f602] checked:border-[#d5f602] transition-colors cursor-pointer relative checked:after:content-['✓'] checked:after:absolute checked:after:text-black checked:after:text-[10px] checked:after:font-bold checked:after:left-[2px] checked:after:-top-[1px]"
          />
        </div>
      ),
    }),

    // Client Name & Tags
    columnHelper.accessor('fullName', {
      header: 'Client',
      cell: info => {
        const client = info.row.original;
        const trafficColor = getTrafficLight(client.lastUpdated);
        return (
          <div 
            onClick={() => onViewAnalytics(client)}
            className="flex items-center gap-3 min-w-[200px] pl-2 relative cursor-pointer group/name"
          >
            <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full ${trafficColor}`} title="Activity Status" />
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center border border-white/10 text-xs font-semibold text-white shrink-0 group-hover/name:border-[#d5f602] transition-colors">
              {info.getValue().charAt(0)}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-medium text-white group-hover/name:text-[#d5f602] transition-colors truncate">{info.getValue()}</span>
              <div className="flex items-center gap-1 mt-0.5">
                {(client.tags || []).slice(0, 2).map(tag => (
                  <span key={tag} className="text-[9px] px-1.5 py-0.2 rounded bg-white/5 text-white/50 border border-white/10 font-mono">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        );
      },
    }),

    // Goal
    columnHelper.accessor('goal', {
      header: 'Goal',
      cell: info => (
        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-white/5 text-white/70 border border-white/10">
          {info.getValue()}
        </span>
      ),
    }),

    // Current Program
    columnHelper.display({
      id: 'currentProgram',
      header: 'Program',
      cell: ({ row }) => {
        const prog = row.original.currentProgram;
        return prog ? (
          <span className="text-xs text-white/80 font-mono truncate max-w-[140px] block" title={prog.name}>
            {prog.name}
          </span>
        ) : (
          <button 
            onClick={(e) => { e.stopPropagation(); onGenerateWorkout(row.original); }}
            className="text-[10px] text-[#d5f602] hover:underline flex items-center gap-1"
          >
            + Assign
          </button>
        );
      }
    }),

    // Current Nutrition
    columnHelper.display({
      id: 'currentNutrition',
      header: 'Nutrition',
      cell: ({ row }) => {
        const nut = row.original.currentNutrition;
        return nut ? (
          <span className="text-xs text-white/80 font-mono" title={`${nut.calories} kcal (P:${nut.protein}g C:${nut.carbs}g F:${nut.fats}g)`}>
            {nut.calories} kcal
          </span>
        ) : (
          <button 
            onClick={(e) => { e.stopPropagation(); onAssignNutrition?.(row.original); }}
            className="text-[10px] text-[#d5f602] hover:underline flex items-center gap-1"
          >
            + Assign
          </button>
        );
      }
    }),

    // Status
    columnHelper.accessor('status', {
      header: 'Status',
      cell: info => {
        const isActive = info.getValue() === 'Active';
        return (
          <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
            isActive 
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
              : 'bg-white/5 text-white/50 border-white/10'
          }`}>
            {info.getValue()}
          </span>
        );
      },
    }),

    // Weight
    columnHelper.accessor('currentWeight', {
      header: `Weight (${weightLabel})`,
      cell: EditableCell,
    }),

    // Target Weight
    columnHelper.accessor('targetWeight', {
      header: `Target (${weightLabel})`,
      cell: EditableCell,
    }),

    // Compliance
    columnHelper.display({
      id: 'compliance',
      header: 'Compliance',
      cell: ({ row }) => {
        const c = row.original.workoutCompliance || 85;
        const color = c >= 85 ? 'text-emerald-400' : c >= 70 ? 'text-amber-400' : 'text-red-400';
        return (
          <span className={`text-xs font-mono font-medium ${color}`}>
            {c}%
          </span>
        );
      }
    }),

    // Actions
    columnHelper.display({
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex justify-end items-center gap-1 pr-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button 
            onClick={(e) => { e.stopPropagation(); onGenerateWorkout(row.original); }}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors"
            title="Generate Workout"
          >
            <Dumbbell size={14} />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); onAssignNutrition?.(row.original); }}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors"
            title="Assign Nutrition"
          >
            <Utensils size={14} />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); onViewAnalytics(row.original); }}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors"
            title="Open Client Overview Workspace"
          >
            <BarChart3 size={14} />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); onEdit(row.original); }}
            className="flex items-center gap-1 px-2 py-1 rounded bg-white/5 border border-white/10 text-[10px] font-medium text-white/60 hover:text-white hover:border-white/20 transition-all"
            title="Edit Client"
          >
            <Edit2 size={10} />
            Edit
          </button>
        </div>
      ),
    }),
  ];

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      globalFilter: searchQuery,
      rowSelection,
    },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    meta: {
      unitSystem,
      updateData: (rowIndex: number, columnId: string, value: unknown) => {
        const newData = data.map((row, index) => {
          if (index === rowIndex) {
            return {
              ...data[rowIndex]!,
              [columnId]: value,
              lastUpdated: new Date().toISOString().split('T')[0],
            };
          }
          return row;
        });
        onDataChange(newData);
      },
    },
  });

  return (
    <div className="w-full h-full overflow-hidden rounded-xl bg-[#0b0b0b] border border-white/[0.07] flex flex-col relative font-inter">
      <div className="overflow-y-auto flex-1 custom-scrollbar w-full">
        <table className="w-full text-left border-collapse table-fixed">
          <thead className="sticky top-0 z-20 bg-[#0b0b0b] border-b border-white/[0.07]">
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const isSelectCol = header.id === 'select';
                  const isNameCol = header.id === 'fullName';
                  const isActionCol = header.id === 'actions';
                  return (
                    <th
                      key={header.id}
                      className={`px-3 py-3 text-[10px] font-medium text-white/40 uppercase tracking-wider whitespace-nowrap cursor-pointer hover:text-white/60 transition-colors
                        ${isSelectCol ? 'w-10' : ''}
                        ${isNameCol ? 'w-[240px]' : ''}
                        ${isActionCol ? 'w-[180px]' : ''}
                      `}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <div className="flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getCanSort() && <ArrowUpDown size={10} className="opacity-40 shrink-0" />}
                      </div>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map(row => (
              <tr
                key={row.id}
                className={`group border-b border-white/[0.04] transition-colors ${row.getIsSelected() ? 'bg-white/[0.06]' : 'bg-transparent hover:bg-white/[0.03]'}`}
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className="px-3 py-3 text-xs text-white whitespace-nowrap overflow-hidden text-ellipsis"
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        
        {table.getRowModel().rows.length === 0 && (
          <div className="flex flex-col items-center justify-center p-12 text-white/40 text-xs">
            No clients match the current filters.
          </div>
        )}
      </div>
    </div>
  );
}
