import { useEffect, useState } from 'react';
import { Activity, ArrowDown, ArrowUp, Play } from 'lucide-react';
import { SpeedTestRun } from '../types/network';
import { runRealSpeedTest } from '../services/networkScanner';

interface SpeedTestViewProps {
  runs: SpeedTestRun[];
  onAddRun: (run: SpeedTestRun) => void;
}

const CIRCUMFERENCE = 477.5;

export function SpeedTestView({ runs, onAddRun }: SpeedTestViewProps) {
  const latest = runs[0];
  const [testing, setTesting] = useState(false);
  const [phaseLabel, setPhaseLabel] = useState('Ready for Live Diagnostics');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [displayDownload, setDisplayDownload] = useState(
    latest ? latest.downloadMbps : 0
  );
  const [displayUpload, setDisplayUpload] = useState(
    latest ? latest.uploadMbps : 0
  );
  const [displayPing, setDisplayPing] = useState<number | null>(
    latest ? latest.pingMs : null
  );
  const [displayJitter, setDisplayJitter] = useState<number | null>(
    latest ? latest.jitterMs : null
  );

  useEffect(() => {
    if (!testing && latest) {
      setDisplayDownload(latest.downloadMbps);
      setDisplayUpload(latest.uploadMbps);
      setDisplayPing(latest.pingMs);
      setDisplayJitter(latest.jitterMs);
    }
  }, [latest, testing]);

  const gaugePct =
    displayDownload > 0 ? Math.min(1, Math.max(0.05, displayDownload / 320)) : 0;
  const strokeOffset = (CIRCUMFERENCE * (1 - gaugePct)).toFixed(1);

  const handleStartTest = async () => {
    if (testing) return;
    setTesting(true);
    setErrorMsg(null);
    setDisplayDownload(0);
    setDisplayUpload(0);

    try {
      const result = await runRealSpeedTest((progress) => {
        setPhaseLabel(progress.label);
        if (typeof progress.pingMs === 'number') setDisplayPing(progress.pingMs);
        if (typeof progress.jitterMs === 'number')
          setDisplayJitter(progress.jitterMs);
        if (typeof progress.downloadMbps === 'number')
          setDisplayDownload(progress.downloadMbps);
        if (typeof progress.uploadMbps === 'number')
          setDisplayUpload(progress.uploadMbps);
      });
      onAddRun(result);
    } catch (err) {
      setPhaseLabel('Measurement Failed');
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to complete speed test.'
      );
    } finally {
      setTesting(false);
    }
  };

  const serverHost =
    typeof window !== 'undefined' && window.location.host
      ? window.location.host
      : 'Local Server';

  return (
    <div className="flex flex-col gap-5">
      {/* Gauge & Control Card */}
      <section
        aria-label="Speed Test Runner"
        className="bg-[#17233B] border border-[#263656] rounded-xl p-6 lg:p-8 flex flex-col lg:flex-row items-center justify-between gap-8"
      >
        <div className="flex flex-col sm:flex-row items-center gap-8">
          <div className="relative w-48 h-48 flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 180 180"
              className="w-48 h-48 -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="90"
                cy="90"
                r="76"
                fill="none"
                stroke="#111A2E"
                strokeWidth="14"
              />
              <circle
                cx="90"
                cy="90"
                r="76"
                fill="none"
                stroke="#32D6FF"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-200"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-3xl font-bold text-[#F4F7FB] tabular-nums">
                {displayDownload.toFixed(1)}
              </span>
              <span className="text-xs font-semibold text-[#98A7BD]">Mbps</span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 text-center sm:text-left">
            <span className="inline-flex items-center self-center sm:self-start px-2.5 py-1 rounded-full bg-[#0F3147] text-[#32D6FF] text-xs font-semibold">
              {phaseLabel}
            </span>
            <h2 className="text-lg font-semibold text-[#F4F7FB]">
              Live HTTP Link Throughput Test
            </h2>
            <p className="text-sm text-[#98A7BD] max-w-md">
              Measures actual download speed, upload throughput, HTTP ping, and
              jitter between your browser and the active WiFiWatch server.
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-1 font-mono text-xs text-[#98A7BD]">
              <span>Endpoint: {serverHost}</span>
              <span>Payload: 3 MB DL / 2 MB UL</span>
            </div>
            {errorMsg && (
              <p className="text-xs text-[#FF5C70] font-medium">{errorMsg}</p>
            )}
          </div>
        </div>

        <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
          <button
            type="button"
            disabled={testing}
            onClick={() => void handleStartTest()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#32D6FF] hover:bg-[#1EC2EB] disabled:opacity-70 text-[#0B1220] text-sm font-semibold transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>{testing ? 'Measuring...' : 'Start Speed Test'}</span>
          </button>
          <span className="font-mono text-xs text-[#98A7BD] tabular-nums">
            Last tested: {latest ? latest.timestamp : 'Not yet run'}
          </span>
        </div>
      </section>

      {/* Three Metric Cards */}
      <section
        aria-label="Latest Speed Metrics"
        className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch"
      >
        <article className="bg-[#17233B] border border-[#263656] rounded-xl p-5 flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#98A7BD]">
              Download Speed
            </h2>
            <span className="w-9 h-9 rounded-lg bg-[#0F3147] text-[#32D6FF] flex items-center justify-center">
              <ArrowDown className="w-4 h-4" aria-hidden="true" />
            </span>
          </header>
          <div>
            <p className="text-3xl font-bold text-[#32D6FF] tabular-nums">
              {displayDownload.toFixed(1)}{' '}
              <span className="text-sm font-semibold text-[#98A7BD]">Mbps</span>
            </p>
            <p className="text-xs text-[#98A7BD] mt-1">
              Measured 3 MB binary transfer
            </p>
          </div>
        </article>

        <article className="bg-[#17233B] border border-[#263656] rounded-xl p-5 flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#98A7BD]">
              Upload Speed
            </h2>
            <span className="w-9 h-9 rounded-lg bg-[#103229] text-[#35D07F] flex items-center justify-center">
              <ArrowUp className="w-4 h-4" aria-hidden="true" />
            </span>
          </header>
          <div>
            <p className="text-3xl font-bold text-[#35D07F] tabular-nums">
              {displayUpload.toFixed(1)}{' '}
              <span className="text-sm font-semibold text-[#98A7BD]">Mbps</span>
            </p>
            <p className="text-xs text-[#98A7BD] mt-1">
              Measured 2 MB upstream transfer
            </p>
          </div>
        </article>

        <article className="bg-[#17233B] border border-[#263656] rounded-xl p-5 flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#98A7BD]">
              HTTP Round-Trip Latency
            </h2>
            <span className="w-9 h-9 rounded-lg bg-[#332818] text-[#F7B84B] flex items-center justify-center">
              <Activity className="w-4 h-4" aria-hidden="true" />
            </span>
          </header>
          <div>
            <p className="text-3xl font-bold text-[#F7B84B] tabular-nums">
              {displayPing !== null ? displayPing : '—'}{' '}
              <span className="text-sm font-semibold text-[#98A7BD]">ms</span>
            </p>
            <p className="text-xs text-[#98A7BD] mt-1">
              Jitter: {displayJitter !== null ? `${displayJitter} ms` : '—'}
            </p>
          </div>
        </article>
      </section>

      {/* Recent Speed Tests Table */}
      <section
        aria-label="Recent Speed Tests"
        className="bg-[#17233B] border border-[#263656] rounded-xl overflow-hidden"
      >
        <div className="p-5 border-b border-[#263656] flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-[#F4F7FB]">
            Recent Speed Tests
          </h2>
          <span className="text-xs text-[#98A7BD]">
            {runs.length} recorded {runs.length === 1 ? 'run' : 'runs'}
          </span>
        </div>

        {runs.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#98A7BD]">
            No speed tests measured yet. Click Start Speed Test to benchmark
            your live connection.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#263656] bg-[#111A2E]">
                  <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                    Timestamp
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                    Test Server
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                    Download
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                    Upload
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                    Ping
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                    Quality
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263656]">
                {runs.map((run) => (
                  <tr
                    key={run.id}
                    className="hover:bg-[#1E2D4A] transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono text-xs text-[#98A7BD] tabular-nums whitespace-nowrap">
                      {run.timestamp}
                    </td>
                    <td className="px-4 py-3.5 text-sm text-[#F4F7FB] whitespace-nowrap">
                      {run.server}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#32D6FF] tabular-nums whitespace-nowrap">
                      {run.downloadMbps.toFixed(1)} Mbps
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#35D07F] tabular-nums whitespace-nowrap">
                      {run.uploadMbps.toFixed(1)} Mbps
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#F4F7FB] tabular-nums whitespace-nowrap">
                      {run.pingMs} ms
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          run.quality === 'Optimal'
                            ? 'bg-[#103229] text-[#35D07F]'
                            : 'bg-[#332818] text-[#F7B84B]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            run.quality === 'Optimal'
                              ? 'bg-[#35D07F]'
                              : 'bg-[#F7B84B]'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{run.quality}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
