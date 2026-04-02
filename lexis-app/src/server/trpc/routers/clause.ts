import { router, protectedProcedure } from "../init";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { TRPCError } from "@trpc/server";
import { getClausePermissions } from "@/lib/permissions/permission-map";

export const clauseRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        documentId: z.string().uuid(),
        title: z.string().min(1),
        content: z.string(),
        order: z.number(),
        isInternalOnly: z.boolean().default(false),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const document = await prisma.document.findUnique({
        where: { id: input.documentId },
      });

      if (!document || document.ownerId !== ctx.session.userId) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const clause = await prisma.clause.create({
        data: {
          documentId: input.documentId,
          title: input.title,
          content: input.content,
          order: input.order,
          isInternalOnly: input.isInternalOnly,
        },
      });

      return clause;
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        content: z.string().optional(),
        title: z.string().optional(),
        isInternalOnly: z.boolean().optional(),
        isHidden: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const permissions = await getClausePermissions(ctx.session.userId, input.id);

      if (!permissions.canEdit) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const clause = await prisma.clause.update({
        where: { id: input.id },
        data: {
          content: input.content,
          title: input.title,
          isInternalOnly: input.isInternalOnly,
          isHidden: input.isHidden,
        },
      });

      return clause;
    }),

  delete: protectedProcedure
    .input(z.string().uuid())
    .mutation(async ({ input, ctx }) => {
      const clause = await prisma.clause.findUnique({
        where: { id: input },
        include: { document: true },
      });

      if (!clause || clause.document.ownerId !== ctx.session.userId) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      await prisma.clause.delete({
        where: { id: input },
      });

      return { success: true };
    }),
});
