# IN Soluções Digitais · revisão 10

## Teste local

Extraia o arquivo inteiro. Na pasta do projeto, execute `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist` ou, no Windows com Python, use `py -m http.server 8080 --bind 127.0.0.1 --directory dist`. Acesse http://127.0.0.1:8080/ no computador. A demo usa módulos JavaScript e precisa de um servidor HTTP local ou HTTPS. Abrir os arquivos diretamente pelo Explorador pode bloquear os módulos. A prévia hospedada dispensa instalação.

## Demo

Acesse Produtos → InControl → Testar a demo. A interface e a lógica vieram do cliente de homologação 2.0. Os dados são fictícios e ficam em memória. Em Vendas, confirme a venda pendente de seis peças. O saldo em reais passa de 13.250 para 13.730 e a quantidade de peças cai de 45 para 39. Confira os três registros pelo botão Discord. Reiniciar descarta as alterações. Explore a fabricação, os baús, o saldo e a equipe. As receitas e permissões seguem a base de homologação disponível. A demo não reproduz todas as mudanças posteriores do servidor. Não forneça dados pessoais, senhas ou URLs de webhooks.

## Publicação na Vercel

Use uma branch de prévia do site institucional. Na raiz, mantenha dist, api, lib, package.json, package-lock.json e vercel.json. Use o preset Other, sem build, com saída dist. Use Node 24 e a instalação padrão de dependências. A pasta api contém a medição e a configuração do login Google. Não substitua o servidor, a API operacional ou o banco do InControl. Os links canônicos, o mapa e as imagens sociais apontam para https://www.insolucoesdigitais.com.br. Confira o domínio e os caminhos antes de promover a versão. Publique também dist/social. A prévia privada não valida como Google e WhatsApp exibirão as páginas públicas.

## Relatório de acessos

1. O projeto in-solucoes-site já tem o Redis in-solucoes-visitas conectado em Production. A integração fornece KV_REST_API_URL e KV_REST_API_TOKEN como variáveis sensíveis. Não as copie para o Git. Para instalações manuais sem essas variáveis, o par alternativo é UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN. A função usa o endereço HTTPS do banco com o sufixo upstash.io.
2. Em https://console.cloud.google.com/auth/clients selecione um projeto da IN. Configure a marca, o suporte, o contato e o público externo em teste com as duas contas Gmail como usuários de teste. Crie um cliente do tipo Aplicativo da Web. Origens JavaScript autorizadas em linhas separadas, sem caminho ou barra final, https://www.insolucoesdigitais.com.br e https://insolucoesdigitais.com.br. Use o botão Google em popup, sem URI de redirecionamento e sem segredo do cliente.
3. Cadastre GOOGLE_CLIENT_ID em Production com o ID público terminado em .apps.googleusercontent.com. IN_GOOGLE_EMAILS contém exatamente dois endereços Gmail distintos separados por vírgula e fica só no servidor. A chave antiga IN_REPORT_KEY é ignorada. Remova-a quando a migração estiver confirmada. As alterações de variáveis da Vercel exigem nova implantação. Configure limites de requisições no firewall para /api/visitas e /api/google.
4. Após a implantação abra /?utm_source=instagram, aceite a medição e consulte /painel/ com cada conta autorizada. O relatório usa o botão oficial do Google e verifica assinatura, emissor, audiência, validade, nonce e e-mail verificado no servidor. Não há sessão persistente. Fechar ou recarregar exige novo login. A leitura fica bloqueada sem configuração. A contagem só depende do Redis e do consentimento.
5. São contadas visualizações autorizadas por dia UTC, página, canal e país ou UF brasileira aproximada, por até 30 dias. A localização depende dos cabeçalhos da hospedagem. Visitas sem referência chegam como direto. Links de campanha aceitam utm_source igual a instagram, google, facebook, whatsapp, discord, bing, youtube ou tiktok. O relatório não identifica uma pessoa nem distingue acessos únicos. Preferências restritivas do navegador podem impedir a medição. Os totais podem incluir recargas e tráfego automatizado.

## Verificação defensiva

Execute `npm ci` e `npm test` com Node 24. O teste usa Redis simulado e dados em memória. A política em vercel.json restringe scripts, recursos, conexões, frames, formulários e permissões. Confira os cabeçalhos na implantação real, o limite de requisições, a recusa de acesso sem autenticação e a indisponibilidade da API sem configuração. A prévia estática não executa a função Vercel. Revise o aviso de privacidade com os fornecedores efetivamente contratados antes da publicação.

A revisão cobre o código do site e a demo disponível. Não houve teste ofensivo contra produção, auditoria independente ou validação jurídica. O arquivo llms.txt resume as páginas para ferramentas que o consultam. Não garante indexação. A demo e o painel têm noindex.

## Rolagem da versão 8

A capa percorre IN Soluções, InControl e Remote Order. Na página do InControl, a venda ilustrativa tem quatro etapas. Os controles manuais continuam disponíveis quando a tela é baixa ou o usuário reduz o movimento.

## Revisão 10

O retrato permanece igual ao da revisão 8. Os termos e a política cobrem o site institucional e as demonstrações. Confirme a identificação do controlador, o canal de atendimento, a retenção real de mensagens, os contratos com os provedores e os mecanismos de transferência internacional com assessoria jurídica antes de promover a versão. Os aplicativos contratados precisam de avaliação própria.

A validade da escolha de medição é de 180 dias. O site volta a perguntar na próxima visita após esse prazo. Preferências sem prazo da versão anterior devem ser renovadas. A demonstração respeita a escolha feita no site. A contagem soma visualizações e não identifica visitantes.

Na raiz do projeto, rode `node tests/consent.mjs`, `node tests/verify.mjs` e `python3 tests/pages.py`. Depois da implantação, execute `node tests/oficial.mjs` com Node 24. O teste compara os cabeçalhos com vercel.json e espera 401 ao ler o relatório sem autorização. Uma resposta 503 indica configuração ausente ou indisponibilidade. O teste não grava eventos nem envia segredos. Faça também a validação autenticada conforme a seção de relatório. Não publique tokens ou arquivos .env.
