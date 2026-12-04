# giralivro-mvp
MVP do GiraLivro: Plataforma de economia circular e troca de livros. Desenvolvido com React Native, FastAPI e Supabase.

## 🧭 Arquitetura

| Parte | Pasta | Papel |
| --- | --- | --- |
| App (React Native + Expo) | `frontend/` | Interface. Fala **direto com o Supabase** (login, cadastro, anúncios, wishlist, chat em tempo real, fotos) e com a API de visão na Vercel |
| Supabase | `backend/sql/` | Banco Postgres, autenticação, storage e realtime. A segurança fica nas políticas de RLS (`schema.sql`) |
| API de visão (Vercel + Gemini) | `vision-api-vercel/` | Avalia a condição do livro pelas fotos e consulta preço de referência |
| API FastAPI | `backend/app/` | API REST com testes automatizados. **Hoje o app não chama esta API**: ela não é necessária para usar o app, e algumas rotas ainda seguem um modelo de dados antigo |

## 📱 Como rodar o GiraLivro no seu celular

Para usar o app basta rodar o **frontend** (passos 2 e 4) com o celular na **mesma rede Wi-Fi** do computador. O backend FastAPI (passo 3) é opcional: rode-o para ver a documentação da API em `/docs` ou executar os testes.

### 1. Pré-requisitos
* **Git**
* **Node.js 22 LTS (22.13 ou mais novo) ou 24 LTS**
* **Python 3.12 ou 3.13**
* Aplicativo **Expo Go** compatível com o **Expo SDK 58** no celular (Play Store / App Store). Se o Expo Go do seu celular não suportar o SDK 58, use o modo web (`w` no terminal do Expo) ou um Android.
* Repositório clonado na branch `Mdev`: `git clone -b Mdev https://github.com/JPlimajots/giralivro-mvp.git`

### 2. Configurando as Variáveis de Ambiente (.env)
Os dois lados têm um modelo comentado. Copie e preencha com as chaves da equipe (*peça no grupo caso não tenha*):

```bash
cp backend/.env.example backend/.env      # Windows (PowerShell): Copy-Item backend\.env.example backend\.env
cp frontend/.env.example frontend/.env    # Windows (PowerShell): Copy-Item frontend\.env.example frontend\.env
```

| Variável | Onde | Para quê |
| --- | --- | --- |
| `SUPABASE_URL`, `SUPABASE_KEY` | backend | Banco e autenticação (obrigatórias) |
| `GEMINI_API_KEY` | backend | Avaliação de condição por foto e recomendações |
| `API_KEY_SECRET` | backend | Chave compartilhada; **igual** a `EXPO_PUBLIC_API_KEY` e ao `API_KEY_SECRET` da Vercel |
| `VISION_API_URL` | backend | URL **base** da API de visão na Vercel (opcional) |
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_KEY` | frontend | Supabase no app (obrigatórias) |
| `EXPO_PUBLIC_API_URL` | frontend | `http://SEU_IP:8000` (IP do computador na rede Wi-Fi) |
| `EXPO_PUBLIC_API_KEY` | frontend | Mesma chave de `API_KEY_SECRET` |
| `EXPO_PUBLIC_VISION_API_URL` | frontend | URL **completa** da API de visão, terminando em `/api/avaliar-condicao` |

Para descobrir o IP: `ipconfig` (Windows, "Endereço IPv4"), `ipconfig getifaddr en0` (macOS) ou `hostname -I` (Linux).

> **Aviso Importante:** Não use `127.0.0.1` ou `localhost` no `EXPO_PUBLIC_API_URL` quando abrir o app no celular. O celular precisa do IP real da sua máquina (ex: `192.168.1.15`). No modo web, `http://localhost:8000` funciona.

### 3. Rodando o Backend (API)
Abra um terminal, acesse a pasta do backend e inicie o servidor Python liberando o acesso para a rede:

```bash
# 1. Entre na pasta do backend
cd backend

# 2. Crie e ative o ambiente virtual
python -m venv venv
venv\Scripts\activate      # No Windows (PowerShell: .\venv\Scripts\Activate.ps1)
source venv/bin/activate   # No Mac/Linux

# 3. Instale as dependências
pip install -r requirements.txt

# 4. Rode os testes (devem passar todos)
python -m pytest -q

# 5. Inicie o servidor (o 0.0.0.0 permite que o celular acesse a API)
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 4. Rodando o Frontend (App)
Abra um **novo terminal** (mantenha o backend rodando no outro), acesse a pasta do frontend e inicie o Expo:

```bash
# 1. Entre na pasta do frontend
cd frontend

# 2. Instale os pacotes do aplicativo (versões exatas do package-lock.json)
npm ci

# 3. Inicie o servidor do Expo limpando o cache (para garantir a leitura do .env)
npx expo start -c
```

### 5. Visualizando no Celular
1. Um **QR Code** gigante aparecerá no terminal do frontend.
2. Abra o aplicativo **Expo Go** no seu celular.
3. No Android, toque em "Scan QR Code". No iOS, abra o app de Câmera do iPhone e escaneie o código.
4. Aguarde o carregamento (o primeiro build pode levar alguns segundos).
