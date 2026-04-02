import { verifyToken } from "@/lib/auth/jwt";
import { type NextRequest } from "next/server";

export async function createTRPCContext(opts: { req: NextRequest }) {
  const authHeader = opts.req.headers.get("authorization");
  let session = null;

  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    session = verifyToken(token);
  }

  return {
    req: opts.req,
    session,
  };
}

export type Context = Awaited<ReturnType<typeof createTRPCContext>>;
