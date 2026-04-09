import { ActivixListResponse, DateRangeFilter, PaginationFilter } from "@/lib/activix/types";

function getActivixConfig() {
  const baseUrl = process.env.ACTIVIX_API_BASE_URL;
  const bearerToken = process.env.ACTIVIX_API_BEARER_TOKEN;

  if (!baseUrl) throw new Error("Missing ACTIVIX_API_BASE_URL");
  if (!bearerToken) throw new Error("Missing ACTIVIX_API_BEARER_TOKEN");

  return {
    baseUrl: baseUrl.replace(/\/+$/, ""),
    bearerToken,
  };
}

function buildQuery(params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  }
  return query.toString();
}

export async function activixFetch<TResponse>(
  path: string,
  init?: RequestInit,
): Promise<TResponse> {
  const { baseUrl, bearerToken } = getActivixConfig();
  const url = `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;

  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${bearerToken}`,
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const text = await response.text();
  const payload = text ? (JSON.parse(text) as unknown) : {};

  if (!response.ok) {
    const errorMessage =
      typeof payload === "object" && payload && "message" in payload
        ? String((payload as { message?: string }).message)
        : `Activix request failed with status ${response.status}`;
    throw new Error(errorMessage);
  }

  return payload as TResponse;
}

export async function fetchActivixLeadsPage<TRecord = Record<string, unknown>>(
  options: DateRangeFilter & PaginationFilter,
) {
  const query = buildQuery({
    page: options.page ?? 1,
    pageSize: options.pageSize ?? 100,
    startDate: options.startDate,
    endDate: options.endDate,
  });

  return activixFetch<ActivixListResponse<TRecord>>(`/leads?${query}`);
}

export async function fetchAllActivixLeads<TRecord = Record<string, unknown>>(
  filters: DateRangeFilter & { pageSize?: number },
) {
  const pageSize = filters.pageSize ?? 100;
  let page = 1;
  let hasMore = true;
  const allRecords: TRecord[] = [];

  while (hasMore) {
    const result = await fetchActivixLeadsPage<TRecord>({
      ...filters,
      page,
      pageSize,
    });

    const records = Array.isArray(result.data) ? result.data : [];
    allRecords.push(...records);

    const pagination = result.pagination;
    if (pagination?.hasMore !== undefined) {
      hasMore = pagination.hasMore;
    } else if (pagination?.totalPages !== undefined) {
      hasMore = page < pagination.totalPages;
    } else {
      hasMore = records.length >= pageSize;
    }

    page += 1;
  }

  return allRecords;
}
