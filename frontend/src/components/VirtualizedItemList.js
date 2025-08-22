import React, { memo } from 'react';
import { FixedSizeList as List } from 'react-window';
import { Link } from 'react-router-dom';

const ITEM_HEIGHT = 90;

const ItemRow = memo(({ index, style, data }) => {
  const item = data[index];
  
  if (!item) {
    return (
      <div style={style}>
        <div style={{ 
          padding: '15px',
          border: '1px solid #eee',
          borderRadius: '8px',
          backgroundColor: '#f0f0f0',
          margin: '5px 10px',
          height: ITEM_HEIGHT - 10
        }}>
          Загрузка...
        </div>
      </div>
    );
  }

  return (
    <div style={style}>
      <div style={{ 
        marginBottom: '10px',
        padding: '15px',
        border: '1px solid #eee',
        borderRadius: '8px',
        backgroundColor: '#f9f9f9',
        margin: '5px 10px',
        height: ITEM_HEIGHT - 10
      }}>
        <Link 
          to={'/items/' + item.id}
          style={{ 
            textDecoration: 'none',
            color: '#333',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            height: '100%'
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
      </div>
    </div>
  );
});

function VirtualizedItemList({ items, height = 400 }) {
  return (
    <List
      height={height}
      itemCount={items.length}
      itemSize={ITEM_HEIGHT}
      itemData={items}
      overscanCount={5}
    >
      {ItemRow}
    </List>
  );
}

export default memo(VirtualizedItemList);
