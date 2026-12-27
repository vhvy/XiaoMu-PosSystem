import type { ListQueryParams, PaginationResult } from "@repo/shared/schema";
import { functionalUpdate, useTable, type RowData } from "@tanstack/react-table";
import { features, type DataTableColumn } from "./features";
import { useMemo, type Dispatch, type SetStateAction } from "react";
import type { ZodType } from "zod";

type TableParams = ListQueryParams & {
  sortBy: string;
};

interface Options<T extends RowData, P extends TableParams> {
  columns: DataTableColumn<T>[];
  data: PaginationResult<T> | undefined;
  params: P;
  setParams: Dispatch<SetStateAction<P>>;
  sortBySchema: ZodType<P["sortBy"]>;
  getRowId: (row: T) => string;
};

function paginationOf(p: TableParams) {
  return {
    pageIndex: p.page - 1,
    pageSize: p.pageSize
  };
}

function sortingOf(p: TableParams) {
  return [
    {
      id: p.sortBy,
      desc: p.sortOrder === "desc"
    }
  ];
}

const emptyRows: never[] = [];

export function useDataTable<
  T extends RowData,
  P extends TableParams
>({
  columns,
  data,
  params,
  setParams,
  sortBySchema,
  getRowId
}: Options<T, P>) {
  const state = useMemo(() => ({
    pagination: paginationOf(params),
    sorting: sortingOf(params)
  }), [params]);

  return useTable({
    features,
    columns,
    data: data?.list ?? emptyRows,
    rowCount: data?.total ?? 0,
    getRowId,

    state,

    manualPagination: true,
    manualSorting: true,

    enableMultiSort: false,
    enableSortingRemoval: false,

    onPaginationChange: updater => {
      setParams(prev => {
        const next = functionalUpdate(
          updater,
          paginationOf(prev)
        );

        return {
          ...prev,
          page: next.pageSize === prev.pageSize
            ? next.pageIndex + 1
            : 1,
          pageSize: next.pageSize
        };
      });
    },

    onSortingChange: updater => {
      setParams(prev => {
        const [sort] = functionalUpdate(
          updater,
          sortingOf(prev)
        );

        if (!sort) return prev;

        const result = sortBySchema.safeParse(sort.id);

        if (!result.success) return prev;

        return {
          ...prev,
          page: 1,
          sortBy: result.data,
          sortOrder: sort.desc ? "desc" : "asc"
        };
      });
    }
  });
}