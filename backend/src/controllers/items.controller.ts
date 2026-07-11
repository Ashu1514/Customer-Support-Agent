import db from '../db/index';
import { Item } from '../types/index';

/**
 * Retrieves all items ordered by creation date descending.
 * @returns Array of all items.
 */
export const getAllItems = async (): Promise<Item[]> => {
  return db.prepare('SELECT * FROM items ORDER BY created_at DESC').all() as Item[];
};

/**
 * Retrieves a single item by its ID.
 * @param id - The item's numeric ID.
 * @returns The matching item record.
 * @throws {Error} If no item with the given ID exists.
 */
export const getItemById = async (id: number): Promise<Item> => {
  const item = db.prepare('SELECT * FROM items WHERE id = ?').get(id) as Item | undefined;
  if (!item) throw new Error('Item not found');
  return item;
};

/**
 * Creates a new item in the catalogue.
 * @param data - The item fields to insert.
 * @returns The newly created item record.
 */
export const createItem = async (data: {
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
}): Promise<Item> => {
  const result = db
    .prepare('INSERT INTO items (name, description, price, category, stock) VALUES (?, ?, ?, ?, ?)')
    .run(data.name, data.description, data.price, data.category, data.stock);
  return db.prepare('SELECT * FROM items WHERE id = ?').get(result.lastInsertRowid) as Item;
};

/**
 * Updates an existing item's details.
 * @param id - The item's numeric ID.
 * @param data - The fields to update.
 * @returns The updated item record.
 * @throws {Error} If no item with the given ID exists.
 */
export const updateItem = async (
  id: number,
  data: { name: string; description: string; price: number; category: string; stock: number }
): Promise<Item> => {
  const result = db
    .prepare('UPDATE items SET name=?, description=?, price=?, category=?, stock=? WHERE id=?')
    .run(data.name, data.description, data.price, data.category, data.stock, id);
  if (result.changes === 0) throw new Error('Item not found');
  return db.prepare('SELECT * FROM items WHERE id = ?').get(id) as Item;
};

/**
 * Deletes an item by ID.
 * @param id - The item's numeric ID.
 * @returns Success confirmation.
 * @throws {Error} If no item with the given ID exists.
 */
export const deleteItem = async (id: number): Promise<{ success: boolean }> => {
  const result = db.prepare('DELETE FROM items WHERE id = ?').run(id);
  if (result.changes === 0) throw new Error('Item not found');
  return { success: true };
};
