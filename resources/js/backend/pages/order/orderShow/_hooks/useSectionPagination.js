import { useEffect, useMemo, useState } from 'react';

function useSectionPagination(rows, perPage = 3) {
    const [page, setPage] = useState(1);
    const pageSize = Number(perPage) > 0 ? Number(perPage) : 3;
    const total = rows.length;
    const lastPage = Math.max(Math.ceil(total / pageSize), 1);
    const from = total ? (page - 1) * pageSize + 1 : 0;
    const to = Math.min(page * pageSize, total);
    const paginatedRows = useMemo(() => rows.slice((page - 1) * pageSize, page * pageSize), [rows, page, pageSize]);

    useEffect(() => {
        setPage((currentPage) => (currentPage === 1 ? currentPage : 1));
    }, [rows, pageSize]);

    useEffect(() => {
        if (page > lastPage) {
            setPage(lastPage);
        }
    }, [lastPage, page]);

    return {
        page,
        lastPage,
        from,
        to,
        total,
        paginatedRows,
        setPage,
    };
}

export default useSectionPagination;
