// Shifts the server's clock so "now" starts at FAKE_NOW and ticks forward from there.
const target = process.env.FAKE_NOW ? Date.parse(process.env.FAKE_NOW) : NaN;
if (!Number.isNaN(target)) {
  const RealDate = Date;
  const offset = target - RealDate.now();
  class FakeDate extends RealDate {
    constructor(...args) { if (args.length === 0) super(RealDate.now() + offset); else super(...args); }
    static now() { return RealDate.now() + offset; }
  }
  FakeDate.parse = RealDate.parse; FakeDate.UTC = RealDate.UTC;
  globalThis.Date = FakeDate;
}
