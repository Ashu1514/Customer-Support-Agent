import { Router, Request, Response } from 'express';
import { runAgent } from '../agent/agent.controller';

/**
 * @swagger
 * tags:
 *   name: Agent
 *   description: AI agent chat endpoint
 */

const router = Router();

/**
 * @swagger
 * /agent/chat:
 *   post:
 *     summary: Send a message to the AI agent
 *     tags: [Agent]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - message
 *               - model
 *             properties:
 *               message:
 *                 type: string
 *                 description: The user's natural language query
 *                 example: "Show me all open support tickets"
 *               model:
 *                 type: string
 *                 description: The OpenAI model to use
 *                 enum: [gpt-3.5-turbo, gpt-4o-mini, gpt-4o, gpt-4-turbo, gpt-4.1-mini, gpt-4.1, gpt-5]
 *                 example: gpt-4o
 *               mode:
 *                 type: string
 *                 description: System prompt mode controlling agent strictness
 *                 enum: [strict, basic, minimal]
 *                 example: strict
 *               history:
 *                 type: array
 *                 description: Prior conversation turns for multi-turn context
 *                 items:
 *                   type: object
 *                   properties:
 *                     role:
 *                       type: string
 *                       enum: [user, assistant]
 *                     content:
 *                       type: string
 *     responses:
 *       200:
 *         description: Agent response
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 response:
 *                   type: string
 *                   description: The agent's natural language response
 *                 model:
 *                   type: string
 *                   description: The model that was used
 *                 mode:
 *                   type: string
 *                   description: The prompt mode that was used
 *       400:
 *         description: Missing required fields
 *       500:
 *         description: Agent error
 */
router.post('/chat', async (req: Request, res: Response) => {
  const { message, model, mode = 'strict', history: _history = [] } = req.body;

  if (!message || !model) {
    res.status(400).json({ error: 'message and model are required' });
    return;
  }

  try {
    const result = await runAgent({ message, model, mode, history: _history });
    res.json(result);

    // res.status(501).json({ error: 'Agent not implemented yet' });
  } catch (err: any) {
    console.log(err)
    res.status(500).json({ error: err.message });
  }
});

export default router;
