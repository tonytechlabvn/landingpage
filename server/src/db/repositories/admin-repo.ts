import { eq, sql } from 'drizzle-orm';
import { db } from '../client.js';
import { adminUsers, type AdminUser, type NewAdminUser } from '../schema/admin-users.js';

// Repository for admin_users — single-admin v1.
export const adminRepo = {
  async findByUsername(username: string): Promise<AdminUser | undefined> {
    const rows = await db.select().from(adminUsers).where(eq(adminUsers.username, username)).limit(1);
    return rows[0];
  },

  async findById(id: string): Promise<AdminUser | undefined> {
    const rows = await db.select().from(adminUsers).where(eq(adminUsers.id, id)).limit(1);
    return rows[0];
  },

  // Bootstrap-only insert. Returns true if a row was inserted, false if
  // the username already exists (do NOT overwrite a rotated hash —
  // Red Team #7).
  async insertIfMissing(row: NewAdminUser): Promise<boolean> {
    const result = await db
      .insert(adminUsers)
      .values(row)
      .onConflictDoNothing({ target: adminUsers.username })
      .returning({ id: adminUsers.id });
    return result.length > 0;
  },

  async updatePassword(id: string, passwordHash: string): Promise<void> {
    await db
      .update(adminUsers)
      .set({
        passwordHash,
        passwordVersion: sql`${adminUsers.passwordVersion} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(adminUsers.id, id));
  },

  async touchLastLogin(id: string): Promise<void> {
    await db.update(adminUsers).set({ lastLoginAt: new Date() }).where(eq(adminUsers.id, id));
  },
};
