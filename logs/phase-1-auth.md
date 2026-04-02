# Phase 1: Authentication and Permission Map Log

## Task: Implementing JWT Auth and Permission Check Logic

### What I've Done:
- Setup a JWT utility in `lexis-app/src/lib/auth/jwt.ts`.
- Created a Prisma singleton in `lexis-app/src/lib/prisma/client.ts`.
- Implemented the `getClausePermissions` utility in `lexis-app/src/lib/permissions/permission-map.ts`.
- Installed `jsonwebtoken` and `bcryptjs` for local auth.

### Skills Used:
- **Security Engineering**: Implementing a local JWT-based system to replace Spectre IAM temporarily.
- **Access Control Design**: Designing the initial "Permission Map" logic as requested by the PRD.
- **Refactoring**: Isolating Prisma and Auth logic for better modularity.

### Reflection:
- The permission logic currently assumes any org member can edit, but only legal leads or admins can approve/lock. This matches the spirit of the PRD's "LEGAL_LEAD" requirements.
- The JWT payload will later store `orgId` and `role`, facilitating faster permission checks.
