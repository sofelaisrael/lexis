import { prisma } from "@/lib/prisma/client";
import { Role } from "@prisma/client";

export interface PermissionCheck {
  canRead: boolean;
  canEdit: boolean;
  canApprove: boolean;
  canLock: boolean;
}

export async function getClausePermissions(
  userId: string,
  clauseId: string
): Promise<PermissionCheck> {
  const clause = await prisma.clause.findUnique({
    where: { id: clauseId },
    include: {
      document: {
        include: {
          collaborators: true,
        },
      },
    },
  });

  if (!clause) {
    return { canRead: false, canEdit: false, canApprove: false, canLock: false };
  }

  // Check if user is the direct owner of the document
  if (clause.document.ownerId === userId) {
    return { canRead: true, canEdit: true, canApprove: true, canLock: true };
  }

  // Get user's organization memberships
  const userMemberships = await prisma.orgMember.findMany({
    where: { userId },
  });

  const userOrgIds = userMemberships.map((m) => m.organizationId);

  // Check if any of the user's organizations is a collaborator on this document
  const isCollaboratorOrg = clause.document.collaborators.some((c) =>
    userOrgIds.includes(c.organizationId)
  );

  if (!isCollaboratorOrg) {
    return { canRead: false, canEdit: false, canApprove: false, canLock: false };
  }

  // If they are in a collaborator org, check their role in that org
  const relevantMembership = userMemberships.find((m) =>
    clause.document.collaborators.some((c) => c.organizationId === m.organizationId)
  );

  const isLegalLead = relevantMembership?.role === Role.LEGAL_LEAD;
  const isOrgAdmin = relevantMembership?.role === Role.ORG_ADMIN;

  return {
    canRead: true,
    canEdit: true,
    canApprove: isLegalLead || isOrgAdmin,
    canLock: isLegalLead || isOrgAdmin,
  };
}
