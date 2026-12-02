# RodoERP — gestão de borracharia

Aplicação web para gestão de borracharia com estrutura multifilial e execução em rede local. Esta entrega é uma primeira versão operacional: inclui a fundação de acesso e unidades, cadastros centrais, além de vendas básicas com caixa e baixa de estoque. Ela ainda não cobre todo o ERP descrito na especificação.

## O que está pronto nesta entrega

- Cadastro da empresa e das filiais, com ativação e preservação do histórico.
- Login local, senha armazenada com hash e troca obrigatória da senha inicial.
- Perfis iniciais e vínculos de usuário com uma ou mais unidades.
- Escopo de filial conferido no servidor para as operações existentes.
- Cadastro e consulta de clientes, produtos e serviços.
- Estoque por unidade, com entradas, saídas, contagem/ajuste, custo médio, alerta de mínimo e histórico auditável.
- Transferência de produtos entre unidades, com envio transacional, recebimento parcial e bloqueio de recebimento duplicado.
- Ordens de serviço por filial, com cliente identificado, veículo, produtos e serviços, conclusão transacional com baixa de estoque e conta a receber, e documento A4 para impressão.
- Vendas no balcão com divisão de pagamento, desconto autorizado e confirmação de preço e saldo no servidor.
- Abertura e fechamento de caixa por unidade. Vendas registram pagamentos, baixa de estoque, auditoria e contas a receber para vendas fiadas.
- Contas a pagar, recebimento de contas e despesas lançadas no caixa, com confirmação de unidade, permissão e caixa aberto.
- Relatório operacional por período e unidade, com faturamento, ordens concluídas, despesas, impressão do resumo e exportação CSV para abrir em planilhas.
- Painel inicial com indicadores das informações já registradas.
- PostgreSQL, Prisma Migrate, Docker Compose e rotina diária de backup.
- Interface responsiva em português, sem fontes ou serviços externos durante o uso.

Ainda faltam pagamentos parciais, sangria e suprimento de caixa, estornos de venda e OS, relatórios de estoque, inadimplência, margens e comparativos completos, arquivos PDF/XLSX e documentos A4 para venda, recibo e demonstrativo financeiro. O caixa registra abertura, fechamento, vendas, pagamentos, recebimentos e despesas. Vendas fiadas e ordens concluídas geram contas a receber. Esta entrega não substitui o ERP completo descrito na especificação.

## Início rápido no servidor

1. Instale Docker Desktop com suporte a Docker Compose e reserve um IP fixo para o computador servidor na rede local.
2. Copie `.env.example` para `.env` (`Copy-Item .env.example .env` no PowerShell).
3. Preencha `POSTGRES_PASSWORD` com uma senha alfanumérica longa, `SESSION_SECRET` com uma chave aleatória de pelo menos 32 caracteres e `INITIAL_ADMIN_PASSWORD` com uma senha inicial que tenha ao menos 8 caracteres, uma letra e nenhum número em sequência (como `123` ou `321`). Mantenha a senha do PostgreSQL sem `@`, `:`, `/` ou `?`, pois ela compõe a URL interna do banco.
4. Configure `BACKUP_DIR` para uma pasta em outro disco ou dispositivo de armazenamento. Por exemplo, no Windows: `BACKUP_DIR=D:/Borracharia/Backups`. Permita esse caminho nas configurações do Docker Desktop.
5. Abra um terminal nesta pasta e execute:

   ```powershell
   docker compose up -d --build
   ```

   Na primeira inicialização, o contêiner cria as tabelas, registra a empresa e a matriz iniciais e inicia o painel. A primeira cópia de segurança também é criada quando o banco fica disponível.

6. No computador servidor, consulte o endereço IPv4 com `ipconfig`. Em outro aparelho da mesma rede, abra `http://IP-DO-SERVIDOR:3000` (ou a porta definida em `APP_PORT`). Libere essa porta na rede local do Windows, sem encaminhá-la para a internet.

O acesso inicial usa o e-mail `admin@borracharia.local` e o valor definido em `INITIAL_ADMIN_PASSWORD`. Na primeira entrada, o sistema exige que você defina uma senha pessoal com ao menos 8 caracteres, uma letra e nenhum número em sequência (como `123` ou `321`).

## Instalação neste computador sem Docker

