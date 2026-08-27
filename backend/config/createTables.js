const mysql = require('mysql2/promise');
require('dotenv').config();

const createTables = async () => {
  try {
    const connection = await mysql.createConnection({
      host: process.env.MYSQL_HOST || 'localhost',
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD,
      database: process.env.MYSQL_DATABASE || 'cambio_db'
    });

    // Tabela de Usuários
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        senha VARCHAR(255) NOT NULL,
        cpf VARCHAR(11) UNIQUE,
        telefone VARCHAR(15),
        data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        data_atualizacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Tabela de Conversões
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS conversoes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT,
        valor_origem DECIMAL(15, 2) NOT NULL,
        moeda_origem VARCHAR(3) NOT NULL,
        moeda_destino VARCHAR(3) NOT NULL,
        valor_destino DECIMAL(15, 2) NOT NULL,
        taxa DECIMAL(10, 6) NOT NULL,
        data_conversao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
      )
    `);

    // Tabela de Transações (Pagamentos via Stripe)
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS transacoes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT NOT NULL,
        stripe_payment_intent_id VARCHAR(255) UNIQUE,
        valor DECIMAL(15, 2) NOT NULL,
        moeda VARCHAR(3) NOT NULL,
        status VARCHAR(50) DEFAULT 'pendente',
        metodo_pagamento VARCHAR(50),
        data_transacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
      )
    `);

    // Tabela de Taxas de Câmbio Cache
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS taxas_cache (
        id INT AUTO_INCREMENT PRIMARY KEY,
        moeda_origem VARCHAR(3) NOT NULL,
        moeda_destino VARCHAR(3) NOT NULL,
        taxa DECIMAL(10, 6) NOT NULL,
        data_atualizacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    console.log('✅ Tabelas criadas com sucesso!');
    await connection.end();
  } catch (error) {
    console.error('❌ Erro ao criar tabelas:', error.message);
  }
};

if (require.main === module) {
  createTables();
}

module.exports = createTables;
