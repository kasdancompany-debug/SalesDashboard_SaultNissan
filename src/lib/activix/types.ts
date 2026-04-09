export type DateRangeFilter = {
  startDate?: string;
  endDate?: string;
};

export type PaginationFilter = {
  page?: number;
  pageSize?: number;
};

export type ActivixListResponse<TRecord = Record<string, unknown>> = {
  data: TRecord[];
  pagination?: {
    page: number;
    pageSize: number;
    totalPages?: number;
    totalRecords?: number;
    hasMore?: boolean;
  };
};

export type LocalLeadInsert = {
  external_id: string;
  source_id: string;
  salesperson_id: string | null;
  campaign: string | null;
  provider: string | null;
  form_name: string | null;
  appointment_generated: boolean;
  sold: boolean;
  sold_date: string | null;
  appointment_date: string | null;
  close_status: string;
  raw_payload: Record<string, unknown>;
  created_at: string;
};
