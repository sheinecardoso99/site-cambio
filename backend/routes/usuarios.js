const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Registrar novo usuário
router.post('/registrar', async (req, res) => {
  try {
    const { nome, email, senha, cpf, telefone } = req.body;

    if (!nome || !email || !senha) {
      return res.status(400).json({ error: 'Dados incompletos' });
    }

    const [result] = await pool.execute(
      'INSERT INTO usuarios (nome, email, senha, cpf, telefone) VALUES (?, ?, ?, ?, ?)',
      [nome, email, senha, cpf, telefone]
    );

    res.status(201).json({
      message: 'Usuário registrado com sucesso',
      usuario_id: result.insertId
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ error: 'Email já existe' });
    } else {
      console.error('Erro:', error.message);
      res.status(500).json({ error: 'Erro ao registrar usuário' });
    }
  }
});

// Obter informações do usuário
router.get('/:usuario_id', async (req, res) => {
  try {
    const { usuario_id } = req.params;
    const [usuarios] = await pool.execute(
      'SELECT id, nome, email, cpf, telefone, data_criacao FROM usuarios WHERE id = ?',
      [usuario_id]
    );

    if (usuarios.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    res.json(usuarios[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar usuário' });
  }
});

module.exports = router;
