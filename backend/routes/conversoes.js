const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Registrar uma conversão
router.post('/registrar', async (req, res) => {
  try {
    const { usuario_id, valor_origem, moeda_origem, moeda_destino, valor_destino, taxa } = req.body;

    if (!valor_origem || !moeda_origem || !moeda_destino || !valor_destino || !taxa) {
      return res.status(400).json({ error: 'Dados incompletos' });
    }

    const [result] = await pool.execute(
      'INSERT INTO conversoes (usuario_id, valor_origem, moeda_origem, moeda_destino, valor_destino, taxa) VALUES (?, ?, ?, ?, ?, ?)',
      [usuario_id, valor_origem, moeda_origem, moeda_destino, valor_destino, taxa]
    );

    res.status(201).json({
      message: 'Conversão registrada com sucesso',
      conversao_id: result.insertId
    });
  } catch (error) {
    console.error('Erro:', error.message);
    res.status(500).json({ error: 'Erro ao registrar conversão' });
  }
});

// Obter histórico de conversões
router.get('/historico/:usuario_id', async (req, res) => {
  try {
    const { usuario_id } = req.params;
    const [conversoes] = await pool.execute(
      'SELECT * FROM conversoes WHERE usuario_id = ? ORDER BY data_conversao DESC LIMIT 50',
      [usuario_id]
    );

    res.json(conversoes);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar histórico' });
  }
});

// Obter todas as conversões (sem filtro de usuário)
router.get('/todas', async (req, res) => {
  try {
    const [conversoes] = await pool.execute(
      'SELECT * FROM conversoes ORDER BY data_conversao DESC LIMIT 100'
    );

    res.json(conversoes);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar conversões' });
  }
});

module.exports = router;
