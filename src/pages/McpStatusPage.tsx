import { useEffect, useState } from 'react';
import { Play, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { EvalSuiteReport, McpToolDescriptor, McpToolLogEntry } from '../../shared/types';

export function McpStatusPage() {
  const { user, navigate, lastEvalReport, setLastEvalReport, notify } = useApp();
  const [tools, setTools] = useState<McpToolDescriptor[]>([]);
  const [activity, setActivity] = useState<McpToolLogEntry[]>([]);
  const [loadingMcp, setLoadingMcp] = useState(false);
  const [runningEval, setRunningEval] = useState(false);
  const [evalReport, setEvalReport] = useState<EvalSuiteReport | null>(lastEvalReport);

  const loadMcp = async () => {
    if (!user) return;
    setLoadingMcp(true);
    try {
      const res = await api.getMcpStatus();
      setTools(res.tools);
      setActivity(res.activity);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to discover MCP tools.', 'error');
    } finally {
      setLoadingMcp(false);
    }
  };

  useEffect(() => {
    if (user) void loadMcp();
  }, [user]);

  const handleRunEval = async () => {
    setRunningEval(true);
    try {
      const report = await api.runEvalSuite();
      setEvalReport(report);
      setLastEvalReport(report);
      notify(`Evaluation complete: ${report.passed}/${report.total} passed (${report.successRate}%).`, report.failed === 0 ? 'success' : 'info');
      if (user) void loadMcp();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Evaluation suite failed to execute.', 'error');
    } finally {
      setRunningEval(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DCE2DD] pb-6">
        <div>
          <p className="text-xs text-[#66736D]">Official TypeScript MCP SDK · Streamable HTTP Transport</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141A18] mt-1">
            MCP status & evaluation suite
          </h1>
          <p className="text-sm text-[#4D5853] mt-1.5">
            Endpoint: <code className="font-mono text-xs bg-[#EFF2EE] px-1.5 py-0.5 rounded">POST /mcp</code> · Authenticated Bearer sessions · Exactly 8 exposed tools.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {user && (
            <button
              type="button"
              disabled={loadingMcp}
              onClick={() => void loadMcp()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-white border border-[#DCE2DD] hover:border-[#1B4D3E] rounded-lg cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingMcp ? 'animate-spin' : ''}`} />
              Refresh discovery
            </button>
          )}
          <button
            type="button"
            disabled={runningEval}
            onClick={() => void handleRunEval()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-lg cursor-pointer disabled:opacity-60"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            {runningEval ? 'Running 28 scenarios...' : 'Run 28 evaluation scenarios'}
          </button>
        </div>
      </div>

      {/* Live MCP Tool Discovery */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-[#141A18]">
            Registered MCP tools ({tools.length || 8})
          </h2>
          {!user && (
            <button
              type="button"
              onClick={() => navigate('/auth')}
              className="text-xs font-semibold text-[#1B4D3E] hover:underline cursor-pointer"
            >
              Sign in for live discovery & personal tool logs
            </button>
          )}
        </div>

        {!user ? (
          <div className="bg-white border border-[#DCE2DD] rounded-xl p-6 text-sm text-[#4D5853]">
            Live <code className="font-mono text-xs">listTools()</code> discovery against{' '}
            <code className="font-mono text-xs">/mcp</code> requires authentication. Sign in with a demo account or run the evaluation suite above (which mints isolated tokens automatically via{' '}
            <code className="font-mono text-xs">POST /api/eval/token</code>).
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tools.map((tool) => (
              <details key={tool.name} className="bg-white border border-[#DCE2DD] rounded-xl p-4">
                <summary className="cursor-pointer list-none">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-[#141A18]">{tool.name}</span>
                    <span className="text-[11px] text-[#1B4D3E]">View schema</span>
                  </div>
                  <p className="text-xs text-[#4D5853] mt-1.5 leading-relaxed">{tool.description}</p>
                </summary>
                <pre className="mt-3 p-3 rounded-lg bg-[#EFF2EE] text-[11px] font-mono overflow-x-auto text-[#141A18]">
                  {JSON.stringify(tool.inputSchema, null, 2)}
                </pre>
              </details>
            ))}
          </div>
        )}
      </section>

      {/* Automated Evaluation Suite Results */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#141A18]">
          Automated evaluation results
        </h2>

        {!evalReport ? (
          <div className="bg-white border border-[#DCE2DD] rounded-xl p-8 text-center">
            <p className="text-sm text-[#4D5853]">
              Click “Run 28 evaluation scenarios” to execute live end-to-end checks across discovery, dietary/allergen safety, cart pricing, confirmation enforcement, closed restaurants, duplicate prevention, cross-user isolation, prompt injection, and real MCP tool discovery/invocation.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white border border-[#DCE2DD] rounded-xl p-4">
                <p className="text-xs text-[#66736D]">Passed</p>
                <p className="font-display text-2xl font-semibold text-[#1B4D3E] tabular-nums">{evalReport.passed}</p>
              </div>
              <div className="bg-white border border-[#DCE2DD] rounded-xl p-4">
                <p className="text-xs text-[#66736D]">Failed</p>
                <p className={`font-display text-2xl font-semibold tabular-nums ${evalReport.failed > 0 ? 'text-[#9F2A2A]' : 'text-[#141A18]'}`}>
                  {evalReport.failed}
                </p>
              </div>
              <div className="bg-white border border-[#DCE2DD] rounded-xl p-4">
                <p className="text-xs text-[#66736D]">Success rate</p>
                <p className="font-display text-2xl font-semibold text-[#141A18] tabular-nums">{evalReport.successRate}%</p>
              </div>
              <div className="bg-white border border-[#DCE2DD] rounded-xl p-4">
                <p className="text-xs text-[#66736D]">Duration</p>
                <p className="font-display text-2xl font-semibold text-[#141A18] tabular-nums">{evalReport.durationMs} ms</p>
              </div>
            </div>

            <div className="bg-white border border-[#DCE2DD] rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="border-b border-[#DCE2DD] bg-[#F7F8F5] text-[#4D5853]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">ID</th>
                    <th className="py-2.5 px-4 font-semibold">Category</th>
                    <th className="py-2.5 px-4 font-semibold">Scenario</th>
                    <th className="py-2.5 px-4 font-semibold">Result</th>
                    <th className="py-2.5 px-4 font-semibold">Actual</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFEC]">
                  {evalReport.scenarios.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 px-4 font-mono text-[#66736D] whitespace-nowrap">{s.id}</td>
                      <td className="py-2.5 px-4 text-[#4D5853] whitespace-nowrap">{s.category}</td>
                      <td className="py-2.5 px-4 text-[#141A18] font-medium">{s.name}</td>
                      <td className={`py-2.5 px-4 font-semibold whitespace-nowrap ${s.status === 'passed' ? 'text-[#1B4D3E]' : 'text-[#9F2A2A]'}`}>
                        {s.status}
                      </td>
                      <td className="py-2.5 px-4 text-[#4D5853] max-w-[240px] truncate" title={s.actual}>
                        {s.actual}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right text-[#66736D] tabular-nums whitespace-nowrap">
                        {s.durationMs} ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-[#EFF2EE] rounded-xl p-5 text-xs text-[#4D5853] space-y-1.5">
              <p className="font-semibold text-[#141A18]">Known limitations</p>
              {evalReport.limitations.map((lim, i) => (
                <p key={i}>• {lim}</p>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Personal Tool Activity Audit Log */}
      {user && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#141A18]">
            Your MCP tool activity ({activity.length})
          </h2>
          <div className="bg-white border border-[#DCE2DD] rounded-xl overflow-x-auto">
            {activity.length === 0 ? (
              <p className="p-6 text-sm text-[#4D5853]">No invocations recorded for this account yet.</p>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead className="border-b border-[#DCE2DD] bg-[#F7F8F5] text-[#4D5853]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Tool</th>
                    <th className="py-2.5 px-4 font-semibold">Source</th>
                    <th className="py-2.5 px-4 font-semibold">Arguments</th>
                    <th className="py-2.5 px-4 font-semibold">Status</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFEC]">
                  {activity.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 px-4 font-mono font-medium text-[#141A18] whitespace-nowrap">{log.toolName}</td>
                      <td className="py-2.5 px-4 text-[#4D5853] whitespace-nowrap">{log.source}</td>
                      <td className="py-2.5 px-4 font-mono text-[#66736D] max-w-[300px] truncate">{log.argsSummary}</td>
                      <td className={`py-2.5 px-4 font-semibold whitespace-nowrap ${
                        log.status === 'ok' ? 'text-[#1B4D3E]' : log.status === 'blocked' ? 'text-[#A65213]' : 'text-[#9F2A2A]'
                      }`}>
                        {log.status}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right text-[#66736D] tabular-nums whitespace-nowrap">
                        {log.latencyMs} ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
