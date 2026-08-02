import { createClient } from "@/lib/supabase/client";
import type { AgentRun, InsertTables, UpdateTables, Json } from "@/types/database";

export async function getAgentRuns(
  userId: string,
  options?: {
    limit?: number;
    offset?: number;
    agentType?: "content_analyzer" | "quiz_generator" | "tutor" | "evaluator";
    status?: "pending" | "running" | "completed" | "failed";
    orderBy?: "created_at" | "execution_time_ms";
    order?: "asc" | "desc";
  }
): Promise<AgentRun[]> {
  const supabase = createClient();
  const {
    limit = 10,
    offset = 0,
    agentType,
    status,
    orderBy = "created_at",
    order = "desc",
  } = options || {};

  let query = supabase
    .from("agent_runs")
    .select("*")
    .eq("user_id", userId);

  if (agentType) {
    query = query.eq("agent_type", agentType);
  }

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query
    .order(orderBy, { ascending: order === "asc" })
    .range(offset, offset + limit - 1);

  if (error) {
    throw new Error(error.message);
  }

  return (data || []) as AgentRun[];
}

export async function getAgentRun(id: string): Promise<AgentRun | null> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("agent_runs")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(error.message);
  }

  return data as AgentRun;
}

export async function createAgentRun(
  run: InsertTables<"agent_runs">
): Promise<AgentRun> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("agent_runs")
    .insert(run as Record<string, unknown>)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as AgentRun;
}

export async function updateAgentRun(
  id: string,
  updates: UpdateTables<"agent_runs">
): Promise<AgentRun> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("agent_runs")
    .update(updates as Record<string, unknown>)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as AgentRun;
}

export async function completeAgentRun(
  id: string,
  result: {
    status: "completed" | "failed";
    output_data?: Json;
    error_message?: string;
    execution_time_ms: number;
  }
): Promise<AgentRun> {
  return updateAgentRun(id, {
    status: result.status,
    output_data: result.output_data,
    error_message: result.error_message,
    execution_time_ms: result.execution_time_ms,
    completed_at: new Date().toISOString(),
  });
}

export async function getRecentAgentRuns(
  userId: string,
  limit = 5
): Promise<AgentRun[]> {
  return getAgentRuns(userId, { limit, orderBy: "created_at", order: "desc" });
}

export async function getRunningAgents(userId: string): Promise<AgentRun[]> {
  return getAgentRuns(userId, { status: "running" });
}

export async function getAgentStats(userId: string) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("agent_runs")
    .select("status, agent_type, execution_time_ms")
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data || []) as Array<{
    status: string;
    agent_type: string;
    execution_time_ms: number | null;
  }>;

  const total = rows.length;
  const completed = rows.filter((r) => r.status === "completed").length;
  const failed = rows.filter((r) => r.status === "failed").length;
  const running = rows.filter((r) => r.status === "running").length;

  const executionTimes = rows
    .filter((r) => r.execution_time_ms !== null)
    .map((r) => r.execution_time_ms as number);
  const avgExecutionTime = executionTimes.length > 0
    ? executionTimes.reduce((a, b) => a + b, 0) / executionTimes.length
    : 0;

  const byType = {
    content_analyzer: rows.filter((r) => r.agent_type === "content_analyzer").length,
    quiz_generator: rows.filter((r) => r.agent_type === "quiz_generator").length,
    tutor: rows.filter((r) => r.agent_type === "tutor").length,
    evaluator: rows.filter((r) => r.agent_type === "evaluator").length,
  };

  return {
    total,
    completed,
    failed,
    running,
    avgExecutionTime: Math.round(avgExecutionTime),
    byType,
  };
}
