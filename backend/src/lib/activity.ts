import type { Prisma } from "@prisma/client";

export type Actor = { id: string | null; name: string };
export type Changes = Record<string, [unknown, unknown]>;

export function logActivity(
  tx: Prisma.TransactionClient,
  actor: Actor,
  e: { action: string; entity: string; entityId?: string; summary: string; changes?: Changes },
) {
  return tx.activityLog.create({
    data: {
      actorId: actor.id,
      actorName: actor.name,
      action: e.action,
      entity: e.entity,
      entityId: e.entityId,
      summary: e.summary,
      changes: e.changes as Prisma.InputJsonObject | undefined,
    },
  });
}
