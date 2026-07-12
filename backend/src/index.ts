import { loadEnvFile } from 'node:process';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

import { seedIfEmpty } from './db/seed';
import usersRouter from './routes/users';
import itemsRouter from './routes/items';
import ordersRouter from './routes/orders';
import paymentsRouter from './routes/payments';
import ticketsRouter from './routes/tickets';
import agentRouter from './routes/agent';

loadEnvFile('./.env')

const app = express();

app.use(cors());
app.use(express.json());

// ── Swagger setup ──────────────────────────────────────────────────────────────

const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Electronics Shop API',
      version: '1.0.0',
      description: 'REST API for the electronics shop backend. Powers the admin dashboard and customer support page.',
    },
    servers: [{ url: 'http://localhost:3001/api' }],
    components: {
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string' },
            address: { type: 'string' },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        UserInput: {
          type: 'object',
          required: ['name', 'email'],
          properties: {
            name: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string' },
            address: { type: 'string' },
          },
        },
        Item: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            description: { type: 'string' },
            price: { type: 'number' },
            category: { type: 'string' },
            stock: { type: 'integer' },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        ItemInput: {
          type: 'object',
          required: ['name', 'price'],
          properties: {
            name: { type: 'string' },
            description: { type: 'string' },
            price: { type: 'number' },
            category: { type: 'string' },
            stock: { type: 'integer' },
          },
        },
        OrderWithDetails: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            user_id: { type: 'integer' },
            user_name: { type: 'string' },
            status: { type: 'string', enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] },
            total_amount: { type: 'number' },
            created_at: { type: 'string', format: 'date-time' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'integer' },
                  item_id: { type: 'integer' },
                  item_name: { type: 'string' },
                  quantity: { type: 'integer' },
                  price: { type: 'number' },
                },
              },
            },
          },
        },
        OrderInput: {
          type: 'object',
          required: ['user_id', 'items'],
          properties: {
            user_id: { type: 'integer' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                required: ['item_id', 'quantity'],
                properties: {
                  item_id: { type: 'integer' },
                  quantity: { type: 'integer' },
                },
              },
            },
          },
        },
        Payment: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            order_id: { type: 'integer' },
            amount: { type: 'number' },
            method: { type: 'string', enum: ['card', 'upi', 'cod'] },
            card_number: { type: 'string' },
            status: { type: 'string', enum: ['pending', 'completed', 'failed'] },
            order_status: { type: 'string' },
            order_total: { type: 'number' },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        PaymentInput: {
          type: 'object',
          required: ['order_id', 'amount', 'method'],
          properties: {
            order_id: { type: 'integer' },
            amount: { type: 'number' },
            method: { type: 'string', enum: ['card', 'upi', 'cod'] },
            card_number: { type: 'string' },
          },
        },
        Ticket: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            user_id: { type: 'integer' },
            user_name: { type: 'string' },
            user_email: { type: 'string' },
            order_id: { type: 'integer', nullable: true },
            order_status: { type: 'string', nullable: true },
            subject: { type: 'string' },
            description: { type: 'string' },
            status: { type: 'string', enum: ['open', 'in-progress', 'resolved', 'closed'] },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        TicketInput: {
          type: 'object',
          required: ['user_id', 'subject', 'description'],
          properties: {
            user_id: { type: 'integer' },
            order_id: { type: 'integer', nullable: true },
            subject: { type: 'string' },
            description: { type: 'string' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  },
  apis: ['./src/routes/*.ts'],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ── Routes ────────────────────────────────────────────────────────────────────

app.use('/api/users',    usersRouter);
app.use('/api/items',    itemsRouter);
app.use('/api/orders',   ordersRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/tickets',  ticketsRouter);
app.use('/api/agent',    agentRouter);

// ── Global error handler ──────────────────────────────────────────────────────

app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// ── Startup ───────────────────────────────────────────────────────────────────

seedIfEmpty();
app.listen(3001, () => {
  console.log('Backend running on http://localhost:3001');
  console.log('Swagger docs at  http://localhost:3001/api-docs');
});
