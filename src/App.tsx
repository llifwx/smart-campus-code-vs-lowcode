import { useState, useMemo, useRef } from 'react';
import { DoorOpen, Clock, CalendarX, CalendarCheck, AlertTriangle, Ban, CheckCircle2, Sparkles } from 'lucide-react';
import {
  type Booking,
  type Result,
  checkByDuration,
  minutesToLabel,
  parseStrictInteger,
  isStrictInteger,
  MINUTES_IN_DAY,
  getStartFieldError,
  MAX_DURATION,
} from '@/lib/availability';
import { DEFAULT_BOOKINGS, DEFAULT_CURRENT_TIME, ROOM_NAME } from '@/lib/defaults';
import { DEMO_ADAPTERS, explainAvailability, toExplainInput, type ExplainResponse } from '@/lib/explain';

const copyDefaultBookings = (): Booking[] => DEFAULT_BOOKINGS.map((b) => ({ ...b }));

function App() {
  const [currentTime, setCurrentTime] = useState(DEFAULT_CURRENT_TIME);
  const [blocked, setBlocked] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>(copyDefaultBookings);
  const [startStr, setStartStr] = useState('');
  const [durationStr, setDurationStr] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [explanation, setExplanation] = useState<{ key: string; response: ExplainResponse } | null>(null);
  const [explaining, setExplaining] = useState(false);
  const [demoMode, setDemoMode] = useState<keyof typeof DEMO_ADAPTERS>('mock');

  const parsedStart = Number(startStr);
  const parsedDuration = Number(durationStr);
  const parsedEnd = parsedStart + parsedDuration;

  const startError = getStartFieldError(startStr, parsedStart);
  // Practice #12 contract: start time + duration. Field feedback only; the decision comes from checkByDuration.
  const durationError =
    durationStr === '' ? null
    : isNaN(parsedDuration) ? 'Enter a valid number.'
    : !isStrictInteger(parsedDuration) ? 'Duration must be a whole number of minutes.'
    : parsedDuration <= 0 ? 'Duration must be greater than 0 minutes.'
    : parsedDuration > MAX_DURATION ? `Duration must be at most ${MAX_DURATION} minutes.`
    : null;

  const inputsKey = `${startStr}|${durationStr}|${currentTime}|${blocked}`;
  const lastCheckedKey = useRef('');
  const resultStale = result !== null && lastCheckedKey.current !== inputsKey;

  const livePreview = useMemo(() => {
    if (startStr === '' || durationStr === '') return null;
    return checkByDuration(parsedStart, parsedDuration, currentTime, blocked, bookings);
  }, [startStr, durationStr, parsedStart, parsedDuration, currentTime, blocked, bookings]);

  const handleCheck = () => {
    lastCheckedKey.current = inputsKey;
    setExplanation(null);
    setResult(checkByDuration(parsedStart, parsedDuration, currentTime, blocked, bookings));
  };

  // The explainer only reads the deterministic result; it can never change it or the bookings.
  const handleExplain = async () => {
    if (!result) return;
    const key = lastCheckedKey.current;
    setExplaining(true);
    const response = await explainAvailability(
      toExplainInput(ROOM_NAME, parsedStart, parsedEnd, result),
      DEMO_ADAPTERS[demoMode].adapter,
    );
    setExplaining(false);
    if (lastCheckedKey.current === key) setExplanation({ key, response });
  };

  const handleReset = () => {
    setCurrentTime(DEFAULT_CURRENT_TIME);
    setBlocked(false);
    setBookings(copyDefaultBookings());
    setStartStr('');
    setDurationStr('');
    setResult(null);
    setExplanation(null);
    lastCheckedKey.current = '';
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        {/* Header */}
        <header className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
              <DoorOpen className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Smart Campus Room Availability Checker
            </h1>
          </div>
          <p className="text-sm text-slate-500">
            Check whether a study room is available for your requested time. This prototype does not save or confirm bookings.
          </p>
        </header>

        {/* Room card */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{ROOM_NAME}</h2>
              <p className="text-sm text-slate-500">Fictional study room — prototype data</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${blocked ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                {blocked ? <Ban className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                {blocked ? 'Blocked' : 'Available'}
              </span>
            </div>
          </div>

          {/* Block toggle */}
          <div className="mt-4 flex items-center gap-3">
            <label htmlFor="block-toggle" className="text-sm font-medium text-slate-600">
              Mark room as blocked
            </label>
            <button
              id="block-toggle"
              role="switch"
              aria-checked={blocked}
              onClick={() => setBlocked((v) => !v)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${blocked ? 'bg-red-500' : 'bg-slate-300'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${blocked ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Left column: inputs */}
          <div className="space-y-6">
            {/* Current time */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <Clock className="h-4 w-4 text-sky-600" />
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Current Time (for testing)</h3>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={0}
                  max={1440}
                  value={currentTime}
                  onChange={(e) => {
                    const v = parseStrictInteger(e.target.value);
                    setCurrentTime(v === null ? 0 : Math.max(0, Math.min(MINUTES_IN_DAY, v)));
                  }}
                  className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
                <span className="text-sm text-slate-500">minutes</span>
                <span className="ml-auto rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700">
                  {minutesToLabel(currentTime)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1440}
                step={15}
                value={currentTime}
                onChange={(e) => setCurrentTime(parseInt(e.target.value, 10))}
                className="mt-3 w-full accent-sky-600"
              />
            </section>

            {/* Booking request */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <CalendarCheck className="h-4 w-4 text-sky-600" />
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Requested Booking</h3>
              </div>
              <div className="space-y-4">
                <div>
                  <label htmlFor="start-input" className="mb-1 block text-sm font-medium text-slate-600">
                    Start time (minutes)
                  </label>
                  <input
                    id="start-input"
                    type="number"
                    min={0}
                    max={1440}
                    placeholder="e.g. 660"
                    value={startStr}
                    onChange={(e) => setStartStr(e.target.value)}
                    className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-1 ${startError ? 'border-red-400 focus:border-red-500 focus:ring-red-500' : 'border-slate-300 focus:border-sky-500 focus:ring-sky-500'}`}
                  />
                  {startError && (
                    <p className="mt-1 text-xs font-medium text-red-600">{startError}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="duration-input" className="mb-1 block text-sm font-medium text-slate-600">
                    Duration (minutes, 1–120)
                  </label>
                  <input
                    id="duration-input"
                    type="number"
                    min={1}
                    max={MAX_DURATION}
                    placeholder="e.g. 60"
                    value={durationStr}
                    onChange={(e) => setDurationStr(e.target.value)}
                    className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-1 ${durationError ? 'border-red-400 focus:border-red-500 focus:ring-red-500' : 'border-slate-300 focus:border-sky-500 focus:ring-sky-500'}`}
                  />
                  {durationError && (
                    <p className="mt-1 text-xs font-medium text-red-600">{durationError}</p>
                  )}
                </div>
                {startStr !== '' && durationStr !== '' && !startError && !durationError && (
                  <p className="text-xs text-slate-400">
                    Requested slot: {minutesToLabel(parsedStart)}–{minutesToLabel(parsedEnd)} ({parsedDuration} min)
                  </p>
                )}
              </div>
              <div className="mt-5 flex gap-3">
                <button
                  onClick={handleCheck}
                  className="flex-1 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 active:scale-[.98]"
                >
                  Check Availability
                </button>
                <button
                  onClick={handleReset}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                >
                  Reset
                </button>
              </div>
            </section>
          </div>

          {/* Right column: existing bookings + result */}
          <div className="space-y-6">
            {/* Existing bookings */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <CalendarX className="h-4 w-4 text-sky-600" />
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Existing Bookings</h3>
              </div>
              {bookings.length === 0 ? (
                <p className="text-sm text-slate-400">No existing bookings.</p>
              ) : (
                <ul className="space-y-2">
                  {bookings.map((b, i) => (
                    <li key={i} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                      <span className="font-medium text-slate-700">
                        {minutesToLabel(b.start)}–{minutesToLabel(b.end)}
                      </span>
                      <span className="text-xs text-slate-400">{b.start}–{b.end} min</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Result */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Availability Result</h3>

              {result && !resultStale ? (
                result.status === 'available' ? (
                  <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600" />
                    <div>
                      <p className="font-semibold text-emerald-800">Available</p>
                      <p className="mt-1 text-sm text-emerald-700">
                        This time slot is valid and has no conflicts. The room can be booked (not confirmed — this is a prototype).
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3 rounded-xl bg-red-50 p-4">
                    <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600" />
                    <div>
                      <p className="font-semibold text-red-800">Unavailable</p>
                      <p className="mt-1 text-sm text-red-700">{result.reason}</p>
                    </div>
                  </div>
                )
              ) : (result && resultStale) ? (
                <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-4">
                  <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-500" />
                  <div>
                    <p className="text-sm font-medium text-amber-700">
                      Inputs changed since last check. Press “Check Availability” to see updated results.
                    </p>
                  </div>
                </div>
              ) : livePreview ? (
                <div className={`flex items-start gap-3 rounded-xl p-4 ${livePreview.status === 'available' ? 'bg-emerald-50' : 'bg-amber-50'}`}>
                  {livePreview.status === 'available' ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-500" />
                  )}
                  <div>
                    <p className={`text-sm font-medium ${livePreview.status === 'available' ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {livePreview.status === 'available' ? 'Looks available' : 'Preview: ' + livePreview.reason}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">Press “Check Availability” to confirm.</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-400">Enter a start time and a duration, then press “Check Availability”.</p>
              )}
            </section>
          </div>
        </div>

        {/* Explain availability (Practice #11) — generated text, visually separate from the confirmed result */}
        {result && !resultStale && (
          <section className="mt-6 rounded-2xl border border-dashed border-violet-300 bg-violet-50/40 p-5" aria-label="Explain availability">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-600" />
                <h3 className="text-sm font-semibold uppercase tracking-wide text-violet-700">Explain availability</h3>
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-violet-700">AI · mock model</span>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="demo-mode" className="text-xs text-slate-500">Demo</label>
                <select
                  id="demo-mode"
                  value={demoMode}
                  onChange={(e) => setDemoMode(e.target.value as keyof typeof DEMO_ADAPTERS)}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                >
                  {Object.entries(DEMO_ADAPTERS).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
                <button
                  onClick={handleExplain}
                  disabled={explaining}
                  className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-60"
                >
                  {explaining ? 'Explaining…' : 'Explain availability'}
                </button>
              </div>
            </div>
            {explanation && explanation.key === lastCheckedKey.current && (
              <div className="mt-4 rounded-xl bg-white p-4 text-sm text-slate-700 shadow-sm" data-testid="explanation">
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  {explanation.response.source === 'model'
                    ? 'Generated explanation (mock model)'
                    : `Standard explanation — AI unavailable (${explanation.response.error})`}
                </p>
                <p>{explanation.response.explanation}</p>
              </div>
            )}
            <p className="mt-3 text-xs text-slate-500">
              This text is generated for convenience only. The confirmed status is the “Availability Result” above, decided by the booking rules.
            </p>
          </section>
        )}

        <footer className="mt-8 text-center text-xs text-slate-400">
          Prototype v2 (Practice #12: start + duration) · Fictional data only · No bookings are saved or confirmed
        </footer>
      </div>
    </div>
  );
}

export default App;
