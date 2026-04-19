# 🛡️ Cognos Tekton Multi-Model Proxy

Este é o servidor de backend (Proxy) essencial para o funcionamento do **Cognos Tekton IA**. Ele atua como uma camada de segurança e resiliência, gerenciando chaves de API, tratando limites de taxa (Rate Limits) e realizando fallbacks automáticos entre modelos gratuitos.

## 🚀 Como Clonar e Rodar

### Pré-requisitos

- [Node.js](https://nodejs.org/)
- Uma API Key do [OpenRouter](https://openrouter.ai/)

### Passo a Passo

1. **Clonar o Repositório:**

   ```bash
   git clone [https://github.com/seu-usuario/openrouter-api.git](https://github.com/seu-usuario/openrouter-api.git)
   cd openrouter-api
   ```

1. **Instalar Dependências:**

    ```bash
    npm install
    ```

1. **Configurar Variáveis de Ambiente:**

- Crie um arquivo .env na raiz:

    ```.env
    OPENROUTER_API_KEY=sua_chave_aqui
    PORT=3000
    ```

1. **Rodar em Desenvolvimento:**

    ```bash
    npm run dev
    ```

---

## 🛡️ Motor de Fallback (Resiliência)

O grande diferencial deste proxy é o ```FREE_MODELS_POOL```. Localizado em ```src/index.js```, este array define a ordem de tentativa caso o OpenRouter retorne erro 429 (Rate Limit) ou 404 (Modelo Indisponível).

**Como Gerenciar o Pool de Modelos:**

- Para adicionar ou remover modelos, edite a constante ```FREE_MODELS_POOL```:

    ```bash
    const FREE_MODELS_POOL = [
    'google/gemini-2.0-flash-exp:free', // Recomendado como 1º (Mais estável)
    'meta-llama/llama-3.3-70b-instruct:free',
    'deepseek/deepseek-r1:free',
    'qwen/qwen-2.5-72b-instruct:free'
    ];
    ```

**Dica:** Visite o site do OpenRouter com filtro "Free" para validar se os IDs ainda existem e evitar erros 404.

## 🔗 Sinergia com a Extensão (cognos-tekton-ia)

O Proxy é o "guarda-costas" da extensão.

1. **Interdependência de IDs:** Se você definir um modelo no pipeline.ts da extensão que não existe mais, o Proxy detectará o erro 404 e tentará o próximo modelo válido do pool.

1. **Tratamento de Carga:** O Proxy ajuda a absorver falhas de rede, permitindo que a extensão faça múltiplas tentativas (retries) com pausas estratégicas controladas pelo Pipeline.

1. **Deploy:** Para uso profissional, recomenda-se o deploy na Vercel (configuração já inclusa no vercel.json). Após o deploy, lembre-se de atualizar a URL no openrouter-client.ts da extensão.

---

## 🛑 Quando Intervir?

- Erro 404 Constante: Significa que o ID do modelo no OpenRouter mudou. Atualize o ID em ambos os projetos.

- Erro 429 Frequente: Os modelos gratuitos estão congestionados. Aumente o wait() no pipeline.ts da extensão ou adicione mais modelos ao FREE_MODELS_POOL no Proxy.

---

### 💡 Como eles trabalham juntos (Resumo Técnico):

1. **Você** dá um comando no VS Code.

1. A **Extensão** analisa seu código (AST/RAG).

1. A **Extensão** pede um plano ao **Proxy** (usando Llama 3.3).

1. O **Proxy** tenta o Llama. Se der erro (429), ele tenta o Gemini e entrega a resposta para a extensão.

1. A **Extensão** recebe a resposta, espera 2 segundos (cooldown) e pede o próximo passo.

Essa sinergia garante que, mesmo usando apenas **recursos gratuitos**, você tenha uma ferramenta de IA de nível profissional!
