import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { initDb } from './db.js';
import { router } from './products.js';
import { spec } from './swagger.js';

try { process.loadEnvFile(); } catch { /* Docker passes real env variables */ }

const app = express();
app.use(express.json());
app.use('/swagger', swaggerUi.serve, swaggerUi.setup(spec));
app.get('/swagger.json', (req, res) => res.json(spec));
app.use('/api/products', router);

app.use((err, req, res, next) => {
  if (err.code === '23505') return res.status(409).json({ message: 'Product name already exists.' });
  console.error(err);
  res.status(err.status || 500).json({ message: err.status ? err.message : 'Server error.' });
});

await initDb();
const port = process.env.PORT || 5002;
app.listen(port, () => console.log(`Swagger: http://localhost:${port}/swagger`));
