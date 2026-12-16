# IN Soluções Digitais — Site (V3)

Estrutura: **Empresa → Produtos → Serviços** (foco maior na empresa).

## Rodar local
```bash
npm install
npm run dev
```

## Onde editar
- Conteúdo/links (WhatsApp/instalador): `src/app/config.ts`
- Assets: `public/assets`

## Deploy
Domínio: `insolucoesdigitais.com.br`

## Publicação do InControl 1.7.1
- Não publique esta versão do site até a release pública `v1.7.1` estar validada, com `InControl_Installer.exe` disponível e marcada como latest.
- O download usa o endpoint `releases/latest/download/InControl_Installer.exe`; mantenha esse nome nas próximas releases.
- Atualize `INCONTROL_RELEASE.version` em `src/app/config.ts` a cada lançamento para manter o texto sincronizado.
- Valide a instalação, a integridade do arquivo e a compatibilidade da API antes de liberar o download.
- Não ative a versão mínima obrigatória até o instalador estar disponível e testado.
