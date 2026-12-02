# SPEC.md — Especificação Técnica Completa: Sistema Indagas Ltda.

## 1. Papéis de Usuário e Controle de Acesso (RBAC)
1. **Visitante (Não autenticado):**
   - Acessa apenas a Área de Visitantes (`/`).
   - Visualiza publicações marcadas como `isExclusive: false` e `status: 'published'`.
   - Visualiza episódios do Indagas Cast com `status: 'published'` (preview de 4s no card + player completo em grade ao abrir).
   - Visualiza widget de jogos de futebol da semana (Inglesa, Espanhola, Francesa e Brasileirão) e onde assistir.
   - Clica no avatar do autor de um post para ver modal público contendo **apenas**: Foto, Nome, selo "Família Tito" (se `true`), Minibiografia e links de redes sociais.
   - Acessa o botão **Suporte Técnico** no rodapé (Nome completo + Descrição -> envia e-mail ao Administrador).
   - Acessa páginas legais: Política de Privacidade, Termos de Uso e Política de Cookies.
2. **Membro Autenticado (`role: 'member'`):**
   - Requer e-mail verificado (`emailVerified === true`) + suporte a 2FA (TOTP).
   - No login, escolhe **"Manter-me conectado"** (`browserLocalPersistence` vs `browserSessionPersistence`).
   - Acessa todas as áreas exclusivas e públicas.
   - Visualiza endereço completo (Bairro, Cidade, País) dos demais membros na aba `Membros`.
   - Cria, edita, salva como rascunho (`draft`) ou exclui **seus próprios** conteúdos (exceto clipes/episódios já enviados ao Indagas Cast).
   - Comenta em qualquer conteúdo, vota com estrelas anônimas (1 a 5) em **Notícias** e **Sugestões**, cria/visualiza **Eventos**, participa do **Indagas Chat** e grava no **Indagas Cast**.
3. **Administrador (`role: 'admin'`):**
   - Atribuído automaticamente via transação atômica ao **1º usuário cadastrado** no sistema (`system/metadata.totalUsers === 0`).
   - Possui todos os poderes de Membro + aba exclusiva **Moderador** no dashboard.
   - Único autorizado a excluir conteúdos de terceiros, comentários de terceiros, episódios do Indagas Cast, perfis de outros membros, gerenciar denúncias e cadastrar/editar canais de transmissão dos jogos de futebol.

---

## 2. Arquitetura de Dados (Cloud Firestore & Realtime Database)

### 2.1. Coleção `users/{uid}` (Firestore)
- `uid`: string
- `name`: string
- `email`: string (privado)
- `phoneEncrypted`: string (AES-256-GCM, privado)
- `birthDate`: string (`YYYY-MM-DD`, usado para calcular idade e aniversariantes do dia)
- `avatarUrl`: string (Cloudinary)
- `bio`: string (minibiografia pública)
- `isTitoFamily`: boolean
- `address`: `{ neighborhood: string, city: string, country: string }` (visível APENAS para membros logados)
- `socials`: `{ instagram?: string, x?: string, youtube?: string, letterboxd?: string, other?: string }`
- `allowDirectMessages`: boolean (configurável em Configurações)
- `role`: `'admin' | 'member'`
- `createdAt`: Timestamp

### 2.2. Coleção `posts/{postId}` (Artigos, Notícias, Vídeos Curtos, Galeria, Fórum)
- `type`: `'article' | 'news' | 'short_video' | 'photo' | 'forum'`
- `category`: `'esportes' | 'cultura_pop' | 'animes_filmes_series' | 'politica' | 'opiniao' | 'outros'`
- `title`: string
- `content`: string (HTML sanitizado via DOMPurify)
- `coverImageUrl`: string (PNG, JPEG ou WebP no Cloudinary — obrigatório em todos os cards)
- `mediaUrl`: string | null (URL de vídeo curto, foto em alta ou arquivo `.pdf` anexado como Artigo/Notícia)
- `isPdfPublication`: boolean (se `true`, exibe leitor PDF embutido + download)
- `isExclusive`: boolean (`true` = só membros; `false` = público)
- `status`: `'draft' | 'published'`
- `authorId`: string
- `authorSnapshot`: `{ name: string, avatarUrl: string }` (exibido no canto inferior direito do card)
- `commentsCount`: number (atualizado atomicamente para contagem em tempo real no dashboard do autor)
- `averageRating`: number (usado quando `type === 'news'`)
- `ratingsCount`: number
- `createdAt`: Timestamp
- **Subcoleção `posts/{postId}/comments/{commentId}`:**
  - `authorId`: string, `authorSnapshot`: `{ name, avatarUrl }`, `text`: string, `createdAt`: Timestamp
