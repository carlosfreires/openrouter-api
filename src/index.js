const express = require('express');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

app.post('/api/chat', async (req, res) => {
    try {
        const { model, messages, temperature, response_format } = req.body;

        // Injeta a chave que está segura no ambiente do Vercel
        const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
            model: model || 'deepseek/deepseek-r1',
            messages,
            temperature: temperature || 0.2,
            response_format
        }, {
            headers: {
                'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://cognos-tekton-ia.com',
                'X-Title': 'Cognos Tekton IA Proxy'
            }
        });

        res.json(response.data);
    } catch (error) {
        console.error('Erro na Proxy:', error.response?.data || error.message);
        res.status(error.response?.status || 500).json(error.response?.data || { error: 'Erro interno' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Proxy rodando na porta ${PORT}`));

module.exports = app; // Necessário para o Vercel