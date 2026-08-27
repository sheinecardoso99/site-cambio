const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const router = express.Router();
const pool = require('../config/database');

// Criar intent de pagamento com Stripe
router.post('/criar-payment-intent', async (req, res) => {
  try {
    const { usuario_id, valor, moeda = 'USD', descricao } = req.body;

    if (!usuario_id || !valor) {
      return res.status(400).json({ error: 'Dados incompletos' });
    }

    // Converter valor para centavos (Stripe trabalha com a menor unidade)
    const valorEmCentavos = Math.round(valor * 100);

    // Criar Payment Intent no Stripe
    const paymentIntent = await stripe.paymentIntents.create({
      amount: valorEmCentavos,
      currency: moeda.toLowerCase(),
      metadata: {
        usuario_id: usuario_id,
        descricao: descricao || 'Conversão de moedas'
      }
    });

    // Registrar transação no banco de dados
    const [result] = await pool.execute(
      'INSERT INTO transacoes (usuario_id, stripe_payment_intent_id, valor, moeda, status) VALUES (?, ?, ?, ?, ?)',
      [usuario_id, paymentIntent.id, valor, moeda, 'pendente']
    );

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      transacao_id: result.insertId,
      valor: valor,
      moeda: moeda
    });
  } catch (error) {
    console.error('Erro ao criar payment intent:', error.message);
    res.status(500).json({ error: 'Erro ao criar pagamento' });
  }
});

// Confirmar pagamento
router.post('/confirmar-pagamento', async (req, res) => {
  try {
    const { paymentIntentId, usuario_id } = req.body;

    if (!paymentIntentId) {
      return res.status(400).json({ error: 'Payment Intent ID é necessário' });
    }

    // Obter status do Payment Intent no Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    // Atualizar status da transação no banco de dados
    let status = 'falhou';
    if (paymentIntent.status === 'succeeded') {
      status = 'concluído';
    } else if (paymentIntent.status === 'processing') {
      status = 'processando';
    }

    await pool.execute(
      'UPDATE transacoes SET status = ? WHERE stripe_payment_intent_id = ?',
      [status, paymentIntentId]
    );

    res.json({
      status: paymentIntent.status,
      mensagem: paymentIntent.status === 'succeeded' ? 'Pagamento concluído com sucesso!' : 'Pagamento em processamento',
      paymentIntentId: paymentIntentId
    });
  } catch (error) {
    console.error('Erro ao confirmar pagamento:', error.message);
    res.status(500).json({ error: 'Erro ao confirmar pagamento' });
  }
});

// Obter histórico de transações
router.get('/historico/:usuario_id', async (req, res) => {
  try {
    const { usuario_id } = req.params;
    const [transacoes] = await pool.execute(
      'SELECT * FROM transacoes WHERE usuario_id = ? ORDER BY data_transacao DESC LIMIT 50',
      [usuario_id]
    );

    res.json(transacoes);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar histórico de transações' });
  }
});

// Webhook do Stripe para confirmar pagamentos
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  try {
    const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);

    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object;
      
      // Atualizar status da transação
      await pool.execute(
        'UPDATE transacoes SET status = ? WHERE stripe_payment_intent_id = ?',
        ['concluído', paymentIntent.id]
      );

      console.log('✅ Pagamento confirmado:', paymentIntent.id);
    } else if (event.type === 'payment_intent.payment_failed') {
      const paymentIntent = event.data.object;
      
      // Atualizar status da transação
      await pool.execute(
        'UPDATE transacoes SET status = ? WHERE stripe_payment_intent_id = ?',
        ['falhou', paymentIntent.id]
      );

      console.log('❌ Pagamento falhou:', paymentIntent.id);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Erro no webhook:', error.message);
    res.status(400).send(`Webhook Error: ${error.message}`);
  }
});

module.exports = router;