- **Subcoleção `posts/{postId}/votes/{uid}` (Voto Anônimo em Notícias):**
  - `stars`: number (1 a 5). **Regra:** Leitura bloqueada para todos os clientes; escrita apenas pelo próprio `uid` dispara recálculo da média via Server Action.

### 2.3. Coleção `podcasts/{podcastId}` (Indagas Cast — Podcast Assíncrono)
- `title`: string
- `category`: string
- `status`: `'waiting' | 'recording' | 'published'`
  - Nasce como `'waiting'`.
  - No **instante exato** em que o 1º clipe é enviado, uma transação define `startedAt = now`, `expiresAt = now + 24h` e `status = 'recording'`.
  - Quando `now >= expiresAt` (ou ao atingir 18 clipes), transiciona automaticamente para `'published'`.
- `startedAt`: Timestamp | null
- `expiresAt`: Timestamp | null
- `participantIds`: string[] (máximo 6 UIDs únicos)
- `participantsSnapshot`: Array<{ uid: string, name: string, avatarUrl: string }> (exibidos do canto inferior direito para o esquerdo; se > 5, o 6º ícone mostra `+N` clicável)
- `clipsCount`: number (máximo 18)
- `previewVideoUrl`: string (URL do 1º clipe no Cloudinary com corte `so_0,eo_4` para preview de 4 segundos no card)
- **Subcoleção `podcasts/{podcastId}/clips/{clipId}`:**
  - `authorId`: string, `authorName`: string, `authorAvatar`: string, `videoUrl`: string, `durationSeconds`: number (<= 60), `turnOrder`: number (1 a 18), `createdAt`: Timestamp
- **Regras da Sala & Player Pós-24h:**
  - Durante `'recording'`, membros veem os vídeos já enviados na ordem (`turnOrder`) para responder, rebater ou abrir novo tópico. Cada membro envia até **3 vídeos de 60s**; máximo **6 membros** por episódio.
  - Após `'published'`, a interface renderiza uma **Grade Sincronizada estilo Videoconferência** (até 6 quadros, um por participante) reproduzindo os clipes automaticamente na ordem exata de envio (`1` a `18`), destacando com borda espessa o quadro de quem está falando no turno atual.

### 2.4. Coleção `recommendations/{recId}` (Sugestões de Animes, Filmes e Séries)
- `title`: string, `mediaType`: `'anime' | 'movie' | 'series'`, `coverImageUrl`: string, `synopsis`: string, `authorId`: string, `authorSnapshot`: `{ name, avatarUrl }`, `averageRating`: number, `ratingsCount`: number, `createdAt`: Timestamp.
- **Subcoleção `recommendations/{recId}/votes/{uid}`:** `stars` (1 a 5), leitura totalmente bloqueada (voto anônimo).

### 2.5. Coleção `events/{eventId}` (Agenda de Eventos dos Membros)
- `name`: string, `eventDate`: string (`YYYY-MM-DD`), `eventTime`: string (`HH:mm`), `location`: string, `description`: string, `authorId`: string, `authorSnapshot`: `{ name, avatarUrl }`, `createdAt`: Timestamp.

### 2.6. Coleção `chat_messages/{msgId}` & Presença (Realtime Database)
- Mensagens do **Indagas Chat** salvas em `chat_messages` (visíveis apenas para membros com `allowDirectMessages: true`).
- **Realtime Database (`/presence/chat/{uid}` e `/presence/podcast/{podcastId}/{uid}`):**
  - Armazena `{ name, avatarUrl, onlineAt }` com `onDisconnect().remove()` para exibir os mini-avatares dos membros online em tempo real.

### 2.7. Coleção `reports/{reportId}` (Botão Denunciar -> Painel Moderador)
- `targetType`: `'post' | 'comment' | 'podcast' | 'user'`, `targetId`: string, `reason`: string, `reportedBy`: string, `status`: `'pending' | 'resolved'`, `createdAt`: Timestamp.

### 2.8. Automações e Integrações
- **Aniversariantes do Dia:** Banner automático na Área de Membros comparando `MM-DD` de `birthDate` com a data atual + endpoint `/api/cron/birthdays` (acionado diariamente via GitHub Actions) enviando e-mail via Resend a todos os membros.
- **Futebol da Semana:** Endpoint `/api/football` buscando Premier League (`PL`), La Liga (`PD`), Ligue 1 (`FL1`) e Brasileirão (`BSA`) na `football-data.org` com cache de 10 minutos no Firestore + campo `broadcastChannels` editável pelo Administrador no painel **Moderador**.