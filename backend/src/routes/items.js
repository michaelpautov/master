const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const DATA_PATH = path.join(__dirname, '../../../data/items.json');

// Utility to read data (intentionally sync to highlight blocking issue)
async function readData() {
  const raw = await fs.promises.readFile(DATA_PATH, 'utf8');
  return JSON.parse(raw);
}

// GET /api/items
router.get('/', async (req, res, next) => {
  try {
    const data = await readData();
    const { limit, q, page = 1, pageSize = 50 } = req.query;
    let results = data;

    // Search filter
    if (q) {
      results = results.filter(item => 
        item.name.toLowerCase().includes(q.toLowerCase()) ||
        item.category.toLowerCase().includes(q.toLowerCase())
      );
    }

    const total = results.length;

    // Pagination or limit
    let actualPageSize = parseInt(pageSize);
    let actualPage = parseInt(page);
    
    if (limit) {
      // Backward compatibility with limit - override pagination
      results = results.slice(0, parseInt(limit));
      actualPageSize = total; // Для backward compatibility возвращаем исходное количество как pageSize
      actualPage = 1;
    } else if (page && pageSize) {
      const startIndex = (actualPage - 1) * actualPageSize;
      const endIndex = startIndex + actualPageSize;
      results = results.slice(startIndex, endIndex);
    }

    // Response with pagination metadata
    res.json({
      items: results,
      pagination: {
        page: actualPage,
        pageSize: actualPageSize,
        total,
        totalPages: Math.ceil(total / actualPageSize)
      }
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/items/:id
router.get('/:id', async (req, res, next) => {
  try {
    const data = await readData();
    const item = data.find(i => i.id === parseInt(req.params.id));
    if (!item) {
      const err = new Error('Item not found');
      err.status = 404;
      throw err;
    }
    res.json(item);
  } catch (err) {
    next(err);
  }
});

// POST /api/items
router.post('/', async (req, res, next) => {
  try {
    // TODO: Validate payload (intentional omission)
    const item = req.body;
    const data = await readData();
    item.id = Date.now();
    data.push(item);
    await fs.promises.writeFile(DATA_PATH, JSON.stringify(data, null, 2));
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

module.exports = router;