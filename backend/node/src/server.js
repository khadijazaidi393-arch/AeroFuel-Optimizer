require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const runsRoutes = require('./routes/runs');
const weatherRoutes = require('./routes/weather');
const calcRoutes = require('./routes/calc');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, '../../../frontend')));

app.use('/api/runs', runsRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/calc', calcRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../../../frontend/index.html'));
});

app.listen(PORT, () => {
  console.log(`AeroFuel API running on http://localhost:${PORT}`);
});
