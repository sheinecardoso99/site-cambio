import React, { useState } from 'react';
import { loadStripe } from '@stripe/js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import axios from 'axios';
import '../styles/Pagamentos.css';

const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLIC_KEY);

function FormaPagamento() {
  const stripe = useStripe();
  const elements = useElements();
  const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState('');

  const [dados, setDados] = useState({
    usuario_id: 1,
    valor: '',
    moeda: 'USD'
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setDados(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setCarregando(true);
    setMensagem('');

    try {
      // 1. Criar Payment Intent no backend
      const response = await axios.post('http://localhost:5000/api/pagamentos/criar-payment-intent', {
        usuario_id: dados.usuario_id,
        valor: parseFloat(dados.valor),
        moeda: dados.moeda,
        descricao: 'Conversão de moedas'
      });

      const { clientSecret } = response.data;

      // 2. Confirmar pagamento com Stripe
      const cardElement = elements.getElement(CardElement);
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            name: 'Cliente'
          }
        }
      });

      if (error) {
        setMensagem(`❌ Erro: ${error.message}`);
      } else if (paymentIntent.status === 'succeeded') {
        setMensagem('✅ Pagamento realizado com sucesso!');
        setDados({ usuario_id: 1, valor: '', moeda: 'USD' });
      } else {
        setMensagem(`⚠️ Status do pagamento: ${paymentIntent.status}`);
      }
    } catch (error) {
      setMensagem(`❌ Erro: ${error.response?.data?.error || error.message}`);
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="pagamento-container">
      <div className="pagamento-card">
        <h2>Realizar Pagamento</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Valor:</label>
            <input
              type="number"
              name="valor"
              value={dados.valor}
              onChange={handleInputChange}
              placeholder="Digite o valor"
              min="0.01"
              step="0.01"
              required
            />
          </div>

          <div className="form-group">
            <label>Moeda:</label>
            <select name="moeda" value={dados.moeda} onChange={handleInputChange}>
              <option value="USD">USD - Dólar Americano</option>
              <option value="EUR">EUR - Euro</option>
              <option value="BRL">BRL - Real Brasileiro</option>
              <option value="GBP">GBP - Libra Esterlina</option>
            </select>
          </div>

          <div className="form-group">
            <label>Informações do Cartão:</label>
            <CardElement className="card-element" />
          </div>

          <button type="submit" className="btn-pagar" disabled={carregando || !stripe}>
            {carregando ? 'Processando...' : `Pagar ${dados.valor || '0'} ${dados.moeda}`}
          </button>
        </form>

        {mensagem && (
          <div className={`mensagem ${mensagem.includes('✅') ? 'sucesso' : 'erro'}`}>
            {mensagem}
          </div>
        )}
      </div>
    </div>
  );
}

function Pagamentos() {
  return (
    <Elements stripe={stripePromise}>
      <FormaPagamento />
    </Elements>
  );
}

export default Pagamentos;
