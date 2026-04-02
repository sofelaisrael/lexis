import { router } from "./init";
import { authRouter } from "./routers/auth";
import { documentRouter } from "./routers/document";
import { clauseRouter } from "./routers/clause";

export const appRouter = router({
  auth: authRouter,
  document: documentRouter,
  clause: clauseRouter,
});

export type AppRouter = typeof appRouter;