Este modo usa uma instalação local do Node.js e do PostgreSQL no Windows. Ele não configura o serviço automático de cópias de segurança que acompanha o Docker Compose.

1. Instale e inicie o PostgreSQL 16, 17 ou 18 e o Node.js 24.11 ou superior.
2. Abra a pasta do sistema e execute `instalar-local.cmd`.
3. Digite a senha do usuário `postgres` do PostgreSQL quando solicitado. A senha é usada somente nessa execução e não é salva pelo instalador.
4. Quando aparecer a mensagem de instalação concluída, abra `http://localhost:3000`. Mantenha a janela do instalador aberta enquanto usar o sistema; pressione `Ctrl+C` nessa janela para pará-lo.

O instalador cria o usuário e o banco `borracharia`, preserva um banco com esse nome caso já exista, aplica as migrações e registra os dados iniciais. Se você não souber a senha local do usuário `postgres`, será necessário redefini-la no PostgreSQL ou instalar o Docker Desktop antes de continuar.

## Acesso externo com Cloudflare Tunnel

O Tunnel publica o servidor deste computador; ele não envia a aplicação nem o PostgreSQL para a nuvem. Para manter o sistema acessível, deixe este computador ligado, com o PostgreSQL ativo e a aplicação em execução. O banco continua local.

O executável `cloudflared` fica em `.local-data/cloudflared`, pasta ignorada pelo Git. Para preparar ou atualizar o executável oficial:

```powershell
.\preparar-cloudflared.cmd
# Para buscar uma versão mais recente:
.\preparar-cloudflared.cmd --atualizar
```

### Testar com um endereço temporário

1. Faça a instalação local descrita acima e deixe o PostgreSQL ativo.
2. Execute `iniciar-erp-producao.cmd` e aguarde a atualização das migrações e a compilação. Essa versão roda em `http://localhost:3001`, separada do servidor de desenvolvimento na porta 3000, e usa cookies seguros para acesso HTTPS.
3. Em outra janela, execute `iniciar-tunel-teste.cmd`. O Cloudflare mostrará um endereço temporário `trycloudflare.com`; ele muda quando o túnel é encerrado. Mantenha abertas as janelas do ERP e do túnel.

### Configurar um endereço permanente

É necessário ter um domínio adicionado à conta Cloudflare. No painel, crie um túnel em **Networking > Tunnels**, adicione uma rota de aplicação publicada (por exemplo `erp.seudominio.com`) e configure o serviço local como `http://localhost:3001`. O endereço `pages.dev` do Pages não substitui um domínio próprio para essa rota.

Depois, no computador servidor, abra o PowerShell como administrador na pasta do projeto e execute:

```powershell
.\scripts\instalar-cloudflared-servico.ps1
```

Cole o token do túnel no prompt oculto. **Não coloque o token em arquivos do projeto, no Git ou em mensagens.** O script copia o executável verificado para `Program Files` e instala o conector como serviço do Windows. O serviço mantém o túnel conectado; a aplicação e o PostgreSQL também precisam estar ativos. Para uso contínuo depois de reiniciar o computador, configure o Windows para iniciar a aplicação de produção junto com o servidor.

O acesso externo usa a autenticação normal do ERP. Troque a senha inicial por uma senha forte antes de compartilhar o endereço.

## Preparar para Vercel

O projeto usa PostgreSQL e pode ser publicado como aplicação Next.js na Vercel. O banco local não fica acessível pela Vercel: crie um PostgreSQL gerenciado (por exemplo, Neon pelo Marketplace da Vercel) e configure as variáveis do projeto antes do primeiro deploy.

