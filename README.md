# **Aerocode - AV3**

Avaliação AV3 - Professor Eng. Dr. Gerson Penha

Material: Técnicas de Programação I

Nome: Vinícius Silva Lopes

---

## **Sobre o projeto**

Este é o sistema da **Aerocode**, um sistema de **gestão da produção de aeronaves**, agora na sua terceira e última avaliação. Desta vez ele virou uma **aplicação web completa (full-stack)**.

O projeto foi crescendo ao longo das três avaliações:

| Avaliação | O que era | Tecnologia |
|-----------|-----------|------------|
| **AV1** | Sistema via linha de comando (CLI), com os dados salvos em arquivos de texto pelo módulo `fs` | TypeScript + Node.js |
| **AV2** | Protótipo navegável (mockup) no navegador, sem backend e com dados simulados | React + Vite + TypeScript |
| **AV3** | Aplicação web de verdade: o frontend em React conversa com um backend em Express e um banco de dados MySQL através do Prisma ORM | React + Express + Prisma + MySQL + TypeScript |

Nesta versão, tudo que já existia na CLI da AV1 (aeronaves, peças, etapas, funcionários, testes, relatórios, login e níveis de permissão) foi reescrito como uma API REST com persistência real em banco de dados, mantendo a interface gráfica que foi desenhada na AV2.

### Stack tecnológica

- **Frontend:** React 19 + Vite 4 + CSS Modules
- **Backend:** Node.js + Express 4 (API REST)
- **Banco de dados:** MySQL 8 (relacional)
- **ORM:** Prisma 5 (mapeamento objeto-relacional e migrations)
- **Autenticação:** JWT (tokens) e bcrypt (hash de senhas)
- **Linguagem:** TypeScript no projeto inteiro
- **Execução em desenvolvimento:** nodemon (backend) e Vite (frontend), rodando juntos pelo concurrently

---

## **Árvore do projeto**

Antes de seguir os passos, confira se a estrutura está assim na sua máquina. Diferente das versões anteriores, aqui o frontend e o backend convivem na mesma pasta `src/`.

```
aerocodeAV3/
├── prisma/                       # tudo do banco de dados
│   ├── migrations/               # histórico de alterações do schema (versionamento)
│   ├── schema.prisma             # modelo de dados (tabelas, enums, relações)
│   └── seed.ts                   # cria o usuário admin inicial
├── src/                          # código-fonte (frontend e backend juntos)
│   ├── assets/                   # imagens (logo, fundo)
│   ├── components/               # componentes React reutilizáveis (sidebar, modais)
│   ├── pages/                    # uma tela por arquivo (login, dashboard, frota, etc.)
│   ├── api.ts                    # cliente HTTP do frontend (chama a API)
│   ├── App.tsx                   # componente raiz e troca de telas
│   ├── labels.ts                 # tradução dos enums para PT-BR na tela
│   ├── main.jsx                  # ponto de entrada do React
│   ├── types.ts                  # tipos TypeScript compartilhados
│   ├── routes.ts                 # BACKEND: todas as rotas da API e a autenticação
│   └── server.ts                 # BACKEND: inicialização do servidor Express
├── .env                          # suas variáveis (VOCÊ CRIA, veja o Passo 3)
├── .gitignore                    # ignora node_modules, dist e .env
├── exemplo-env.txt               # modelo para criar o seu .env
├── index.html                    # ponto de entrada do Vite (frontend)
├── nodemon.json                  # configuração do recarregamento automático do backend
├── package.json                  # dependências e scripts (npm run dev, setup, etc.)
├── setup.sql                     # cria o banco "aerocode" manualmente (plano B)
├── tsconfig.json                 # regras do TypeScript
├── vite.config.js                # configuração do frontend e proxy de /api para o backend
└── README.md                     # este arquivo
```

---

## **Pré-requisitos**

Para o sistema rodar sem falhas, você precisa de duas coisas instaladas na máquina:

