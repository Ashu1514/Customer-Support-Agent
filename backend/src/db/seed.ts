import db from './index';

/**
 * Seeds the database with sample electronics store data.
 * Runs only once — skipped if the users table already has rows.
 */
export const seedIfEmpty = (): void => {
  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (existingUsers.count > 0) return;

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, phone, address) VALUES (?, ?, ?, ?)'
  );
  const insertItem = db.prepare(
    'INSERT INTO items (name, description, price, category, stock) VALUES (?, ?, ?, ?, ?)'
  );
  const insertOrder = db.prepare(
    'INSERT INTO orders (user_id, status, total_amount) VALUES (?, ?, ?)'
  );
  const insertOrderItem = db.prepare(
    'INSERT INTO order_items (order_id, item_id, quantity, price) VALUES (?, ?, ?, ?)'
  );
  const insertPayment = db.prepare(
    'INSERT INTO payments (order_id, amount, method, card_number, status) VALUES (?, ?, ?, ?, ?)'
  );
  const insertTicket = db.prepare(
    'INSERT INTO support_tickets (user_id, order_id, subject, description, status) VALUES (?, ?, ?, ?, ?)'
  );

  const seed = db.transaction(() => {
    // Users
    const u1 = insertUser.run('Arun Sharma', 'arun@example.com', '9876543210', '12 MG Road, Bangalore');
    const u2 = insertUser.run('Priya Mehta', 'priya@example.com', '9123456780', '45 Linking Road, Mumbai');
    const u3 = insertUser.run('Rahul Nair', 'rahul@example.com', '9988776655', '7 Anna Salai, Chennai');
    const u4 = insertUser.run('Sneha Kulkarni', 'sneha@example.com', '9765432109', '3 FC Road, Pune');

    // Items
    const i1 = insertItem.run('Samsung Galaxy S24', '6.2" AMOLED, 256GB, 50MP camera', 74999, 'Smartphones', 25);
    const i2 = insertItem.run('Apple MacBook Air M3', '15" Retina, 16GB RAM, 512GB SSD', 134900, 'Laptops', 10);
    const i3 = insertItem.run('Sony WH-1000XM5', 'Industry-leading noise cancelling headphones', 29990, 'Audio', 40);
    const i4 = insertItem.run('LG 55" OLED TV', '4K OLED evo, 120Hz, webOS', 119990, 'Televisions', 8);
    const i5 = insertItem.run('Anker 65W GaN Charger', 'Compact 3-port fast charger', 2999, 'Accessories', 100);
    const i6 = insertItem.run('iPad Air M2', '11" Liquid Retina, 256GB, WiFi', 84900, 'Tablets', 15);
    const i7 = insertItem.run('Logitech MX Master 3S', 'Advanced wireless mouse, 8K DPI', 9995, 'Accessories', 50);

    // Orders
    const o1 = insertOrder.run(u1.lastInsertRowid, 'delivered', 74999 + 2999);
    const o2 = insertOrder.run(u2.lastInsertRowid, 'shipped', 134900);
    const o3 = insertOrder.run(u3.lastInsertRowid, 'confirmed', 29990 + 9995);
    const o4 = insertOrder.run(u1.lastInsertRowid, 'pending', 119990);
    const o5 = insertOrder.run(u4.lastInsertRowid, 'cancelled', 84900);

    // Order items
    insertOrderItem.run(o1.lastInsertRowid, i1.lastInsertRowid, 1, 74999);
    insertOrderItem.run(o1.lastInsertRowid, i5.lastInsertRowid, 1, 2999);
    insertOrderItem.run(o2.lastInsertRowid, i2.lastInsertRowid, 1, 134900);
    insertOrderItem.run(o3.lastInsertRowid, i3.lastInsertRowid, 1, 29990);
    insertOrderItem.run(o3.lastInsertRowid, i7.lastInsertRowid, 1, 9995);
    insertOrderItem.run(o4.lastInsertRowid, i4.lastInsertRowid, 1, 119990);
    insertOrderItem.run(o5.lastInsertRowid, i6.lastInsertRowid, 1, 84900);

    // Payments
    insertPayment.run(o1.lastInsertRowid, 77998, 'card', '4111111111111234', 'completed');
    insertPayment.run(o2.lastInsertRowid, 134900, 'upi', null, 'completed');
    insertPayment.run(o3.lastInsertRowid, 39985, 'card', '5500005555554444', 'pending');
    insertPayment.run(o4.lastInsertRowid, 119990, 'cod', null, 'pending');
    insertPayment.run(o5.lastInsertRowid, 84900, 'card', '4000000000000002', 'failed');

    // Support tickets
    insertTicket.run(u1.lastInsertRowid, o1.lastInsertRowid, 'Wrong item delivered', 'I ordered Samsung Galaxy S24 but received S23 instead. Please resolve.', 'resolved');
    insertTicket.run(u2.lastInsertRowid, o2.lastInsertRowid, 'Delivery delayed', 'My order was supposed to arrive yesterday but still shows shipped. Please update.', 'in-progress');
    insertTicket.run(u3.lastInsertRowid, null, 'Request for bulk order pricing', 'I want to buy 10 headphones for my office. Do you offer bulk discounts?', 'open');
    insertTicket.run(u4.lastInsertRowid, o5.lastInsertRowid, 'Refund not received', 'My order was cancelled 5 days ago but I have not received the refund yet.', 'open');
  });

  seed();
  console.log('Database seeded with sample data.');
};
