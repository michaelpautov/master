const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const DATA_PATH = path.join(__dirname, '../../../data/items.json');

let cachedStats = null;
let lastModified = null;

// GET /api/stats
router.get('/', async (req, res, next) => {
  try {
    const stat = await fs.promises.stat(DATA_PATH);
    
    // Если файл не изменился - отдаём кэш
    if (cachedStats && stat.mtime.getTime() === lastModified) {
      return res.json(cachedStats);
    }
    
    // Файл изменился - пересчитываем
    const raw = await fs.promises.readFile(DATA_PATH, 'utf8');
    const items = JSON.parse(raw);
    
    cachedStats = {
      total: items.length,
      averagePrice: items.reduce((acc, cur) => acc + cur.price, 0) / items.length
    };
    lastModified = stat.mtime.getTime();
    
    res.json(cachedStats);
  } catch (err) {
    next(err);
  }
});

module.exports = router;