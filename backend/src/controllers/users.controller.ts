import db from '../db/index';
import { User } from '../types/index';

/**
 * Retrieves all users ordered by creation date descending.
 * @returns Array of all users.
 */
export const getAllUsers = async (): Promise<User[]> => {
  return db.prepare('SELECT * FROM users ORDER BY created_at DESC').all() as User[];
};

/**
 * Retrieves a single user by their ID.
 * @param id - The user's numeric ID.
 * @returns The matching user record.
 * @throws {Error} If no user with the given ID exists.
 */
export const getUserById = async (id: number): Promise<User> => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User | undefined;
  if (!user) throw new Error('User not found');
  return user;
};

/**
 * Creates a new user.
 * @param data - The user fields to insert.
 * @returns The newly created user record.
 */
export const createUser = async (data: {
  name: string;
  email: string;
  phone: string;
  address: string;
}): Promise<User> => {
  const result = db
    .prepare('INSERT INTO users (name, email, phone, address) VALUES (?, ?, ?, ?)')
    .run(data.name, data.email, data.phone, data.address);
  return db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid) as User;
};

/**
 * Updates an existing user's details.
 * @param id - The user's numeric ID.
 * @param data - The fields to update.
 * @returns The updated user record.
 * @throws {Error} If no user with the given ID exists.
 */
export const updateUser = async (
  id: number,
  data: { name: string; email: string; phone: string; address: string }
): Promise<User> => {
  const result = db
    .prepare('UPDATE users SET name=?, email=?, phone=?, address=? WHERE id=?')
    .run(data.name, data.email, data.phone, data.address, id);
  if (result.changes === 0) throw new Error('User not found');
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User;
};

/**
 * Deletes a user by ID.
 * @param id - The user's numeric ID.
 * @returns Success confirmation.
 * @throws {Error} If no user with the given ID exists.
 */
export const deleteUser = async (id: number): Promise<{ success: boolean }> => {
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(id);
  if (result.changes === 0) throw new Error('User not found');
  return { success: true };
};
