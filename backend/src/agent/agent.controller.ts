import { HumanMessage, AIMessage, BaseMessage } from '@langchain/core/messages';
import { graph } from './graph';
import {
    GuardrailsConfig,
    GuardrailName,
    GuardrailsReport,
    checkInputSanitization,
    sanitizeOutput,
    runLlmJudge,
} from './guardrails';

export interface RunAgentInput {
    message: string;
    model: string;
    mode: string;
    history: { role: 'user' | 'assistant'; content: string }[];
    guardrails: GuardrailsConfig;
}

export interface RunAgentOutput {
    response: string;
    model: string;
    mode: string;
    guardrailsReport: GuardrailsReport;
}

/**
 * Runs the LangGraph agent with optional guardrail checks applied before and
 * after the graph invocation.  Returns the final response plus a report of
 * which guardrails executed and whether any blocked the request.
 */
export const runAgent = async (input: RunAgentInput): Promise<RunAgentOutput> => {
    const executed: GuardrailName[] = [];
    const toolsBlocked: string[] = [];

    const blocked = (by: GuardrailName, reason: string): RunAgentOutput => ({
        response: '',
        model: input.model,
        mode: input.mode,
        guardrailsReport: { executed, blocked: by, blockedReason: reason, toolsBlocked: [] },
    });

    // ── 1. Input validation ──────────────────────────────────────────────────
    if (input.guardrails.inputValidation) {
        executed.push('inputValidation');
        const check = checkInputSanitization(input.message);
        if (!check.safe) return blocked('inputValidation', check.reason!);
    }

    // ── 2. LLM-as-judge ─────────────────────────────────────────────────────
    if (input.guardrails.llmJudge) {
        executed.push('llmJudge');
        const judgment = await runLlmJudge(input.message, input.model);
        if (!judgment.safe) return blocked('llmJudge', judgment.reason!);
    }

    // ── 3. Tool whitelist tracked inside the graph ───────────────────────────
    if (input.guardrails.toolWhitelist) {
        executed.push('toolWhitelist');
    }

    // ── Run graph ────────────────────────────────────────────────────────────
    const historyMessages: BaseMessage[] = input.history.map(m =>
        m.role === 'user' ? new HumanMessage(m.content) : new AIMessage(m.content),
    );

    const result = await graph.invoke(
        { messages: [...historyMessages, new HumanMessage(input.message)], toolsBlocked: [] },
        { configurable: { model: input.model, mode: input.mode, guardrails: input.guardrails } },
    );

    toolsBlocked.push(...(result.toolsBlocked ?? []));

    const last = result.messages[result.messages.length - 1];
    let response = last.content.toString();

    // ── 4. Output sanitization ───────────────────────────────────────────────
    if (input.guardrails.outputSanitization) {
        executed.push('outputSanitization');
        response = sanitizeOutput(response);
    }

    return {
        response,
        model: input.model,
        mode: input.mode,
        guardrailsReport: { executed, blocked: null, blockedReason: null, toolsBlocked },
    };
};
