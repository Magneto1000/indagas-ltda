import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(3, "O nome deve ter pelo menos 3 caracteres").max(100),
  email: z.string().email("E-mail inválido"),
  password: z
    .string()
    .min(8, "A senha deve ter pelo menos 8 caracteres")
    .regex(/[A-Z]/, "A senha deve conter ao menos uma letra maiúscula")
    .regex(/[0-9]/, "A senha deve conter ao menos um número"),
  phone: z.string().min(10, "Telefone inválido").max(20),
  birthDate: z.string().min(10, "Data de nascimento obrigatória"),
  bio: z.string().max(300, "A minibiografia deve ter no máximo 300 caracteres").optional(),
  isTitoFamily: z.boolean().refine((val) => val === true, {
    message: "Você deve confirmar que é da Família Tito ou amigo próximo convidado",
  }),
  neighborhood: z.string().min(2, "Bairro obrigatório"),
  city: z.string().min(2, "Cidade obrigatória"),
  country: z.string().min(2, "País obrigatório"),
  photoUrl: z.string().url("URL da foto inválida").optional().or(z.literal("")),
  socialLinks: z
    .object({
      instagram: z.string().optional(),
      linkedin: z.string().optional(),
      twitter: z.string().optional(),
    })
    .optional(),
});

export const loginSchema = z.object({
  email: z.string().email("E-mail inválido"),
  password: z.string().min(1, "Senha obrigatória"),
  rememberMe: z.boolean().optional(),
});

export const profileUpdateSchema = z.object({
  name: z.string().min(3).max(100).optional(),
  phone: z.string().min(10).max(20).optional(),
  bio: z.string().max(300).optional(),
  photoUrl: z.string().url().optional(),
  neighborhood: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  socialLinks: z
    .object({
      instagram: z.string().optional(),
      linkedin: z.string().optional(),
      twitter: z.string().optional(),
    })
    .optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export const supportSchema = z.object({
  fullName: z.string().min(3, 'Nome completo obrigatório').max(100),
  description: z.string().min(10, 'Descreva o problema com mais detalhes').max(1000),
});

export const podcastCreateSchema = z.object({
  title: z.string().min(3, 'Título muito curto').max(120, 'Título muito longo'),
  category: z.string().min(2, 'Categoria obrigatória'),
});

export const podcastClipSchema = z.object({
  videoUrl: z.string().url('URL de vídeo inválida'),
  durationSeconds: z.number().min(1).max(60, 'O clipe deve ter no máximo 60 segundos'),
});

// BLCO 3 Schemas: Content (Posts, Recommendations, Events, Comments, Votes)
export const postCreateSchema = z.object({
  type: z.enum(['article', 'news', 'short_video', 'photo', 'forum']),
  category: z.enum(['esportes', 'cultura_pop', 'animes_filmes_series', 'politica', 'opiniao', 'outros']),
  title: z.string().min(3, 'Título muito curto').max(150, 'Título muito longo'),
  content: z.string().min(10, 'Conteúdo obrigatório'),
  coverImageUrl: z.string().url('URL da imagem de capa inválida'),
  mediaUrl: z.string().url('URL de mídia inválida').optional().or(z.literal('')),
  isPdfPublication: z.boolean().default(false),
  isExclusive: z.boolean().default(false),
  status: z.enum(['draft', 'published']).default('published'),
});

export const commentCreateSchema = z.object({
  postId: z.string().min(1, 'ID do post obrigatório'),
  text: z.string().min(1, 'Comentário vazio').max(500, 'Comentário muito longo'),
});

export const ratingVoteSchema = z.object({
  targetId: z.string().min(1, 'ID obrigatório'),
  targetType: z.enum(['post', 'recommendation']),
  stars: z.number().min(1).max(5),
});

export const recommendationCreateSchema = z.object({
  title: z.string().min(2, 'Título obrigatório').max(120),
  mediaType: z.enum(['anime', 'movie', 'series']),
  coverImageUrl: z.string().url('Capa obrigatória'),
  synopsis: z.string().min(10, 'Sinopse obrigatória').max(500),
});

export const eventCreateSchema = z.object({
  name: z.string().min(3, 'Nome do evento obrigatório').max(100),
  eventDate: z.string().min(10, 'Data obrigatória (YYYY-MM-DD)'),
  eventTime: z.string().min(5, 'Hora obrigatória (HH:mm)'),
  location: z.string().min(3, 'Local obrigatório').max(100),
  description: z.string().min(5, 'Descrição obrigatória').max(300),
});

export const reportCreateSchema = z.object({
  targetType: z.enum(['post', 'comment', 'podcast', 'user']),
  targetId: z.string().min(1),
  reason: z.string().min(5, 'Motivo obrigatório').max(200),
});


