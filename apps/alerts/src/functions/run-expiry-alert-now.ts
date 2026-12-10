import {
  app,
  type HttpResponseInit,
  type InvocationContext,
} from "@azure/functions"

import { runExpiryAlert } from "../job"

/**
 * Manual run for testing. The function key protects the endpoint. The response
 * contains counts and status flags only: no document details and no email
 * addresses.
 */
app.http("runExpiryAlertNow", {
  methods: ["POST"],
  authLevel: "function",
  handler: async (
    _request,
    context: InvocationContext
  ): Promise<HttpResponseInit> => {
    const result = await runExpiryAlert(context)
    const ok =
      result.status !== "failed" && result.status !== "skipped-not-configured"

    return {
      status: ok ? 200 : 500,
      jsonBody: {
        ok,
        status: result.status,
        emailSent: result.emailSent,
        counts: result.counts,
      },
    }
  },
})