1. Importe o repositório `wabney55/borracharia-erp` na Vercel e mantenha o framework Next.js e a pasta raiz do projeto.
2. Crie ou conecte um banco PostgreSQL gerenciado. O Prisma CLI usa `DATABASE_URL` como conexão direta para migrações; se o provedor separar URLs, coloque a direta em `DIRECT_URL`. Para o app, configure a URL agrupada do provedor em `DATABASE_URL_POOLED`; o projeto a prioriza em produção e usa `DATABASE_URL` como alternativa. No Prisma Postgres da Vercel, a integração fornece `DATABASE_URL` direta e `DATABASE_URL_POOLED` agrupada. Cadastre as variáveis em **Production**, **Preview** e **Development** conforme cada ambiente.
3. Configure também `SESSION_SECRET` (chave aleatória com pelo menos 32 caracteres), `INITIAL_ADMIN_PASSWORD` (senha inicial com ao menos 8 caracteres, uma letra e sem números em sequência como `123` ou `321`), `COOKIE_SECURE=true` e `FISCAL_CERTIFICATE_ENCRYPTION_KEY` (chave aleatória de 32 bytes em Base64). Para gerar cada chave separadamente no PowerShell, use `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`. Guarde os segredos no painel da Vercel, nunca no GitHub.
4. Após configurar o banco, aplique as migrações com `npm run db:deploy` apontando `DIRECT_URL` para o banco remoto. Não use `db:migrate` no banco de produção. Em um banco novo e vazio, execute `npm run db:seed` uma única vez para criar a empresa, a matriz e o administrador inicial. O seed usa `INITIAL_ADMIN_PASSWORD` e não redefine a senha de um administrador que já exista.
5. Faça o deploy e confira os registros de build e de execução no painel da Vercel.

O comando de build preserva a saída `standalone` usada pelo Docker local e a desativa automaticamente na Vercel. A rotina local de backup em Docker não é executada na Vercel; configure backups e retenção no provedor do PostgreSQL. A chave `FISCAL_CERTIFICATE_ENCRYPTION_KEY` é necessária para guardar o certificado fiscal. Se ela for perdida, o arquivo criptografado existente não poderá ser recuperado; mantenha uma cópia segura fora do repositório.

### Certificado para NFS-e do MEI

Na aplicação, acesse **Empresa → NFS-e Nacional para MEI** e envie o certificado e-CNPJ A1 (`.pfx` ou `.p12`) com a senha. O ERP valida o arquivo no servidor e grava somente o conteúdo criptografado; a senha informada é descartada. Na Vercel, configure a chave de criptografia como variável de ambiente antes do envio do certificado. Nunca coloque o certificado, a senha dele ou essa chave em arquivos versionados.

Essa tela prepara o certificado, mas não emite NFS-e ainda. A emissão automática depende do credenciamento prévio no Painel do Contribuinte, do certificado válido e dos códigos/parametrizações de serviço aplicáveis ao CNPJ e ao município. O ambiente oficial de Produção Restrita deve ser usado para validar a integração antes de qualquer emissão real. A NFS-e cobre prestação de serviços; venda de mercadorias pode exigir um fluxo fiscal separado de NF-e/NFC-e.

## Operação e manutenção

```powershell
docker compose logs -f app       # acompanhar a aplicação
docker compose logs -f db        # acompanhar o PostgreSQL
docker compose ps                # estado dos serviços
docker compose restart app       # reiniciar a aplicação
docker compose down              # parar os serviços; mantém o volume do banco
```

Backup manual:

```powershell
docker compose exec backup sh /usr/local/bin/backup.sh now
```

Os arquivos `.dump` ficam na pasta apontada por `BACKUP_DIR`. Uma restauração precisa ser feita pelo responsável técnico com `pg_restore` em uma base vazia; pare a aplicação e confirme o arquivo e o destino antes de substituir dados. A rotina de restauração não foi exercitada nesta entrega.

Não remova o volume `postgres_data` ao parar o sistema. Ele guarda os dados principais. Mantenha cópias em outro dispositivo e teste a restauração periodicamente.

## Desenvolvimento

Requer Node.js 24.11 ou superior na linha 24, npm e PostgreSQL. Para gerar o Prisma Client e iniciar a interface:

```powershell
npm install
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

Antes, copie `.env.example` para `.env` e preencha `DATABASE_URL`, `SESSION_SECRET` e `INITIAL_ADMIN_PASSWORD`. Para mudanças de banco, crie uma migração versionada com `npm run db:migrate -- --name descricao-da-alteracao`; em produção, `docker compose up` aplica as migrações pendentes.

## Tecnologias

- Next.js 16.2 e React 19.2.
- Prisma ORM 7.10 com adaptador oficial para PostgreSQL.
- PostgreSQL 17.
- Docker Compose para aplicação, banco e backup.

O projeto segue a geração de cliente e o uso de adaptador exigidos pelo Prisma ORM 7. Consulte a [documentação do Prisma ORM 7](https://www.prisma.io/docs/orm/v7) e a [política de suporte do Next.js](https://nextjs.org/support-policy) para o estado de suporte das versões.
