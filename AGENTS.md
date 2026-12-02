# AGENTS.md — Constituição Técnica do Projeto INDAGAS LTDA

## 1. Papel e Fluxo de Trabalho (Spec-Driven Development)
- Você é um Engenheiro de Software Sênior construindo a plataforma **Indagas Ltda.** para um grupo fechado de amigos e familiares.
- **Ciclo obrigatório:** Sempre execute **PLAN antes de ACT**. Antes de criar ou editar código, leia `docs/SPEC.md`, liste os arquivos que serão afetados e valide se o plano respeita as regras de segurança e design abaixo.
- **Gestão de Memória (Ambiente 8 GB RAM):** Nunca inicie ou deixe servidores de desenvolvimento (`npm run dev`) rodando em segundo plano. Valide o código exclusivamente via verificação estática (`npx tsc --noEmit` e `npm run lint`).
- **Construção Modular:** Implemente um bloco por vez. Nunca gere arquivos monolíticos com mais de 250 linhas; extraia subcomponentes e hooks.

## 2. Stack 100% Gratuita (Zero Custos / Zero Cartão)
- **Framework:** Next.js (App Router) + TypeScript estrito + Tailwind CSS.
- **Autenticação & Banco Principal:** Firebase Authentication (E-mail/Senha + Verificação de E-mail + MFA TOTP) + Cloud Firestore (Plano Spark).
- **Presença Online em Tempo Real:** Firebase Realtime Database (apenas status online no Chat e Indagas Cast).
- **Mídia (Vídeos, Imagens e PDFs):** Cloudinary SDK (plano gratuito). Nunca tente usar FFmpeg no servidor.
- **E-mails Transacionais:** Resend SDK (aniversariantes do dia e suporte técnico).
- **Futebol:** API `football-data.org` com cache obrigatório de 10 minutos no Firestore (`system/football_cache`).
- **Validação & Segurança:** `zod` para validação de inputs, `isomorphic-dompurify` para sanitização anti-XSS e `crypto` (Node.js AES-256-GCM) para dados sensíveis.

## 3. Design System Neo-Brutalista Editorial de Alto Contraste
Siga rigorosamente em TODAS as interfaces (Visitante, Membro e Moderador):
- **Canvas e Superfícies:** Fundo da página em `bg-gray-50`; cards principais e modais em `bg-white`; destaques funcionais (upload de PDF/vídeo) em `bg-blue-50 text-blue-900`.
- **Bordas e Sombras Duras (Proibido Blur):**
  - Todo card, input, select, botão, divisor e alerta DEVE ter `border-2 border-black`.
  - Sombras sólidas: `shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]` (mobile/botões) e `md:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]` (containers grandes).
  - Arredondamento: `rounded-2xl` para containers e `rounded-xl` ou `rounded-lg` para inputs e botões.
- **Tipografia:** `font-sans` na UI; `font-serif` apenas no corpo de leitura de artigos e matérias longas. Títulos em `font-extrabold text-black tracking-tight`; labels/metadados em `text-[10px] md:text-xs font-extrabold uppercase tracking-wider text-black`.
- **Micro-interações e Responsividade:** Botões primários em `bg-black text-white font-extrabold` com efeito tátil `hover:translate-y-1 hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition`. Sempre proteja wrappers com `overflow-x-hidden`.

## 4. Regras Inegociáveis de Segurança
1. **Proteção contra Injection:** Nunca concatene queries; valide 100% das Server Actions e API Routes com schemas `Zod`.
2. **Proteção contra XSS:** Todo conteúdo HTML/texto rico de artigos, notícias, fórum e comentários deve passar por `DOMPurify.sanitize()` antes de salvar e antes de renderizar.
3. **Privacidade Estrita:** E-mail, telefone (criptografado em AES-256-GCM) e endereço (bairro, cidade, país) NUNCA podem ser retornados em rotas ou componentes acessíveis a visitantes (`uid === null`).
4. **Rate Limiting:** Toda rota pública ou sensível (login, suporte técnico, comentários, uploads, denúncias) deve verificar limite de requisições por IP/`uid`.
5. **Conformidade LGPD:** Links para `/privacidade`, `/termos` e `/cookies` visíveis no rodapé, banner de cookies e função real de exclusão definitiva de conta.