import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useData } from '../state/DataContext';
import { Link } from 'react-router-dom';
import VirtualizedItemList from '../components/VirtualizedItemList';

function Items() {
  const { items, pagination, loading, fetchItems } = useData();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  
  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch items when page or search changes
  useEffect(() => {
    const controller = new AbortController();
    
    fetchItems(controller.signal, currentPage, 50, debouncedSearchQuery).catch(err => {
      if (!controller.signal.aborted) {
        console.error(err);
      }
    });

    return () => {
      controller.abort();
    };
  }, [fetchItems, currentPage, debouncedSearchQuery]);

  // Reset page when search changes
  useEffect(() => {
    if (debouncedSearchQuery !== searchQuery) {
      setCurrentPage(1);
    }
  }, [debouncedSearchQuery, searchQuery]);

  const handleSearchChange = useCallback((e) => {
    setSearchQuery(e.target.value);
  }, []);

  const handlePageChange = useCallback((newPage) => {
    setCurrentPage(newPage);
  }, []);

  const generatePageNumbers = useMemo(() => {
    const { totalPages } = pagination;
    const pages = [];
    const maxVisiblePages = 5;
    
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    
    return pages;
  }, [currentPage, pagination.totalPages]);

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <div style={{ marginBottom: '20px' }}>
        <input
          type="text"
          placeholder="Поиск по названию или категории..."
          value={searchQuery}
          onChange={handleSearchChange}
          style={{
            width: '100%',
            maxWidth: '400px',
            padding: '10px',
            fontSize: '16px',
            border: '2px solid #ddd',
            borderRadius: '8px'
          }}
        />
      </div>

      {loading && <p style={{ color: '#666' }}>Загрузка...</p>}
      
      {!loading && items.length === 0 && (
        <p style={{ color: '#666', textAlign: 'center' }}>
          {searchQuery ? 'Ничего не найдено' : 'Нет элементов для отображения'}
        </p>
      )}

      {!loading && items.length > 0 && (
        <>
          <div style={{ marginBottom: '20px', color: '#666' }}>
            Показано {items.length} из {pagination.total} элементов
            {searchQuery && <span> (фильтр: "{searchQuery}")</span>}
          </div>
          
          {pagination.total > 50 ? (
            <VirtualizedItemList items={items} height={500} />
          ) : (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {items.map(item => (
                <li 
                  key={item.id} 
                  style={{ 
                    marginBottom: '10px',
                    padding: '15px',
                    border: '1px solid #eee',
                    borderRadius: '8px',
                    backgroundColor: '#f9f9f9'
                  }}
                >
                  <Link 
                    to={'/items/' + item.id}
                    style={{ 
                      textDecoration: 'none',
                      color: '#333',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '5px' }}>
                        {item.name}
                      </div>
                      <div style={{ color: '#666', fontSize: '14px' }}>
                        {item.category}
                      </div>
                    </div>
                    <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#2c5aa0' }}>
                      ${item.price}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center',
              gap: '10px',
              marginTop: '30px'
            }}>
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                style={{
                  padding: '8px 12px',
                  border: '1px solid #ddd',
                  backgroundColor: currentPage === 1 ? '#f5f5f5' : '#fff',
                  color: currentPage === 1 ? '#ccc' : '#333',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                  borderRadius: '4px'
                }}
              >
                ← Назад
              </button>
              
              {generatePageNumbers.map(pageNum => (
                <button
                  key={pageNum}
                  onClick={() => handlePageChange(pageNum)}
                  style={{
                    padding: '8px 12px',
                    border: '1px solid #ddd',
                    backgroundColor: pageNum === currentPage ? '#2c5aa0' : '#fff',
                    color: pageNum === currentPage ? '#fff' : '#333',
                    cursor: 'pointer',
                    borderRadius: '4px',
                    fontWeight: pageNum === currentPage ? 'bold' : 'normal'
                  }}
                >
                  {pageNum}
                </button>
              ))}
              
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === pagination.totalPages}
                style={{
                  padding: '8px 12px',
                  border: '1px solid #ddd',
                  backgroundColor: currentPage === pagination.totalPages ? '#f5f5f5' : '#fff',
                  color: currentPage === pagination.totalPages ? '#ccc' : '#333',
                  cursor: currentPage === pagination.totalPages ? 'not-allowed' : 'pointer',
                  borderRadius: '4px'
                }}
              >
                Вперед →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Items;