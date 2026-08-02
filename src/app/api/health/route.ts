/**
 * Health Check API
 * GET: Returns application health status
 */

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasAIProvider, getAIProvider } from "@/lib/config/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface HealthCheck {
  status: "healthy" | "degraded" | "unhealthy";
  timestamp: string;
  version: string;
  uptime: number;
  services: {
    database: ServiceStatus;
    ai: ServiceStatus;
    storage: ServiceStatus;
  };
}

interface ServiceStatus {
  status: "ok" | "error" | "unavailable";
  latencyMs?: number;
  message?: string;
}

/**
 * Check database connectivity
 */
async function checkDatabase(): Promise<ServiceStatus> {
  const start = Date.now();
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("study_materials").select("id").limit(1);

    if (error) {
      return {
        status: "error",
        latencyMs: Date.now() - start,
        message: error.message,
      };
    }

    return {
      status: "ok",
      latencyMs: Date.now() - start,
    };
  } catch (error) {
    return {
      status: "error",
      latencyMs: Date.now() - start,
      message: error instanceof Error ? error.message : "Database connection failed",
    };
  }
}

/**
 * Check AI provider availability
 */
function checkAI(): ServiceStatus {
  if (!hasAIProvider()) {
    return {
      status: "unavailable",
      message: "No AI provider configured",
    };
  }

  return {
    status: "ok",
    message: `Provider: ${getAIProvider()}`,
  };
}

/**
 * Check storage connectivity
 */
async function checkStorage(): Promise<ServiceStatus> {
  const start = Date.now();
  try {
    const supabase = await createClient();
    const { error } = await supabase.storage.listBuckets();

    if (error) {
      return {
        status: "error",
        latencyMs: Date.now() - start,
        message: error.message,
      };
    }

    return {
      status: "ok",
      latencyMs: Date.now() - start,
    };
  } catch (error) {
    return {
      status: "error",
      latencyMs: Date.now() - start,
      message: error instanceof Error ? error.message : "Storage connection failed",
    };
  }
}

// Track process start time
const processStartTime = Date.now();

/**
 * GET /api/health
 * Returns health status of the application
 */
export async function GET() {
  const [database, storage] = await Promise.all([
    checkDatabase(),
    checkStorage(),
  ]);

  const ai = checkAI();

  const services = { database, ai, storage };

  // Determine overall status
  const serviceStatuses = Object.values(services).map((s) => s.status);
  let overallStatus: HealthCheck["status"] = "healthy";

  if (serviceStatuses.includes("error")) {
    overallStatus = "unhealthy";
  } else if (serviceStatuses.includes("unavailable")) {
    overallStatus = "degraded";
  }

  const health: HealthCheck = {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || "1.0.0",
    uptime: Math.floor((Date.now() - processStartTime) / 1000),
    services,
  };

  // Return appropriate HTTP status code
  const httpStatus = overallStatus === "healthy" ? 200 : overallStatus === "degraded" ? 200 : 503;

  return NextResponse.json(health, { status: httpStatus });
}
