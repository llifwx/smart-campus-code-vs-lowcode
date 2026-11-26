export default {
	// Same fictional data as the code-based version (Practice #12 shared contract).
	ROOM: 'Study Room A101',
	NOW: 540,            // test clock 09:00 (minutes since midnight)
	MAX_DURATION: 120,
	bookings: [{ start: 600, end: 660 }], // 10:00-11:00, never modified

	label(m) {
		return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
	},

	// Same order of rules as checkAvailability(); returns the shared output contract.
	check(startRaw, durationRaw, blocked) {
		const start = Number(startRaw), duration = Number(durationRaw);
		const no = (code, message) => ({ available: false, code, message });
		if (String(startRaw ?? '').trim() === '' || String(durationRaw ?? '').trim() === '') return no('INVALID_TIME', 'Enter a start time and a duration.');
		if (!Number.isInteger(start) || !Number.isInteger(duration)) return no('INVALID_TIME', 'Start and duration must be whole minutes.');
		if (duration <= 0) return no('INVALID_TIME', 'Duration must be greater than 0 minutes.');
		if (duration > this.MAX_DURATION) return no('TOO_LONG', 'Maximum booking duration is ' + this.MAX_DURATION + ' minutes. Your request is ' + duration + ' minutes.');
		const end = start + duration;
		if (start < 0 || end > 1440) return no('OUT_OF_RANGE', 'Times must be within 00:00-24:00 (0-1440 minutes).');
		if (start <= this.NOW) return no('PAST_TIME', 'Booking start must be strictly after the current time (' + this.label(this.NOW) + ').');
		if (blocked) return no('ROOM_BLOCKED', this.ROOM + ' is currently blocked and cannot be booked.');
		const hit = this.bookings.find((b) => start < b.end && end > b.start);
		if (hit) return no('OVERLAP', 'Overlaps an existing booking (' + this.label(hit.start) + '-' + this.label(hit.end) + ').');
		return { available: true, code: 'AVAILABLE', message: this.ROOM + ' is available ' + this.label(start) + '-' + this.label(end) + '.' };
	},

	// T1-T8 self-test: runs the shared cases against check() and verifies bookings are unchanged.
	selfTest() {
		const before = JSON.stringify(this.bookings);
		const cases = [
			['T1', 720, 60, false, 'AVAILABLE'], ['T2', 630, 60, false, 'OVERLAP'], ['T3', 720, 60, true, 'ROOM_BLOCKED'],
			['T4', 720, 0, false, 'INVALID_TIME'], ['T5', 720, 121, false, 'TOO_LONG'], ['T6', 480, 30, false, 'PAST_TIME'],
			['T7', 660, 30, false, 'AVAILABLE'],
		];
		const rows = cases.map(([id, s, d, b, exp]) => { const r = this.check(s, d, b); return { id, input: s + ' + ' + d + (b ? ' blocked' : ''), expected: exp, observed: r.code, pass: r.code === exp }; });
		const same = JSON.stringify(this.bookings) === before;
		rows.push({ id: 'T8', input: 'all of the above', expected: 'bookings unchanged', observed: same ? 'unchanged' : 'CHANGED', pass: same });
		return rows;
	},

	async run() {
		const r = this.check(StartInput.text, DurationInput.text, BlockedSwitch.isSwitchedOn);
		await storeValue('result', r, false);
		return r;
	},
}
