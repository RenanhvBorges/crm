# Evolution API para o Oxford CRM

O módulo de WhatsApp do CRM conversa com uma [Evolution API](https://doc.evolution-api.com) v2 hospedada por
nós. Ela abre a sessão do WhatsApp (via QR code, como o WhatsApp Web) e avisa o CRM de cada mensagem por
webhook.

> Não é a API oficial da Meta. Funciona com WhatsApp Business e comum, mas há risco de bloqueio do número
> se ele for usado para disparos em massa para contatos frios.

## 1. Subir o servidor

Precisa de uma máquina sempre ligada (VPS com 1 vCPU / 2 GB de RAM já basta para poucos números).

```bash
cd deploy/evolution
cp evolution.env.example .env   # preencha SERVER_URL, AUTHENTICATION_API_KEY e as senhas
docker compose up -d
```

Coloque um proxy com HTTPS na frente da porta 8080 (Caddy, Nginx, Traefik). Exemplo com Caddy:

```
evolution.seudominio.com.br {
  reverse_proxy localhost:8080
}
```

Teste: `curl https://evolution.seudominio.com.br` deve responder com a versão da Evolution.

O `docker-compose.yml` usa a tag `latest`. Depois de validar a integração, fixe a versão testada (uma v2.x):
o CRM foi escrito contra a API v2 e uma versão nova pode mudar o formato dos webhooks.

## 2. Configurar o CRM

Variáveis de ambiente do CRM (Vercel → Settings → Environment Variables):

| Variável | Valor |
| --- | --- |
| `EVOLUTION_API_URL` | URL pública da Evolution, ex. `https://evolution.seudominio.com.br` |
| `EVOLUTION_API_KEY` | O mesmo valor de `AUTHENTICATION_API_KEY` |
| `APP_BASE_URL` | URL pública do CRM (já existe; é usada para montar o webhook) |

A Evolution precisa alcançar `APP_BASE_URL` pela internet para entregar o webhook
(`/api/whatsapp/webhook/<token>`).

## 3. Conectar um número

No CRM: **WhatsApp → Conexões → Conectar número**, e leia o QR code em
WhatsApp → Dispositivos conectados → Conectar dispositivo.
