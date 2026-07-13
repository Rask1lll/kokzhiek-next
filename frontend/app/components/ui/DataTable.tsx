import type { ReactNode } from "react";

export type TableColumn<T> = {
  label: string;
  cell: (row: T) => ReactNode;
  /** Первая строка карточки на телефоне: подпись не нужна */
  main?: boolean;
  /** Кнопки: справа в таблице, внизу карточки на телефоне */
  actions?: boolean;
};

/** На широком экране таблица, на телефоне те же данные карточками */
export function DataTable<T extends { id: number }>({ rows, columns }: { rows: T[]; columns: TableColumn<T>[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <table className="hidden w-full text-left text-[15px] md:table">
        <thead>
          <tr className="border-b border-slate-200">
            {columns.map((column) => (
              <th key={column.label} scope="col" className="px-5 py-3 text-[13px] font-medium text-slate-600">
                {column.actions ? <span className="sr-only">{column.label}</span> : column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((column) => (
                <td key={column.label} className="px-5 py-3 align-middle">
                  {column.actions ? <div className="flex justify-end gap-1">{column.cell(row)}</div> : column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-slate-200 md:hidden">
        {rows.map((row) => (
          <li key={row.id} className="space-y-2.5 p-4 text-[15px]">
            {columns.map((column) =>
              column.main || column.actions ? (
                <div key={column.label} className={column.actions ? "-mx-2 flex flex-wrap gap-1" : ""}>
                  {column.cell(row)}
                </div>
              ) : (
                <div key={column.label} className="flex items-center justify-between gap-4">
                  <span className="shrink-0 text-sm text-slate-600">{column.label}</span>
                  <span className="min-w-0 text-right wrap-anywhere">{column.cell(row)}</span>
                </div>
              )
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TableSkeleton() {
  return (
    <div className="animate-pulse divide-y divide-slate-200 rounded-2xl border border-slate-200" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-4 p-4">
          <div className="size-9 rounded-[10px] bg-slate-200" />
          <div className="h-4 w-1/3 rounded bg-slate-200" />
          <div className="ml-auto h-4 w-20 rounded bg-slate-200" />
        </div>
      ))}
    </div>
  );
}
