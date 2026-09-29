# Nexo

Não mostre apenas quem você é. Mostre o que você está se tornando.

Repositório: [https://github.com/ramara-1/nexo](https://github.com/ramara-1/nexo)

## Publicar (Vercel)

1. Abra [vercel.com/new](https://vercel.com/new) e entre com a **mesma conta do GitHub**.
2. Importe o projeto **ramara-1/nexo**.
3. Em Storage, crie um banco **Postgres** (Neon) e ligue ao projeto — isso preenche `DATABASE_URL`.
4. Em Environment Variables, crie também:
   - `AUTH_SECRET` = uma frase longa qualquer (exemplo: `nexo-segredo-mude-isto-123`)
   - `RESEND_API_KEY` = chave de API do Resend, para envio dos e-mails de recuperação
   - `EMAIL_FROM` = remetente verificado no Resend (exemplo: `Nexo <contato@seudominio.com>`)
   - `NEXT_PUBLIC_APP_URL` = endereço público do app (exemplo: `https://nexo.social`)
5. Clique em **Deploy**.

Depois, crie sua conta no site publicado. As contas de demo só existem se você rodar o seed no banco da nuvem.

## Como rodar no computador

Precisa de Postgres (`DATABASE_URL`) e:

```bash
copy .env.example .env
npm install
npx prisma db push
npx prisma db seed
npm run dev
```

O site na internet usa o banco da Vercel. Neste computador, o `npm run dev` também precisa de um `DATABASE_URL` de Postgres (pode copiar o da Vercel depois do primeiro deploy).

O fluxo de recuperação de senha usa o Resend. Configure `RESEND_API_KEY`, `EMAIL_FROM` e `NEXT_PUBLIC_APP_URL` no ambiente antes de solicitar uma redefinição.

## Upload direto de fotos e vídeos com Cloudflare R2

As mídias de publicações usam upload direto do navegador para o R2: a aplicação cria uma URL PUT pré-assinada de curta duração; o arquivo não passa pelo servidor Next.js. O banco guarda metadados e a URL pública, não os bytes. Neste fluxo o limite é `40 MB` por arquivo. O bucket/domínio público entrega os objetos via CDN; URLs públicas não devem ser usadas para mídia que precise permanecer privada.

### Variáveis de ambiente

Crie um bucket no Cloudflare R2, gere um token de API com permissão **Object Read & Write** limitado ao bucket e configure no `.env` local e nas variáveis do ambiente de deploy:

- `R2_ACCOUNT_ID`: Cloudflare Account ID.
- `R2_BUCKET`: nome exato do bucket.
- `R2_ACCESS_KEY_ID` e `R2_SECRET_ACCESS_KEY`: credenciais S3 do token R2 (não use a API token global da conta).
- `R2_PUBLIC_URL`: URL base HTTPS pública do bucket, preferencialmente um domínio próprio conectado ao R2, sem `/` no final.

Exemplo de formato (substitua pelos valores reais, não commite secrets):

```dotenv
R2_ACCOUNT_ID="seu-account-id"
R2_BUCKET="nexo-media"
R2_ACCESS_KEY_ID="sua-access-key-id"
R2_SECRET_ACCESS_KEY="sua-secret-access-key"
R2_PUBLIC_URL="https://media.seudominio.com"
```

No Cloudflare R2, associe um domínio público ao bucket para leitura de mídia. Em **Settings → CORS Policy**, permita apenas os domínios reais do Nexo (incluindo localhost no desenvolvimento), método `PUT` e header `Content-Type`; não use `*` em produção. Exemplo a adaptar ao domínio:

```json
[
   {
      "AllowedOrigins": ["http://localhost:3000", "https://nexo.seudominio.com"],
      "AllowedMethods": ["PUT"],
      "AllowedHeaders": ["Content-Type"],
      "ExposeHeaders": ["ETag"],
      "MaxAgeSeconds": 3600
   }
]
```

Após configurar as variáveis, reinicie o app e aplique o model `Media` ao banco com `npx prisma db push`. A API autenticada `POST /api/media/presign` valida MIME/tamanho, gera uma chave aleatória por usuário e devolve uma URL PUT válida por 5 minutos. O cliente envia o arquivo diretamente ao R2. Ao publicar, o backend confere no R2 tamanho e MIME, confirma que o upload pertence ao usuário e associa o registro pendente à publicação. Remova arquivos `PENDING` antigos com uma rotina agendada para limpar tentativas abandonadas.
