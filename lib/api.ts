import "server-only";
import { NextResponse } from "next/server";
import { getAdmin, sameOrigin, type Admin } from "./auth";
import { ValidationError } from "./admin-schema";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });

type Handler<C> = (req: Request, ctx: C, admin: Admin) => Promise<Response>;

/** Wraps every admin route: session check, same-origin check on writes, sliding renewal, clean errors. */
export function adminRoute<C>(handler: Handler<C>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    try {
      if (req.method !== "GET" && !(await sameOrigin())) return json({ error: "Bad origin" }, 403);
      const admin = await getAdmin({ renew: true });
      if (!admin) return json({ error: "Not signed in" }, 401);
      return await handler(req, ctx, admin);
    } catch (err) {
      if (err instanceof ValidationError) return json({ error: err.message }, 400);
      if (err instanceof SyntaxError) return json({ error: "Invalid request" }, 400);
      console.error(err);
      return json({ error: "Server error" }, 500);
    }
  };
}
