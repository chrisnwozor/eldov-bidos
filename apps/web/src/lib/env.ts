import { z } from "zod"

/**
 * Public runtime configuration. Only values that are safe to expose to the
 * browser belong here. Secrets must never be added to this file or to any
 * NEXT_PUBLIC_* variable.
 */
const publicEnvironmentSchema = z.object({
  NEXT_PUBLIC_APP_ENV: z
    .enum(["development", "staging", "production"])
    .default("development"),
  NEXT_PUBLIC_DATA_SOURCE: z.enum(["local", "api"]).default("local"),
  NEXT_PUBLIC_API_BASE_URL: z.string().trim().optional(),
})

export type PublicEnvironment = z.infer<typeof publicEnvironmentSchema>

export type AppConfig = {
  appEnv: PublicEnvironment["NEXT_PUBLIC_APP_ENV"]
  dataSource: PublicEnvironment["NEXT_PUBLIC_DATA_SOURCE"]
  apiBaseUrl: string | null
  isDemoMode: boolean
}

function readPublicEnvironment(): PublicEnvironment {
  const result = publicEnvironmentSchema.safeParse({
    NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
    NEXT_PUBLIC_DATA_SOURCE: process.env.NEXT_PUBLIC_DATA_SOURCE,
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
  })

  if (!result.success) {
    throw new Error(
      `Invalid public environment configuration: ${result.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join(", ")}`
    )
  }

  return result.data
}

const environment = readPublicEnvironment()

export const appConfig: AppConfig = {
  appEnv: environment.NEXT_PUBLIC_APP_ENV,
  dataSource: environment.NEXT_PUBLIC_DATA_SOURCE,
  apiBaseUrl: environment.NEXT_PUBLIC_API_BASE_URL
    ? environment.NEXT_PUBLIC_API_BASE_URL
    : null,
  isDemoMode: environment.NEXT_PUBLIC_DATA_SOURCE === "local",
}
