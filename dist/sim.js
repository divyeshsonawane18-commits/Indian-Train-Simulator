/*
 * RailPilot • Kelve Road — deterministic two-train scenario.
 * Distances are signed metres from the entry turnout. Positions refer to noses.
 * All vehicles, speed limits, timings and signals here are game approximations.
 */
(() => {
  'use strict';
  const HZ = 60, DT = 1 / HZ, EVERY = HZ / 10;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const EXTRA_APPROACH = 390; // extra seconds of approach for the longer route
  const CLEAR = 130 + 6, EXIT = 1100 + 10;
  const MAIN_STOP = -50, LOOP_STOP = 845, LOOP_LIMIT = 45 / 3.6;
  const VB = { length:384, line:140/3.6,manualTop:160/3.6, traction:.86, service:.75, brake:1.02, jerk:.66, lag:1.6 };
  const GJ = { length:453, line:95/3.6, traction:.45, service:.45, brake:.78, jerk:.43, lag:1.8 };

  function vehicle(model, s, v) {
    return { s, v, a:0, power:0, auto:true, protected:false, length:model.length,
      limit:model.line, target:v, signal:'green' };
  }

  // Include the distance covered while the controller eases into braking.
  // This gives a continuous reference speed all the way to a standstill.
  function approach(distance, finalSpeed, m) {
    const b = m.service, lead = b * m.lag;
    return Math.max(finalSpeed,
      Math.sqrt(finalSpeed ** 2 + 2 * b * Math.max(0, distance)) - lead);
  }

  function initialGujaratPosition(quickPosition) {
    const decelTime = (GJ.line - LOOP_LIMIT) / GJ.service;
    const cruiseLoss = .5 * (GJ.line - LOOP_LIMIT) * decelTime;
    // The turnout limit applies slightly before the switch; the long start
    // offsets the cruise so the two scenarios reach the same approach window.
    return -GJ.line * (EXTRA_APPROACH - quickPosition / LOOP_LIMIT) + cruiseLoss + 115;
  }

  class Sim {
    constructor({ active='vb', delayed=false, long=false } = {}) {
      this.active = active === 'gj' ? 'gj' : 'vb';
      this.delayed = !!delayed;
      this.long = !!long;
      this.t = 0;
      this.done = false;
      this.clearTime = this.entryTime = this.alongsideTime = this.passTime = this.releaseTime = null;
      this.vb = vehicle(VB, -1240 - (delayed ? 130 : 0) - (long ? VB.line * EXTRA_APPROACH : 0), VB.line);
      const start = delayed ? 95 : 548;
      this.gj = vehicle(GJ, long ? initialGujaratPosition(start) : start, long ? GJ.line : LOOP_LIMIT);
      this._ticks = this._carry = this._safety = this._comfort = this._delay = 0;
      this._history = [];
      this._routes();
      this._history.push(this.snapshot());
    }

    select(id) {
      if (this.done || this.brakeHeld || this.needsPower || (id !== 'vb' && id !== 'gj') || id === this.active) return;
      this.assist();
      this.active = id;
      this.assist();
    }

    // A signed manual demand doubles as the brake latch. It survives a
    // checkpoint via the existing power/auto fields on each vehicle.
    get brakeHeld() {
      const train = this[this.active];
      return !train.auto && train.power < 0;
    }

    // Remember a released brake independently of the momentary lever display.
    // Repeated neutral inputs cannot re-arm automatic traction.
    get needsPower() { return !!this[this.active].needsPower; }

    drive(value) {
      if (this.done || !Number.isFinite(value) || (value > 0 && this.brakeHeld)) return false;
      const train = this[this.active];
      delete train.manualSpeed;
      if (value === 0) {
        train.needsPower = !!train.needsPower || train.power < 0 || train.v === 0;
        // Cut outstanding traction immediately, never step the speed or
        // discard the remaining deceleration of a brake that is easing off.
        train.a = Math.min(0, train.a);
      } else train.needsPower = false;
      train.auto = false;
      train.power = clamp(value, -1, 1);
      return true;
    }

    assist() {
      if (this.brakeHeld || this.needsPower) return false;
      const train = this[this.active];
      train.auto = true;
      delete train.manualSpeed;
      train.protected = false;
      train.power = 0;
      return true;
    }

    _routes() {
      const vb = this.vb, gj = this.gj;
      // The last coach may still occupy the main line if a driver stops short
      // of the loop. Protect that block as well as the fixed approach signal.
      this._stop = Math.min(MAIN_STOP - 6, gj.s - GJ.length - 40);
      const room = this._stop - vb.s;
      const wait = this.clearTime === null;
      vb.limit = VB.line;
      vb.target = wait ? Math.min(VB.line, approach(room, 0, VB)) : VB.line;
      vb.signal = !wait || room > 1650 ? 'green' : room > 300 ? 'yellow' : 'red';

      const hold = this.releaseTime === null;
      gj.limit = gj.s < 0 || gj.s - gj.length > EXIT ? GJ.line : LOOP_LIMIT;
      gj.target = gj.s < 0 ? Math.min(GJ.line, approach(-gj.s - 105, LOOP_LIMIT, GJ)) : gj.limit;
      if (hold) gj.target = Math.min(gj.target, approach(LOOP_STOP - gj.s, 0, GJ));
      gj.signal = !hold || gj.s < -1500 ? 'green' : LOOP_STOP - gj.s > 300 ? 'yellow' : 'red';
    }

    _move(train, m, stop) {
      const drag = .014 + .000023 * train.v * train.v;
      const traction = m.traction / Math.max(1, train.v / 17);
      const remaining = Math.max(.001, stop - train.s);
      const response = Math.min(m.lag, 2 * remaining / Math.max(.01, train.v));
      const desired = clamp((train.target - train.v) / response, -m.brake, traction - drag);
      const selected=Number.isFinite(train.manualSpeed)&&train.power>=0;
      const requested = selected
        ? clamp((train.manualSpeed/3.6-train.v)/1.25,-m.service,traction-drag)
        : train.power >= 0 ? train.power * traction - drag : train.power * m.brake - drag;
      // Posted line limits are advisory for manual play. Retain mandatory
      // stop/interlocking envelopes and the rolling stock's own top speed.
      const stopTarget=Number.isFinite(stop)?approach(remaining,0,m):Infinity;
      const stopDemand=clamp((stopTarget-train.v)/response,-m.brake,traction-drag);
      const cmd=train.auto?desired:Math.min(requested,stopDemand);
      train.protected=!train.auto&&requested>stopDemand+.015;
      if (!train.auto && train.power === 0&&!selected) train.a = Math.min(0, train.a);
      train.a += clamp(cmd - train.a, -m.jerk * DT, m.jerk * DT);
      // An assisted takeover from overspeed brakes smoothly, never snaps.
      const cap=train.auto?Math.max(train.v,train.limit):(m.manualTop||m.line);
      let v=clamp(train.v+train.a*DT,0,cap);
      if(selected&&train.manualSpeed===0&&v<.04)v=0;
      train.s += .5 * (train.v + v) * DT;
      if (m===GJ&&train.auto&&train.s>=0&&train.s-train.length<=EXIT) v=Math.min(v,Math.max(train.v,LOOP_LIMIT));
      if (train.s >= stop || (stop - train.s < .003 && v < .018)) {
        train.s = stop;
        v = 0;
      }
      if (v === 0 && train.a < 0 || v === cap && train.a > 0) train.a = 0;
      train.v = v;
      if (train.auto) {
        train.power = v < .01 && cmd <= 0 ? 0 :
          clamp((train.a + drag) / (train.a < -drag ? m.brake : traction), -1, 1);
      }
      if (!train.auto) {
        // No schedule penalty for a traffic check or the mandatory loop wait.
        if (train.protected) this._safety = Math.min(40, this._safety + 1.1 * DT);
        if (train.a < -m.service * 1.25) this._comfort = Math.min(30, this._comfort + 1.7 * DT);
        if (train.target > 4 && train.v < train.target * .84 && requested < .02) {
          this._delay = Math.min(30, this._delay + .45 * DT);
        }
      }
    }

    _tick() {
      this.t = ++this._ticks / HZ;
      const vb = this.vb, gj = this.gj;
      this._move(gj, GJ, this.releaseTime === null ? LOOP_STOP : Infinity);
      this._move(vb, VB, this.clearTime === null ? this._stop : Infinity);
      // A route can only clear when the *rear* is off the fouling point.
      if (this.clearTime === null && gj.s - gj.length >= CLEAR) this.clearTime = this.t;
      if (this.entryTime === null && vb.s >= gj.s - gj.length) this.entryTime = this.t;
      if (this.alongsideTime === null && vb.s >= gj.s) this.alongsideTime = this.t;
      if (this.passTime === null && vb.s - vb.length >= gj.s) this.passTime = this.t;
      if (this.releaseTime === null && vb.s - vb.length >= EXIT) this.releaseTime = this.t;
      if (this.releaseTime !== null && this.t >= this.releaseTime + 15 &&
          this.t >= this.passTime + 22 && gj.s > LOOP_STOP + 8) this.done = true;
      this._routes();
      if (this._ticks % EVERY === 0 || this.done) this._history.push(this.snapshot());
    }

    step(dt) {
      if (Number.isFinite(dt) && dt > 0 && !this.done) {
        this._carry += dt * HZ;
        while (this._carry >= 1 - 1e-8 && !this.done) {
          this._carry--;
          this._tick();
        }
      }
      return this.snapshot();
    }

    snapshot() {
      return {
        t:this.t, active:this.active, delayed:this.delayed, long:this.long, done:this.done,
        cleared:this.clearTime !== null, passed:this.passTime !== null, released:this.releaseTime !== null,
        clearTime:this.clearTime, entryTime:this.entryTime, alongsideTime:this.alongsideTime,
        passTime:this.passTime, releaseTime:this.releaseTime,
        score:Math.round(100 - this._safety - this._comfort - this._delay),
        vb:{ ...this.vb }, gj:{ ...this.gj }
      };
    }

    // Linear interpolation between 10 Hz samples keeps the replay independent of
    // display rate. No input, score, position or history changes while scrubbing.
    seekReplay(seconds) {
      const t = clamp(Number.isFinite(seconds) ? seconds : 0, 0, this.t);
      if (t >= this.t) return this.snapshot();
      const index = Math.floor(t * 10);
      const a = this._history[index], b = this._history[index + 1] || this.snapshot();
      const mix = clamp((t - a.t) / (b.t - a.t || 1), 0, 1);
      const view = { ...a, t };
      for (const id of ['vb', 'gj']) {
        const car = view[id] = { ...a[id] };
        for (const k of ['s', 'v', 'a', 'target', 'power']) car[k] += (b[id][k] - car[k]) * mix;
      }
      for (const k of ['clearTime', 'entryTime', 'alongsideTime', 'passTime', 'releaseTime']) {
        if (b[k] !== null && t >= b[k]) view[k] = b[k];
      }
      view.cleared = view.clearTime !== null;
      view.passed = view.passTime !== null;
      view.released = view.releaseTime !== null;
      if (view.cleared) view.vb.signal = 'green';
      if (view.released) view.gj.signal = 'green';
      return view;
    }
  }

  globalThis.Sim = Sim;
})();
