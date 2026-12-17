import { useCallback, useState } from 'react';

/**
 * Reusable 1-based UI state helper for Spring Data server-side paged endpoints.
 */
export function useServerPagination(initialPageSize = 10) {
  const [page, setPageState] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const applyResponse = useCallback((paged) => {
    setTotalItems(paged?.totalElements || 0);
    setTotalPages(Math.max(1, paged?.totalPages || 1));
  }, []);

  const setPage = useCallback((nextPage) => {
    setPageState(Math.max(1, nextPage));
  }, []);

  const setPageSize = useCallback((nextSize) => {
    setPageSizeState(nextSize);
    setPageState(1);
  }, []);

  const startIndex = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIndex = Math.min(page * pageSize, totalItems);

  return {
    page,
    apiPage: Math.max(0, page - 1),
    pageSize,
    totalItems,
    totalPages,
    startIndex,
    endIndex,
    setPage,
    setPageSize,
    applyResponse,
  };
}
