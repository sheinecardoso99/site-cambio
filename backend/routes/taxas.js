const express = require('express');
const axios = require('axios');
const router = express.Router();
const pool = require('../config/database');

// Buscar taxas de câmbio usando Camada Monetária
router.get('/taxas/:moeda', async (req, res) => {
  try {
    const { moeda } = req.params;
    const apiKey = process.env.MONETARY_LAYER_API_KEY;
    const baseUrl = process.env.MONETARY_LAYER_BASE_URL || 'https://api.exchangerate-api.com/v4/latest';

    // Fazer requisição à API de câmbio
    const response = await axios.get(`${baseUrl}/${moeda}`, {
      params: { apikey: apiKey }
    });

    if (response.data && response.data.rates) {
      // Salvar no cache do banco de dados
      const rates = response.data.rates;
      for (const [moedaDestino, taxa] of Object.entries(rates)) {
        try {
          await pool.execute(
            'INSERT INTO taxas_cache (moeda_origem, moeda_destino, taxa) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE taxa = ?',
            [moeda, moedaDestino, taxa, taxa]
          );
        } catch (err) {
          console.error('Erro ao salvar taxa no cache:', err);
        }
      }

      res.json({
        moeda_base: moeda,
        taxas: rates,
        timestamp: new Date().toISOString()
      });
    } else {
      res.status(400).json({ error: 'Erro ao buscar taxas da API' });
    }
  } catch (error) {
    console.error('Erro:', error.message);
    res.status(500).json({ error: 'Erro ao buscar taxas de câmbio' });
  }
});

// Buscar taxa específica entre duas moedas
router.get('/taxa/:moedaOrigem/:moedaDestino', async (req, res) => {
  try {
    const { moedaOrigem, moedaDestino } = req.params;
    const baseUrl = process.env.MONETARY_LAYER_BASE_URL || 'https://api.exchangerate-api.com/v4/latest';

    const response = await axios.get(`${baseUrl}/${moedaOrigem}`);

    const taxa = response.data.rates[moedaDestino];

    if (taxa) {
      res.json({
        moeda_origem: moedaOrigem,
        moeda_destino: moedaDestino,
        taxa: taxa.toFixed(6),
        timestamp: new Date().toISOString()
      });
    } else {
      res.status(400).json({ error: 'Moeda não encontrada' });
    }
  } catch (error) {
    console.error('Erro:', error.message);
    res.status(500).json({ error: 'Erro ao buscar taxa de câmbio' });
  }
});

// Obter taxas do cache
router.get('/cache/:moeda', async (req, res) => {
  try {
    const { moeda } = req.params;
    const [taxas] = await pool.execute(
      'SELECT moeda_destino, taxa FROM taxas_cache WHERE moeda_origem = ? ORDER BY data_atualizacao DESC',
      [moeda]
    );

    res.json({
      moeda_origem: moeda,
      taxas: taxas,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar taxas do cache' });
  }
});

module.exports = router;
