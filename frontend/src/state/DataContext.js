import React, { createContext, useCallback, useContext, useState } from 'react';

const DataContext = createContext();

export function DataProvider({ children }) {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 50, // Увеличили для виртуализации
    total: 0,
    totalPages: 0
  });
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchItems = useCallback(async (signal, page = 1, pageSize = 50, q = '') => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: pageSize.toString()
      });
      if (q) params.append('q', q);
      
      const res = await fetch(`http://localhost:3001/api/items?${params.toString()}`, { signal });
      const json = await res.json();
      
      if (!signal?.aborted) {
        setItems(json.items || json); // Support both new and old format
        setPagination(json.pagination || {
          page: 1,
          pageSize: 20,
          total: Array.isArray(json) ? json.length : (json.items?.length || 0),
          totalPages: 1
        });
      }
    } catch (error) {
      if (!signal?.aborted) {
        console.error('Error fetching items:', error);
        setItems([]);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  const searchItems = useCallback((query) => {
    setSearchQuery(query);
  }, []);

  return (
    <DataContext.Provider value={{ 
      items, 
      pagination, 
      loading,
      searchQuery,
      fetchItems,
      searchItems
    }}>
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);