import { sendDuePinReminders } from "@/lib/email/send-pin-reminders";

export const dynamic = "force-dynamic";

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

async function run(request: Request) {
  if (!authorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await sendDuePinReminders();
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not send PIN reminders";
    return Response.json({ error: message }, { status: 500 });
  }
}

export function GET(request: Request) {
  return run(request);
}

export function POST(request: Request) {
  return run(request);
}
