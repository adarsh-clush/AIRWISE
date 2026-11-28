import { apiSuccess } from "@/lib/api/responses";
import { getCredentialStatus } from "@/lib/env";

export async function GET() {
  const credentials = getCredentialStatus();
  return apiSuccess({
    service: "AIRWISE",
    status: "operational",
    credentials,
  });
}
