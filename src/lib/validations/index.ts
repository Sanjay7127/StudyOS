import { z } from "zod";

// =============================================
// Auth Validations
// =============================================

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const registerSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
});

export const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// =============================================
// Profile Validations
// =============================================

export const updateProfileSchema = z.object({
  full_name: z.string().min(1, "Name is required").max(100),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores")
    .optional()
    .nullable(),
  bio: z.string().max(500, "Bio must be less than 500 characters").optional().nullable(),
  avatar_url: z.string().url().optional().nullable(),
});

// =============================================
// Study Material Validations
// =============================================

export const sourceTypeEnum = z.enum(["text", "file", "url", "youtube"]);

export const createMaterialSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  source_type: sourceTypeEnum,
  source_url: z.string().url().optional().nullable(),
  content: z.string().min(10, "Content must be at least 10 characters"),
});

export const updateMaterialSchema = createMaterialSchema.partial();

// =============================================
// Quiz Validations
// =============================================

export const difficultyEnum = z.enum(["easy", "medium", "hard"]);
export const quizStatusEnum = z.enum(["pending", "in_progress", "completed"]);

export const createQuizSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  material_id: z.string().uuid().optional().nullable(),
  difficulty: difficultyEnum.default("medium"),
  total_questions: z.number().int().min(1).max(100).default(10),
});

export const updateQuizSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  difficulty: difficultyEnum.optional(),
  score: z.number().min(0).max(100).optional().nullable(),
  status: quizStatusEnum.optional(),
});

// =============================================
// Question Validations
// =============================================

export const questionTypeEnum = z.enum(["mcq", "short_answer", "true_false"]);

export const createQuestionSchema = z.object({
  quiz_id: z.string().uuid(),
  question_type: questionTypeEnum.default("mcq"),
  question: z.string().min(1, "Question is required"),
  options: z.array(z.string()).min(2).max(6).optional().nullable(),
  answer: z.string().min(1, "Answer is required"),
  explanation: z.string().optional().nullable(),
  order_index: z.number().int().min(0).default(0),
});

// =============================================
// Quiz Generation Settings
// =============================================

export const quizGenerationSettingsSchema = z.object({
  questionCount: z.number().int().min(1).max(50).default(10),
  difficulty: difficultyEnum.default("medium"),
  questionTypes: z.array(questionTypeEnum).min(1, "Select at least one question type"),
  useWikipedia: z.boolean().default(false),
});

// Type exports
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreateMaterialInput = z.infer<typeof createMaterialSchema>;
export type UpdateMaterialInput = z.infer<typeof updateMaterialSchema>;
export type CreateQuizInput = z.infer<typeof createQuizSchema>;
export type UpdateQuizInput = z.infer<typeof updateQuizSchema>;
export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type QuizGenerationSettings = z.infer<typeof quizGenerationSettingsSchema>;
