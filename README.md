# messagestudio

Aplicação Next.js pública para editar, visualizar e publicar mensagens em canais do Discord. Cada pessoa informa o token do próprio bot ao enviar.

## Requisitos

- Node.js 20.9 ou superior
- Um bot adicionado ao servidor, com permissão para enviar mensagens no canal

## Configuração

Instale as dependências e inicie o servidor:

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`, configure o token do seu bot pelo botão **Configurar token**, selecione um canal salvo e monte a mensagem usando os campos visuais. É possível adicionar e reordenar textos, separadores e galerias de imagens; também é possível configurar um botão que abre uma URL, com rótulo e emoji opcionais. A prévia é atualizada enquanto você edita.

Para gerar links de prévia social com o domínio de produção, defina `NEXT_PUBLIC_SITE_URL` com a URL pública completa. Em implantações na Vercel, o domínio é detectado automaticamente.

Para reutilizar destinos, abra **Gerenciar canais**, informe um nome e o ID do canal e salve. Os canais salvos ficam no armazenamento local deste navegador; selecione um canal para definir o destino ou remova-o pelo modal de configurações.

Para guardar e reutilizar conteúdos, clique em **Templates** ao lado do título da mensagem. Dê um nome ao conteúdo atual para salvá-lo; depois, abra **Templates**, clique em **Usar** para aplicá-lo ou remova-o da lista. Templates incluem textos, galerias, cor e botão de link, mas não salvam o canal nem o token. Ficam armazenados somente neste navegador.

## Escopo atual

O compositor envia mensagens pela rota `POST /channels/{channel_id}/messages` da API v10. A interface gera o payload Components V2 automaticamente, incluindo galerias (`Media Gallery`) e botões de link (`Action Row`); não é necessário editar JSON.

## Estrutura da interface

A interface segue Atomic Design: `components/ui` reúne os elementos básicos; `components/molecules` combina controles e texto; `components/organisms` contém áreas completas como cabeçalho e prévia; `components/templates` define a estrutura da página. Tipos, validação e montagem do payload ficam em `features/message-studio`. A rota coordena estado e eventos. Os estilos existentes foram mantidos para preservar a UI.

## Segurança

O token é mantido somente na memória da página e enviado ao endpoint do estúdio para encaminhar a mensagem ao Discord; o aplicativo não o grava em armazenamento próprio. Ainda assim, quem hospeda o site e a infraestrutura de hospedagem podem ter acesso às requisições. Publique somente em hospedagem confiável com HTTPS e recomende que cada pessoa use um bot próprio, com apenas as permissões necessárias. Se um token for exposto, revogue-o no Discord Developer Portal.

Next.js já fornece o framework e o sistema de build; Vite não é usado neste projeto.
