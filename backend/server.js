const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const pool = require('./config/database');
const createTables = require('./config/createTables');

const taxasRoutes = require('./routes/taxas');
const conversoesRoutes = require('./routes/conversoes');
const pagamentosRoutes = require('./routes/pagamentos');
const usuariosRoutes = require('./routes/usuarios');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Rotas
app.use('/api/taxas', taxasRoutes);
app.use('/api/conversoes', conversoesRoutes);
app.use('/api/pagamentos', pagamentosRoutes);
app.use('/api/usuarios', usuariosRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'API funcionando corretamente',
    timestamp: new Date().toISOString()
  });
});

// Inicializar tabelas do banco de dados na primeira execução
app.get('/api/init-db', async (req, res) => {
  try {
    await createTables();
    res.json({ message: 'Banco de dados inicializado com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao inicializar banco de dados' });
  }
});

// Tratamento de erros
app.use((err, req, res, next) => {
  console.error('Erro:', err);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
  console.log(`📊 Banco de dados: ${process.env.MYSQL_DATABASE}`);
  console.log(`💳 Stripe integrado`);
  console.log(`💱 Camada Monetária integrada`);
});
