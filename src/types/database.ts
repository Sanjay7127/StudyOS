export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          username: string | null;
          avatar_url: string | null;
          bio: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          username?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          username?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      study_materials: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          source_type: "text" | "file" | "url" | "youtube";
          source_url: string | null;
          content: string;
          summary: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          source_type: "text" | "file" | "url" | "youtube";
          source_url?: string | null;
          content: string;
          summary?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          source_type?: "text" | "file" | "url" | "youtube";
          source_url?: string | null;
          content?: string;
          summary?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      quizzes: {
        Row: {
          id: string;
          user_id: string;
          material_id: string | null;
          title: string;
          difficulty: "easy" | "medium" | "hard";
          score: number | null;
          total_questions: number;
          status: "pending" | "in_progress" | "completed";
          created_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          material_id?: string | null;
          title: string;
          difficulty?: "easy" | "medium" | "hard";
          score?: number | null;
          total_questions?: number;
          status?: "pending" | "in_progress" | "completed";
          created_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          material_id?: string | null;
          title?: string;
          difficulty?: "easy" | "medium" | "hard";
          score?: number | null;
          total_questions?: number;
          status?: "pending" | "in_progress" | "completed";
          created_at?: string;
          completed_at?: string | null;
        };
      };
      questions: {
        Row: {
          id: string;
          quiz_id: string;
          question_type: "mcq" | "short_answer" | "true_false";
          question: string;
          options: Json | null;
          answer: string;
          explanation: string | null;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          quiz_id: string;
          question_type?: "mcq" | "short_answer" | "true_false";
          question: string;
          options?: Json | null;
          answer: string;
          explanation?: string | null;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          quiz_id?: string;
          question_type?: "mcq" | "short_answer" | "true_false";
          question?: string;
          options?: Json | null;
          answer?: string;
          explanation?: string | null;
          order_index?: number;
          created_at?: string;
        };
      };
      learning_progress: {
        Row: {
          id: string;
          user_id: string;
          xp: number;
          level: number;
          streak: number;
          last_activity_date: string | null;
          completed_quizzes: number;
          total_questions_answered: number;
          correct_answers: number;
          average_score: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          xp?: number;
          level?: number;
          streak?: number;
          last_activity_date?: string | null;
          completed_quizzes?: number;
          total_questions_answered?: number;
          correct_answers?: number;
          average_score?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          xp?: number;
          level?: number;
          streak?: number;
          last_activity_date?: string | null;
          completed_quizzes?: number;
          total_questions_answered?: number;
          correct_answers?: number;
          average_score?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      agent_runs: {
        Row: {
          id: string;
          user_id: string;
          agent_name: string;
          agent_type: "content_analyzer" | "quiz_generator" | "tutor" | "evaluator";
          status: "pending" | "running" | "completed" | "failed";
          input_data: Json | null;
          output_data: Json | null;
          error_message: string | null;
          execution_time_ms: number | null;
          created_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          agent_name: string;
          agent_type: "content_analyzer" | "quiz_generator" | "tutor" | "evaluator";
          status?: "pending" | "running" | "completed" | "failed";
          input_data?: Json | null;
          output_data?: Json | null;
          error_message?: string | null;
          execution_time_ms?: number | null;
          created_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          agent_name?: string;
          agent_type?: "content_analyzer" | "quiz_generator" | "tutor" | "evaluator";
          status?: "pending" | "running" | "completed" | "failed";
          input_data?: Json | null;
          output_data?: Json | null;
          error_message?: string | null;
          execution_time_ms?: number | null;
          created_at?: string;
          completed_at?: string | null;
        };
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      source_type: "text" | "file" | "url" | "youtube";
      difficulty_level: "easy" | "medium" | "hard";
      quiz_status: "pending" | "in_progress" | "completed";
      question_type: "mcq" | "short_answer" | "true_false";
      agent_type: "content_analyzer" | "quiz_generator" | "tutor" | "evaluator";
      agent_status: "pending" | "running" | "completed" | "failed";
    };
  };
};

// Helper types
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type InsertTables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type UpdateTables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];

// Specific table types for convenience
export type Profile = Tables<"profiles">;
export type StudyMaterial = Tables<"study_materials">;
export type Quiz = Tables<"quizzes">;
export type Question = Tables<"questions">;
export type LearningProgress = Tables<"learning_progress">;
export type AgentRun = Tables<"agent_runs">;
