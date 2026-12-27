import {
  tableFeatures,
  columnSizingFeature,
  rowSortingFeature,
  rowPaginationFeature,
  type ColumnDef,
  type RowData,
  type ReactTable
} from "@tanstack/react-table";

export const features = tableFeatures({
  columnSizingFeature,
  rowSortingFeature,
  rowPaginationFeature
});

export type DataTableColumn<T extends RowData> =
  ColumnDef<typeof features, T>;

export type DataTableInstance<T extends RowData> = 
  ReactTable<typeof features, T>;