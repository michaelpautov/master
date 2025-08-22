import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

function ItemDetail() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    setError(null);
    
    fetch('/api/items/' + id)
      .then(res => res.ok ? res.json() : Promise.reject(res))
      .then((item) => {
        setItem(item);
        setLoading(false);
      })
      .catch((error) => {
        console.error('Error loading item:', error);
        setError('Не удалось загрузить элемент');
        setLoading(false);
      });
  }, [id]);

  if (loading) return <p>Загрузка...</p>;
  
  if (error) return (
    <div style={{padding: 16}}>
      <p style={{color: 'red'}}>{error}</p>
      <button onClick={() => navigate('/')}>Вернуться к списку</button>
    </div>
  );

  return (
    <div style={{padding: 16}}>
      <h2>{item.name}</h2>
      <p><strong>Category:</strong> {item.category}</p>
      <p><strong>Price:</strong> ${item.price}</p>
      <button onClick={() => navigate('/')} style={{marginTop: 20}}>
        ← Назад к списку
      </button>
    </div>
  );
}

export default ItemDetail;