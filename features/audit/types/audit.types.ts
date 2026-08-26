import type { Database, Json } from "@/lib/database.types";
import type { AuditAction, AuditEntityType } from "../constants/audit-actions";

export type AuditLogRow = Database["public"]["Tables"]["audit_logs"]["Row"];
export type AuditLogInsert = Database["public"]["Tables"]["audit_logs"]["Insert"];

/**
 * Structured audit metadata value.
 * Explicitly typed to prevent raw arbitrary objects and accidental sensitive leaks.
 */
export type AuditMetadataValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | { [key: string]: AuditMetadataValue }
  | AuditMetadataValue[];

export type AuditMetadata = Record<string, AuditMetadataValue>;

/**
 * Input parameters for recording an audit log event.
 */
export interface RecordAuditInput {
  /** The verified server-authenticated user ID performing the action */
  actorUserId: string;
  /** The controlled action identifier */
  action: AuditAction;
  /** The controlled entity type affected */
  entityType: AuditEntityType;
  /** The concrete entity ID affected, if applicable */
  entityId?: string | null;
  /** The organization context (NGO ID), or null for platform-wide operations */
  organizationId?: string | null;
  /** Structured, intentional metadata */
  metadata?: AuditMetadata;
  /**
   * If true, failure to record the audit log will throw an error instead of
   * logging to server stderr. Defaults to false.
   */
  strict?: boolean;
}

/**
 * Clean domain representation of an audit record.
 */
export interface AuditActorInfo {
  id: string;
  fullName: string | null;
  email: string | null;
  role: string | null;
}

export interface AuditOrgInfo {
  id: string;
  name: string;
}

export interface AuditLogEntry {
  id: string;
  actorUserId: string;
  actor?: AuditActorInfo | null;
  organizationId: string | null;
  organization?: AuditOrgInfo | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Json;
  createdAt: string;
}

export interface GetAuditLogsOptions {
  limit?: number;
  offset?: number;
  action?: AuditAction;
  entityType?: AuditEntityType;
  entityId?: string;
  actorUserId?: string;
  search?: string;
}

export interface AuditLogStats {
  total: number;
  authCount: number;
  ngoCount: number;
  driveCount: number;
  donationCount: number;
}
