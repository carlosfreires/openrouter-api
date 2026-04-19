const express = require('express');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Configuração de CORS para permitir requisições da extensão VS Code
app.use(cors());
app.use(express.json());

/**
 * Lista de Modelos de Elite Gratuitos (Pool de Resiliência)
 * IDs atualizados para evitar erros 404 (No endpoints found).
 * Ordem baseada em Estabilidade -> Inteligência -> Velocidade.
 */
const FREE_MODELS_POOL = [
    'google/gemini-2.0-flash-exp:free',       // Mais estável e rápido
    'meta-llama/llama-3.3-70b-instruct:free', // Mais inteligente (porém sofre muitos 429)
    'deepseek/deepseek-r1:free',              // Excelente para raciocínio lógico
    'qwen/qwen-2.5-72b-instruct:free',        // Versão estável do Qwen (sem o 404 do 32b coder)
    'mistralai/mistral-7b-instruct:free'      // Fallback leve de última instância
];

/**
 * Função Auxiliar para Chamadas Resilientes ao OpenRouter
 * Agora trata 404 e 429 como gatilhos para troca de modelo.
 */
async function callOpenRouterWithFallback(payload, attempt = 0) {
    try {
        const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', payload, {
            headers: {
                'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://cognos-tekton-ia.com',
                'X-Title': 'Cognos Tekton Multi-Model Proxy'
            },
            timeout: 95000 // Timeout alto para não cortar a IA no meio de um raciocínio
        });
        return response.data;
    } catch (error) {
        const status = error.response?.status;
        
        // Gatilhos de Fallback: 
        // 429 (Rate Limit), 404 (ID removido/indisponível), 5xx (Erro do provedor upstream)
        const needsFallback = status === 429 || status === 404 || status >= 500;

        if (needsFallback && attempt < FREE_MODELS_POOL.length) {
            const nextModel = FREE_MODELS_POOL[attempt];
            
            // Se o próximo modelo do pool for igual ao que acabou de falhar, pula para o seguinte
            if (nextModel === payload.model) {
                return callOpenRouterWithFallback(payload, attempt + 1);
            }

            console.warn(`\x1b[33m%s\x1b[0m`, `[Fallback] Falha no modelo ${payload.model} (Status: ${status}). Tentando ${nextModel}...`);
            
            const newPayload = { ...payload, model: nextModel };
            return callOpenRouterWithFallback(newPayload, attempt + 1);
        }

        // Se for um erro que não permite fallback (ex: 400 Bad Request por tokens demais) ou tentativas esgotadas
        throw error;
    }
}

/**
 * Rota de Teste (Health Check)
 */
app.get('/', (req, res) => {
    res.json({ 
        status: 'online', 
        message: 'Proxy Cognos Tekton IA operacional com Fallback Inteligente.',
        timestamp: new Date().toISOString(),
        pool_available: FREE_MODELS_POOL.length
    });
});

/**
 * Rota Principal de Chat
 */
app.post('/api/chat', async (req, res) => {
    try {
        const { model, messages, temperature, response_format } = req.body;

        // Validação básica de entrada
        if (!messages || !Array.isArray(messages)) {
            return res.status(400).json({ error: 'O campo "messages" é obrigatório e deve ser um array.' });
        }

        // Prepara o payload inicial. 
        // Se o modelo enviado pela extensão falhar, o pool assume.
        const initialPayload = {
            model: model || 'google/gemini-2.0-flash-exp:free',
            messages,
            temperature: temperature || 0.2,
            response_format: response_format || undefined
        };

        const data = await callOpenRouterWithFallback(initialPayload);
        
        // Log de sucesso indicando qual modelo realmente processou a tarefa
        console.log(`\x1b[32m%s\x1b[0m`, `[Sucesso] Requisição atendida por: ${data.model}`);
        
        res.json(data);

    } catch (error) {
        const errorData = error.response?.data || { error: error.message };
        const status = error.response?.status || 500;
        
        console.error(`\x1b[31m%s\x1b[0m`, `[Erro Crítico] Status ${status}:`, JSON.stringify(errorData));

        res.status(status).json(errorData);
    }
});

// Inicialização local
const PORT = process.env.PORT || 3000;
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`\x1b[36m%s\x1b[0m`, `[Proxy] Cognos Tekton IA rodando em http://localhost:${PORT}`);
        console.log(`[Proxy] Modelos em standby para falhas: ${FREE_MODELS_POOL.join(', ')}`);
    });
}

// Exportação para Vercel
module.exports = app;