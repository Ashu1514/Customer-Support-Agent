import { Router, Request, Response } from 'express';
import { getAllTickets, getTicketById, createTicket, updateTicketStatus } from '../controllers/tickets.controller';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Tickets
 *   description: Customer support ticket management
 */

/**
 * @swagger
 * /tickets:
 *   get:
 *     summary: Get all support tickets with user and order info
 *     tags: [Tickets]
 *     responses:
 *       200:
 *         description: List of all support tickets
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Ticket'
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const tickets = await getAllTickets();
    res.json(tickets);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * @swagger
 * /tickets/{id}:
 *   get:
 *     summary: Get a support ticket by ID
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Ticket found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Ticket'
 *       404:
 *         description: Ticket not found
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const ticket = await getTicketById(Number(req.params.id));
    res.json(ticket);
  } catch (err: any) {
    const status = err.message === 'Ticket not found' ? 404 : 500;
    res.status(status).json({ error: err.message });
  }
});

/**
 * @swagger
 * /tickets:
 *   post:
 *     summary: Create a new support ticket
 *     tags: [Tickets]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TicketInput'
 *     responses:
 *       201:
 *         description: Ticket created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Ticket'
 *       400:
 *         description: Invalid input or user not found
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const ticket = await createTicket(req.body);
    res.status(201).json(ticket);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * @swagger
 * /tickets/{id}:
 *   put:
 *     summary: Update ticket status
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [open, in-progress, resolved, closed]
 *     responses:
 *       200:
 *         description: Ticket status updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Ticket'
 *       404:
 *         description: Ticket not found
 */
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const ticket = await updateTicketStatus(Number(req.params.id), req.body.status);
    res.json(ticket);
  } catch (err: any) {
    const status = err.message === 'Ticket not found' ? 404 : 400;
    res.status(status).json({ error: err.message });
  }
});

export default router;
