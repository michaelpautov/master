const request = require('supertest');
const express = require('express');
const fs = require('fs');
const path = require('path');
const itemsRouter = require('../items');

// Мокаем файловую систему
jest.mock('fs', () => ({
  readFileSync: jest.fn(),
  writeFileSync: jest.fn(),
  promises: {
    readFile: jest.fn(),
    writeFile: jest.fn()
  }
}));

const app = express();
app.use(express.json());
app.use('/api/items', itemsRouter);

// Middleware для обработки ошибок (должен быть после роутов)
app.use((err, req, res, next) => {
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';
  res.status(status).json({ error: message });
});

// Тестовые данные
const mockData = [
  { id: 1, name: "Test Item 1", category: "Electronics", price: 100 },
  { id: 2, name: "Test Item 2", category: "Books", price: 50 },
  { id: 3, name: "Another Item", category: "Electronics", price: 200 }
];

describe('Items API', () => {
  beforeEach(() => {
    // Мокаем чтение файла (promises версия)
    fs.promises.readFile.mockResolvedValue(JSON.stringify(mockData));
    fs.promises.writeFile.mockResolvedValue();
    
    // Оставляем старые моки для совместимости
    fs.readFileSync.mockReturnValue(JSON.stringify(mockData));
    fs.writeFileSync.mockImplementation(() => {});
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/items', () => {
    test('should return all items with pagination', async () => {
      const response = await request(app)
        .get('/api/items')
        .expect(200);
      
      expect(response.body.items).toEqual(mockData);
      expect(response.body.items).toHaveLength(3);
      expect(response.body.pagination).toEqual({
        page: 1,
        pageSize: 50,
        total: 3,
        totalPages: 1
      });
    });

    test('should filter items by search query (case insensitive)', async () => {
      const response = await request(app)
        .get('/api/items?q=test item 1')
        .expect(200);
      
      expect(response.body.items).toHaveLength(1);
      expect(response.body.items[0].name).toBe("Test Item 1");
      expect(response.body.pagination.total).toBe(1);
    });

    test('should filter items by search query (partial match)', async () => {
      const response = await request(app)
        .get('/api/items?q=item')
        .expect(200);
      
      expect(response.body.items).toHaveLength(3); // All items contain "item"
      expect(response.body.pagination.total).toBe(3);
    });

    test('should return empty array for non-matching search', async () => {
      const response = await request(app)
        .get('/api/items?q=nonexistent')
        .expect(200);
      
      expect(response.body.items).toHaveLength(0);
      expect(response.body.pagination.total).toBe(0);
    });

    test('should limit results (backward compatibility)', async () => {
      const response = await request(app)
        .get('/api/items?limit=2')
        .expect(200);
      
      expect(response.body.items).toHaveLength(2);
      expect(response.body.items[0]).toEqual(mockData[0]);
      expect(response.body.items[1]).toEqual(mockData[1]);
      expect(response.body.pagination.total).toBe(3);
      expect(response.body.pagination.page).toBe(1);
    });

    test('should combine search and limit', async () => {
      const response = await request(app)
        .get('/api/items?q=item&limit=1')
        .expect(200);
      
      expect(response.body.items).toHaveLength(1);
    });

    test('should handle pagination', async () => {
      const response = await request(app)
        .get('/api/items?page=1&pageSize=2')
        .expect(200);
      
      expect(response.body.items).toHaveLength(2);
      expect(response.body.pagination).toEqual({
        page: 1,
        pageSize: 2,
        total: 3,
        totalPages: 2
      });
    });

    test('should handle file read error', async () => {
      fs.promises.readFile.mockRejectedValue(new Error('File not found'));

      await request(app)
        .get('/api/items')
        .expect(500);
    });

    test('should handle JSON parse error', async () => {
      fs.promises.readFile.mockResolvedValue('invalid json');

      await request(app)
        .get('/api/items')
        .expect(500);
    });
  });

  describe('GET /api/items/:id', () => {
    test('should return specific item by id', async () => {
      const response = await request(app)
        .get('/api/items/1')
        .expect(200);
      
      expect(response.body).toEqual(mockData[0]);
    });

    test('should return another specific item', async () => {
      const response = await request(app)
        .get('/api/items/2')
        .expect(200);
      
      expect(response.body).toEqual(mockData[1]);
    });

    test('should return 404 for non-existent item', async () => {
      const response = await request(app)
        .get('/api/items/999')
        .expect(404);
      
      expect(response.body.error).toBe('Item not found');
    });

    test('should return 404 for invalid id format', async () => {
      const response = await request(app)
        .get('/api/items/abc')
        .expect(404);
      
      expect(response.body.error).toBe('Item not found');
    });

    test('should handle file read error', async () => {
      fs.promises.readFile.mockRejectedValue(new Error('File not found'));

      await request(app)
        .get('/api/items/1')
        .expect(500);
    });
  });

  describe('POST /api/items', () => {
    test('should create new item successfully', async () => {
      const newItem = { 
        name: "New Test Item", 
        category: "Test Category", 
        price: 75 
      };
      
      const response = await request(app)
        .post('/api/items')
        .send(newItem)
        .expect(201);
      
      expect(response.body.name).toBe(newItem.name);
      expect(response.body.category).toBe(newItem.category);
      expect(response.body.price).toBe(newItem.price);
      expect(response.body.id).toBeDefined();
      expect(typeof response.body.id).toBe('number');
    });

    test('should generate unique timestamps for id', async () => {
      const newItem1 = { name: "Item 1", category: "Test", price: 10 };
      const newItem2 = { name: "Item 2", category: "Test", price: 20 };
      
      const response1 = await request(app)
        .post('/api/items')
        .send(newItem1)
        .expect(201);
      
      // Небольшая задержка чтобы timestamp отличался
      await new Promise(resolve => setTimeout(resolve, 1));
      
      const response2 = await request(app)
        .post('/api/items')
        .send(newItem2)
        .expect(201);
      
      expect(response1.body.id).not.toBe(response2.body.id);
    });

    test('should handle empty request body', async () => {
      const response = await request(app)
        .post('/api/items')
        .send({})
        .expect(201);
      
      expect(response.body.id).toBeDefined();
    });

    test('should handle file read error', async () => {
      fs.promises.readFile.mockRejectedValue(new Error('File not found'));

      const newItem = { name: "Test", category: "Test", price: 100 };
      
      await request(app)
        .post('/api/items')
        .send(newItem)
        .expect(500);
    });

    test('should handle file write error', async () => {
      fs.promises.writeFile.mockRejectedValue(new Error('Permission denied'));

      const newItem = { name: "Test", category: "Test", price: 100 };
      
      await request(app)
        .post('/api/items')
        .send(newItem)
        .expect(500);
    });

    test('should verify file operations are called', async () => {
      const newItem = { name: "Test", category: "Test", price: 100 };
      
      await request(app)
        .post('/api/items')
        .send(newItem)
        .expect(201);
      
      expect(fs.promises.readFile).toHaveBeenCalled();
      expect(fs.promises.writeFile).toHaveBeenCalled();
    });
  });
});
