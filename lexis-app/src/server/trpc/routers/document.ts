import { router, protectedProcedure } from "../init";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { TRPCError } from "@trpc/server";

export const documentRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(1),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const document = await prisma.document.create({
        data: {
          title: input.title,
          ownerId: ctx.session.userId,
        },
      });

      await prisma.auditLog.create({
        data: {
          entityId: document.id,
          entityType: "DOCUMENT",
          action: "CREATE",
          actorId: ctx.session.userId,
        },
      });

      return document;
    }),

  list: protectedProcedure.query(async ({ ctx }) => {
    return prisma.document.findMany({
      where: {
        OR: [
          { ownerId: ctx.session.userId },
          {
            collaborators: {
              some: {
                organization: {
                  members: {
                    some: {
                      userId: ctx.session.userId,
                    },
                  },
                },
              },
            },
          },
        ],
      },
      include: {
        owner: {
          select: { id: true, name: true, email: true },
        },
        collaborators: {
          include: {
            organization: true,
          },
        },
      },
    });
  }),

  get: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        viewMode: z.enum(["INTERNAL", "SHARED"]).default("SHARED"),
      })
    )
    .query(async ({ input, ctx }) => {
      const document = await prisma.document.findUnique({
        where: { id: input.id },
        include: {
          owner: {
            select: { id: true, name: true, email: true },
          },
          clauses: {
            orderBy: { order: "asc" },
          },
          collaborators: {
            include: {
              organization: {
                include: {
                  members: true,
                },
              },
            },
          },
        },
      });

      if (!document) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      const isOwner = document.ownerId === ctx.session.userId;

      const isCollaborator = document.collaborators.some((c) =>
        c.organization.members.some((m) => m.userId === ctx.session.userId)
      );

      if (!isOwner && !isCollaborator) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      // Filter clauses based on viewMode and visibility
      let filteredClauses = document.clauses;

      if (input.viewMode === "SHARED") {
        // Only show shared clauses if view mode is shared
        filteredClauses = document.clauses.filter(
          (c) => !c.isInternalOnly && !c.isHidden
        );
      } else {
        // Only owners or legal leads of the owner organization should see INTERNAL view
        // For simplicity, we'll just allow the owner user for now
        if (!isOwner) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Only the owner can view internal clauses.",
          });
        }
      }

      return {
        ...document,
        clauses: filteredClauses,
      };
    }),

  addCollaborator: protectedProcedure
    .input(
      z.object({
        documentId: z.string().uuid(),
        organizationId: z.string().uuid(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const document = await prisma.document.findUnique({
        where: { id: input.documentId },
      });

      if (!document || document.ownerId !== ctx.session.userId) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const collaborator = await prisma.collaborator.create({
        data: {
          documentId: input.documentId,
          organizationId: input.organizationId,
        },
      });

      return collaborator;
    }),
});
