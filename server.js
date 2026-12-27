const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));
app.use('/node_modules', express.static(path.join(__dirname, 'node_modules')));

app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    project: 'Weather Kashmir',
    message: 'Weather dashboard server is running'
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Weather Kashmir running on port ${PORT}`);
});
