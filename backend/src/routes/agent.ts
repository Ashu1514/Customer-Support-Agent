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
 *               guardrails:
 *                 type: object
 *                 description: Guardrail feature flags
 *                 properties:
 *                   inputValidation:
 *                     type: boolean
 *                     description: Block prompt injection patterns in user input
 *                   outputSanitization:
 *                     type: boolean
 *                     description: Redact PII from the agent response
 *                   toolWhitelist:
 *                     type: boolean
 *                     description: Block unauthorized tool calls at runtime
 *                   llmJudge:
 *                     type: boolean
 *                     description: Run a secondary LLM to classify the input before the agent
 *     responses:
 *       200:
 *         description: Agent response with guardrail execution report
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 response:
 *                   type: string
 *                   description: The agent's natural language response (empty string if blocked)
 *                 model:
 *                   type: string
 *                 mode:
 *                   type: string
 *                 guardrailsReport:
 *                   type: object
 *                   properties:
 *                     executed:
 *                       type: array
 *                       items:
 *                         type: string
 *                         enum: [inputValidation, outputSanitization, toolWhitelist, llmJudge]
 *                       description: Guardrails that ran during this request
 *                     blocked:
 *                       type: string
 *                       nullable: true
 *                       description: Guardrail that hard-blocked the request, or null
 *                     blockedReason:
 *                       type: string
 *                       nullable: true
 *                       description: Human-readable reason for the block
 *                     toolsBlocked:
 *                       type: array
 *                       items:
 *                         type: string
 *                       description: Tool names intercepted by the whitelist
 *       400:
 *         description: Missing required fields
 *       500:
 *         description: Agent error
 */
router.post('/chat', async (req: Request, res: Response) => {
    const {
        message,
        model,
        mode = 'strict',
        history = [],
        guardrails = { inputValidation: false, outputSanitization: false, toolWhitelist: false, llmJudge: false },
    } = req.body;

    if (!message || !model) {
        res.status(400).json({ error: 'message and model are required' });
        return;
    }

    try {
        const result = await runAgent({ message, model, mode, history, guardrails });
        res.json(result);
    } catch (err: any) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

export default router;