### 1. Node.js (versão 18 ou superior)

- Baixe a versão **LTS** em [nodejs.org](https://nodejs.org/).
- No Windows, marque a opção **"Add to PATH"** durante a instalação.
- Para conferir, abra o terminal e rode:
  ```bash
  node -v
  npm -v
  ```
  Os dois comandos devem devolver um número de versão.

### 2. MySQL (versão 8 ou superior)

Essa é a novidade da AV3. As versões anteriores não usavam banco de dados, mas agora é obrigatório ter um servidor MySQL rodando na máquina. Não se preocupe se você não tem nenhum banco pronto, porque a seção de configuração do banco mais abaixo cria tudo do zero automaticamente.

- **Windows:** baixe o **MySQL Installer** em [dev.mysql.com/downloads/installer](https://dev.mysql.com/downloads/installer/). Durante a instalação, escolha o tipo "Server only" ou "Developer Default" e anote a senha do usuário `root` que você definir, porque você vai precisar dela depois.
- **Linux (Ubuntu 24.04 ou derivados):**
  ```bash
  sudo apt update
  sudo apt install mysql-server
  sudo systemctl enable --now mysql
  ```

Sistemas operacionais suportados: Windows 10/11, Ubuntu 24.04 ou superior e distribuições derivadas do Ubuntu.

---

## **Instalação e execução**

Siga os passos exatamente nesta ordem.

### Passo 1: Obtenha o projeto

Descompacte o arquivo `.zip` em qualquer pasta, ou clone o repositório:

```bash
git clone <link-do-projeto>
```

### Passo 2: Instale as dependências

Abra o terminal dentro da pasta do projeto e rode:

```bash
npm install
```

Isso cria a pasta `node_modules/` e baixa tudo (React, Express, Prisma, etc.). Na primeira vez pode levar alguns minutos.

### Passo 3: Crie o arquivo `.env`

O projeto precisa de um arquivo chamado `.env` na raiz, com as variáveis de conexão. Use o arquivo `exemplo-env.txt` como modelo.

- **Windows (PowerShell):**
  ```powershell
  Copy-Item exemplo-env.txt .env
  ```
- **Linux ou macOS:**
  ```bash
  cp exemplo-env.txt .env
  ```

Depois, abra o `.env` e ajuste os valores. O conteúdo é este:

```env
DATABASE_URL="mysql://root:SUA_SENHA_AQUI@localhost:3306/aerocode"
JWT_SECRET="aerocode_secret_key_mude_em_producao"
PORT=3333
```

O que editar em cada variável:

| Variável | O que é | O que fazer |
|----------|---------|-------------|
| `DATABASE_URL` | Endereço de conexão com o MySQL | Troque o `SUA_SENHA_AQUI` pela senha do `root` que você definiu ao instalar o MySQL. Se o seu usuário ou a porta forem diferentes, ajuste também (veja o formato abaixo). |
| `JWT_SECRET` | Chave secreta dos tokens de login | Pode deixar como está só para testar. |
| `PORT` | Porta do backend | Deixe `3333`, que é a porta que o frontend já espera. |

O `DATABASE_URL` segue este formato:

```
mysql://USUARIO:SENHA@HOST:PORTA/NOME_DO_BANCO
```

Ou seja, no exemplo o usuário é `root`, a senha é a sua, o host é `localhost`, a porta é `3306` e o banco se chama `aerocode`. Se a sua senha tiver caracteres especiais como `@`, `#`, `:` ou `/`, eles precisam ser convertidos para o formato de URL. Por exemplo, a senha `p@ss:1` fica `p%40ss%3A1`.

### Passo 4: Configuração do banco de dados

Este é o passo mais importante da AV3, mas é tranquilo. Você não precisa criar o banco nem as tabelas na mão, porque o Prisma faz isso por você. Basta rodar:

```bash
npm run setup
```

Esse único comando faz tudo automaticamente:

1. Cria o banco de dados `aerocode`, caso ele ainda não exista;
2. Cria todas as tabelas (funcionários, aeronaves, peças, etapas, testes e relatórios) a partir das migrations;
3. Cria o usuário administrador padrão, com login `admin` e senha `admin123`.

No final, você vai ver no terminal a mensagem `Usuário admin criado - login: admin / senha: admin123`.

Se o `npm run setup` falhar na hora de criar o banco (por exemplo, quando o seu usuário do MySQL não tem permissão para criar bancos), crie o banco manualmente uma única vez e rode o setup de novo. Você pode fazer isso de duas formas:

- Pelo terminal, no Windows ou no Linux:
  ```bash
  mysql -u root -p < setup.sql
  ```
  (digite a senha do root quando ele pedir)
- Ou abrindo o MySQL Workbench (ou o cliente que você preferir) e executando o conteúdo do arquivo `setup.sql`:
  ```sql
  CREATE DATABASE IF NOT EXISTS aerocode
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
  ```

Depois de criar o banco, rode `npm run setup` novamente.

### Passo 5: Inicie a aplicação

```bash
npm run dev
```

Esse comando sobe o backend e o frontend ao mesmo tempo:

- Backend (API): `http://localhost:3333`
- Frontend (site): `http://localhost:5173`

No terminal vai aparecer algo parecido com isto:

```
[nodemon] starting `node -r ts-node/register src/server.ts`
Servidor rodando na porta 3333
VITE v4.5.5  ready
Local:   http://localhost:5173/
```

### Passo 6: Acesse no navegador

Abra `http://localhost:5173` e entre com o usuário administrador:

```
Usuário: admin
Senha:   admin123
```

Pronto. A partir do admin você consegue cadastrar outros funcionários (Engenheiro e Operador) e usar o sistema inteiro.

---

## **Níveis de permissão**

O sistema tem três níveis de acesso, e dessa vez eles são validados de verdade no backend:

| Nível | O que pode fazer |
|-------|------------------|
| **ADMINISTRADOR** | Tudo, inclusive gerenciar funcionários (criar, editar e excluir). |
| **ENGENHEIRO** | Gerenciar aeronaves, peças, etapas, testes e relatórios. Não mexe em funcionários. |
| **OPERADOR** | Apenas visualização. Não cadastra, não edita e não gera relatórios. |

---

## **Comandos disponíveis (scripts)**

| Comando | O que faz |
|---------|-----------|
| `npm run dev` | Sobe o backend e o frontend juntos. É o comando do dia a dia. |
| `npm run setup` | Cria ou atualiza o banco e as tabelas e roda o seed (admin). |
| `npm run dev:server` | Sobe só o backend (porta 3333). |
| `npm run dev:client` | Sobe só o frontend (porta 5173). |
| `npm run prisma:migrate` | Aplica as migrations no banco. |
| `npm run prisma:seed` | Cria o usuário admin, caso ele ainda não exista. |
| `npm run prisma:generate` | Regera o cliente Prisma depois de mudar o schema. |
| `npm run build` | Compila o projeto para produção. |

---

## **Encerrando a aplicação**

Pressione `Ctrl + C` no terminal onde o `npm run dev` está rodando. O servidor encerra de forma limpa e libera a porta 3333 sozinho.

---

## **Possíveis erros e o seu Troubleshooting**

Nesta seção estão os erros mais comuns, tanto no Windows 10/11 quanto no Linux (Ubuntu e derivados). Por favor, siga estritamente a solução de cada um. Deixei tudo separado para facilitar a leitura, porque ninguém é de ferro.

### Banco de dados (MySQL), a parte mais importante da AV3

* **`Can't reach database server at localhost:3306`** (Prisma)
    * O servidor MySQL não está rodando. Para iniciar:
        * **Windows:** abra "Serviços" (`services.msc`), procure por MySQL, clique com o botão direito e escolha "Iniciar". Você também pode iniciar pelo MySQL Workbench.
        * **Linux:** `sudo systemctl start mysql`
    * Confira também se a porta no `.env` (`3306`) é a mesma em que o seu MySQL está escutando.

* **`Access denied for user 'root'@'localhost'`**
    * A senha dentro do `DATABASE_URL` (no `.env`) está errada. Corrija a parte `root:SUA_SENHA_AQUI` com a senha correta do MySQL.
    * Se a senha tiver caracteres especiais, lembre de convertê-los para o formato de URL (veja o Passo 3).

* **`Unknown database 'aerocode'`**
    * O banco não foi criado. Rode `npm run setup`, ou use o plano B (rodar o `setup.sql`) que está descrito no Passo 4.

* **`P1000` ou `P1001` (erros de autenticação ou conexão do Prisma)**
    * São variações dos dois erros acima. Revise usuário, senha, host e porta no `.env`.

* **`Authentication plugin 'caching_sha2_password' cannot be loaded`**
    * O MySQL 8 usa um plugin de senha novo. Se aparecer esse erro, redefina o usuário com o plugin clássico, no cliente do MySQL:
      ```sql
      ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'SUA_SENHA';
      FLUSH PRIVILEGES;
      ```

### Node e npm

* **`Error: listen EADDRINUSE: address already in use :::3333`** (ou `:::5173`)
    * A porta já está ocupada por outra execução. Encerre o processo anterior:
        * **Windows (PowerShell):**
          ```powershell
          Get-NetTCPConnection -LocalPort 3333 | Select-Object OwningProcess
          Stop-Process -Id <PID> -Force
          ```
        * **Linux:**
          ```bash
          lsof -i :3333
          kill -9 <PID>
          ```
    * No caso do backend, você também pode trocar a porta no `.env` (`PORT=3334`).

* **`'node' não é reconhecido...` ou `node: command not found`**
    * O Node.js não está instalado ou não está no PATH. Reinstale a versão LTS em [nodejs.org](https://nodejs.org) (no Windows, marque "Add to PATH"). No Linux, prefira instalar pelo nvm:
      ```bash
      curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
      source ~/.bashrc
      nvm install --lts
      ```

* **`npm : O arquivo não pode ser carregado porque a execução de scripts foi desabilitada`** (PowerShell)
    * A política do PowerShell está bloqueando o npm. Rode o comando abaixo e confirme com `S`:
      ```powershell
      Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
      ```

* **`Cannot find module '@prisma/client'` ou erros de tipo do Prisma**
    * O cliente Prisma não foi gerado. Rode:
      ```bash
      npm run prisma:generate
      ```

* **A tela abre, mas aparece "Não foi possível conectar ao servidor"**
    * O frontend subiu, mas o backend não. Olhe a outra saída do terminal, porque normalmente é um erro de conexão com o banco (veja a seção do MySQL acima). O frontend (5173) depende do backend (3333) estar de pé.

* **`node_modules` não encontrado depois de extrair o zip**
    * Isso é normal, porque o `node_modules` não vai dentro do zip. Rode `npm install` antes de qualquer outra coisa.

### Linux, permissões

* **`EACCES: permission denied` ao rodar `npm install`**
    * Nunca use `sudo npm install`. Em vez disso, corrija as permissões da pasta:
      ```bash
      sudo chown -R $USER:$USER .
      npm install
      ```

---

## **Resumo rápido**

Para quem já tem o Node e o MySQL instalados e rodando:

```bash
npm install
cp exemplo-env.txt .env      # no Windows: Copy-Item exemplo-env.txt .env
# edite o .env e coloque a senha do seu MySQL no DATABASE_URL
npm run setup                # cria o banco, as tabelas e o usuário admin
npm run dev                  # sobe tudo
```

Depois acesse `http://localhost:5173` e entre com `admin` e `admin123`.
