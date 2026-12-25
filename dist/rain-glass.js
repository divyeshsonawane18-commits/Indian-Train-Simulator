/* A transparent glass layer independent of the world renderer. All measurements
   are in CSS pixels except the positions of beads, which live in glass space. */
(() => {
  'use strict';
  const clamp = (x,lo,hi) => Math.max(lo,Math.min(hi,x));
  const tau = Math.PI*2;
  const ARC = 1.472;  // top-mounted motor, angular excursion either side of centre
  const ROOT = .185;  // start of rubber as a fraction of the tip radius

  // Cache the rim, sky reflection and lower caustic once, not per raindrop.
  function makeBead() {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 40;
    const c = sprite.getContext('2d');
    if (!c) return null;
    const g = c.createLinearGradient(0,3,0,37);
    g.addColorStop(0,'rgba(245,251,255,.8)');
    g.addColorStop(.15,'rgba(20,39,48,.55)');
    g.addColorStop(.42,'rgba(18,40,49,.23)');
    g.addColorStop(.72,'rgba(164,203,220,.1)');
    g.addColorStop(.91,'rgba(219,243,253,.51)');
    g.addColorStop(1,'rgba(22,37,49,.53)');
    c.beginPath();
    c.moveTo(18,3);
    c.bezierCurveTo(27,2,35,12,35,22);
    c.bezierCurveTo(35,31,30,36,21,36);
    c.bezierCurveTo(10,36,4,30,5,22);
    c.bezierCurveTo(6,14,9,5,18,3);
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = 'rgba(17,32,44,.51)';
    c.lineWidth = 1.45;
    c.stroke();
    c.beginPath();
    c.ellipse(14,9,4.5,2.25,-.67,0,tau);
    c.fillStyle = 'rgba(255,255,255,.92)';
    c.fill();
    c.beginPath();
    c.arc(28,28,1.55,0,tau);
    c.fill();
    return sprite;
  }

  class RailRain {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cab = document.getElementById('cab');
      this.w = this.h = this.elapsed = this.wait = this.sleep = 0;
      this.streaks = [];
      this.beads = [];
      this.angle = -ARC;
      this.cycle = this.mode = 0;
      this.wet = false;
      this.quality = 1;
      this.mean = .017;
    }

    size(w,h) {
      if (w===this.w && h===this.h) return false;
      this.w = w;
      this.h = h;
      // A full-resolution transparent overlay can exceed the cost of the world
      // renderer on a phone. Limit both device pixel ratio and total fill.
      const px = Math.min(1.45,window.devicePixelRatio||1,Math.sqrt(1650000/(w*h)));
      this.canvas.width = Math.max(1,Math.round(w*px));
      this.canvas.height = Math.max(1,Math.round(h*px));
      this.ctx.setTransform(this.canvas.width/w,0,0,this.canvas.height/h,0,0);
      this.unit = clamp(Math.sqrt(w*h/1070000),.67,1.4);
      this.count = Math.round(clamp(w*h/1250,340,1250));
      return true;
    }

    // Large drops overcome surface tension in short bursts. Smaller beads
    // stay pinned until they evaporate, run off or the blade reaches them.
    bead(b,seed) {
      const q = Math.random();
      b.x = Math.random();
      b.y = Math.random() * .76;
      b.r = 1.1 + 3.8*q*q*q;
      b.age = seed ? Math.random()*3 : 0;
      b.life = 5 + Math.random()*9;
      b.release = q>.865 ? .45+Math.random()*2.4 : Infinity;
      b.rate = 0;
      b.phase = Math.random()*tau;
      b.light = .52 + Math.random()*.4;
      b.aspect = .84 + Math.random()*.37;
      b.trace = 0;
    }

    // With intermittent selected, the motor pauses on the park contact.
    // Switching off in mid-stroke still completes the return to park.
    sweep(dt,mode,blades) {
      if (mode!==this.mode) this.sleep = 0;
      this.mode = mode;
      if (!mode && !this.cycle) return;
      if (this.sleep>0) {
        this.sleep = Math.max(0,this.sleep-dt);
        return;
      }
      const p = this.cycle;
      const next = Math.min(1,p+dt/(mode===2 ? 1.14 : 1.56));
      this.cycle = next===1 ? 0 : next;
      if (next===1 && mode===1) this.sleep = 2.6;
      const a = this.angle;
      this.angle = -ARC*Math.cos(next*tau);
      const low = Math.min(a,this.angle)-.015;
      const high = p<=.5 && next>=.5 ? ARC+.015 : Math.max(a,this.angle)+.015;
      for (const blade of blades) {
        this.wipe(blade, blade.offset + low*blade.scale, blade.offset + high*blade.scale);
      }
    }

    wipe({cx,cy,rx,ry},low,high) {
      // Negative radii mirror the right blade and bottom-mounted pivots.
      for (const b of this.beads) {
        if (b.age<0) continue;
        const dx = (b.x*this.w-cx)/rx, dy = (b.y*this.h-cy)/ry;
        const r2 = dx*dx+dy*dy;
        if (r2>1.014 || r2<ROOT*ROOT || dy<=0) continue;
        const t = Math.atan2(dx,dy);
        if (t<low || t>high) continue;
        // A cleared drop leaves a vacant slot until another impact. Delays
        // are spread over several seconds, avoiding waves of synchronous rain.
        b.age = -.11 - Math.random()*6.8;
      }
    }

    // The local has two sill-mounted pivots. Mirror the right-hand sweep,
    // leaving a narrow clearance between blade tips at the inward stops.
    layout(w,h,local) {
      if (!local) {
        const depth=this.close ? .688 : .438;
        return [{cx:.5*w,cy:(this.close ? -.004 : .034)*h,
          rx:Math.max(w*(this.close ? .487 : .419),depth*h*.89),ry:depth*h,
          offset:0,scale:1}];
      }
      const rect=this.cab?.getBoundingClientRect?.();
      const bounds=this.canvas.getBoundingClientRect?.();
      let width=rect?.width || w, height=rect?.height || h;
      let left=rect?.width ? rect.left-(bounds?.left || 0) : 0;
      const top=rect?.height ? rect.top-(bounds?.top || 0) : 0;
      if (this.close && w<h) {
        left-=.355*width;
        width*=1.71;
      }
      const cy=top+.698*height, ry=-.593*height;
      const first=left+.228*width, second=left+.795*width;
      if (first<0 && second>w) {
        return [{cx:w*.5,cy,rx:Math.max(.52*w,.63*height),ry,offset:0,scale:.91}];
      }
      const start=-.46, end=.996;
      const shared={cy,ry,offset:(start+end)*.5,scale:(end-start)/(2*ARC)};
      return [{...shared,cx:first,rx:.331*width},{...shared,cx:second,rx:-.331*width}];
    }

    motor(c,{cx,cy,rx,ry,offset,scale}) {
      const angle = offset+this.angle*scale;
      const dx = rx*Math.sin(angle), dy = ry*Math.cos(angle);
      const length = Math.hypot(dx,dy);
      const u = this.unit;
      c.save();
      c.translate(cx,cy);
      c.rotate(Math.atan2(dy,dx));
      c.lineCap = 'round';
      function line(a,b,d,e,width,color) {
        c.beginPath(); c.moveTo(a*length,b*u); c.lineTo(d*length,e*u);
        c.lineWidth = width*u; c.strokeStyle = color; c.stroke();
      }
      // Wet edge, rubber, then an articulated carrier and offset motor arm.
      line(ROOT,2.7,1,2.7,1.9,'rgba(207,227,232,.46)');
      line(ROOT,0,1,0,4.2,'#141d21');
      line(ROOT,-1.3,1,-1.3,.85,'#516068');
      for (const sign of [-1,1]) {
        line(.59,4,.59+sign*.215,3,4.3,'#1b2427');
        line(.59+sign*.215,3,.59+sign*.34,0,3,'#20282b');
        line(.59+sign*.215,3,.59+sign*.136,0,2.8,'#20282b');
      }
      line(-.035,0,.145,10,9,'#141d21');
      line(.13,10,.53,9,6.2,'#20292b');
      line(.13,8,.53,7,1.15,'#69787a');
      line(.52,9,.6,3,6,'#1b2225');
      line(.572,4,.615,4,9,'#14191d');
      line(.586,4,.595,4,3.5,'#697478');
      c.restore();
    }

    glassDrops(c,dt,v) {
      const n = Math.round(this.count*this.quality);
      if (!this.sprite) this.sprite = makeBead();
      if (!this.sprite) return;
      while (this.beads.length<n) {
        const b={};
        this.bead(b,!this.built);
        if (this.built) b.age = -Math.random()*4;
        this.beads.push(b);
      }
      this.built = true;
      if (this.beads.length>n) this.beads.length = n;
      if (c) c.beginPath();
      for (const b of this.beads) {
        const last = b.age;
        b.age += dt*(last<0 ? 1+v*.75 : 1);
        if (b.age<0) continue;
        if (last<0 || b.age>b.life || b.y>.78) this.bead(b,false);
        if (b.age>b.release) {
          const vel = (.028 + .042*(b.r-3))*(1+.64*Math.sin(b.phase+b.age*4));
          b.rate += (vel-b.rate)*Math.min(1,dt*5);
          b.y += dt*b.rate;
          b.x += dt*b.rate*.08*Math.sin(b.phase+b.y*63)*this.h/this.w;
          b.trace = Math.min(1,b.trace+dt*3);
        }
        if (!c || b.y>.75) continue;
        const x=b.x*this.w, y=b.y*this.h;
        const r=b.r*this.unit, ry=r*b.aspect*(1+3.5*b.rate);
        if (b.trace>0) {
          const tail = b.trace*(5+210*b.rate)*this.unit;
          c.moveTo(x,y);
          c.quadraticCurveTo(x+1.1*this.unit,y-.6*tail,x-.6*this.unit,y-tail);
        }
        c.globalAlpha = b.light*clamp(b.age*9,0,1)*clamp((b.life-b.age)*2,0,1);
        c.drawImage(this.sprite,x-r,y-ry,r*2,ry*2);
      }
      if (!c) return;
      c.globalAlpha = 1;
      c.lineWidth = this.unit*1.1;
      c.strokeStyle = 'rgba(222,239,242,.23)';
      c.stroke();
    }

    // Atmospheric streaks remain visible through freshly swept glass.
    // Forward speed projects them radially away from the vanishing point.
    falling(c,dt,v,view) {
      const exterior = view==='external', inside = view==='inside';
      const n = Math.round(this.count*this.quality*(inside ? .12 : exterior ? .29 : .37));
      const w=this.w,h=this.h;
      while (this.streaks.length<n) this.streaks.push({
        x:Math.random(),y:Math.random(),z:Math.random()
      });
      const wind = .115+.04*Math.sin(.83*this.elapsed)+.028*Math.sin(1.88*this.elapsed);
      for (let k=0;k<3;k++) {
        c.beginPath();
        for (let i=k;i<n;i+=3) {
          const d = this.streaks[i];
          const fall = (.52+k*.46+d.z*.35)*this.unit*800;
          const zoom = exterior || inside ? 0 : v*1.47;
          const vx = fall*(wind+(inside?v*1.14:0)+zoom*(d.x-.5));
          const vy = fall*(1+zoom*(d.y-.34));
          d.x += vx*dt/w;
          d.y += vy*dt/h;
          if (d.y>1.04 || d.x>1.04 || d.x<-.04) {
            // High speed adds crosswind, so spawn from the upwind edge too.
            if (Math.random()<Math.abs(vx)*h/(Math.abs(vx)*h+vy*w)) {
              d.y=Math.random();
              d.x=vx<0?1.02:-.02;
            } else {
              d.y=-.02; d.x=Math.random();
            }
          }
          const t = .010+d.z*.006;
          c.moveTo(w*d.x,h*d.y);
          c.lineTo(w*d.x-vx*t,h*d.y-vy*t);
        }
        c.globalAlpha = (inside ? .064 : exterior ? .094 : .115)*(1+k*.47);
        c.lineWidth = (.75+k*.23)*this.unit;
        c.strokeStyle = '#e4f6ff'; c.stroke();
      }
      c.globalAlpha = 1;
    }

    render({dt=0,time,speed=0,weather,wiper=0,view='cab',paused=false}) {
      const c=this.ctx;
      if (!c) return;
      if (weather!=='rain') {
        if (this.wet) {
          c.clearRect(0,0,this.w,this.h);
          this.beads.length = this.streaks.length = 0;
          this.cycle = this.sleep = this.wait = this.mode = 0;
          this.angle = -ARC;
          this.built = this.wet = false;
        }
        return;
      }
      const w=this.canvas.clientWidth, h=this.canvas.clientHeight;
      if (!w || !h) return;
      const resized=this.size(w,h);
      const local=!!this.cab?.classList.contains('local');
      const change=resized || !this.wet || this.view!==view || local!==this.local || this.mode!==wiper;
      if (!change && paused) return;
      const delta=paused?0:clamp(Number(dt)||0,0,.12);
      if (!paused) this.wait += delta;
      else this.wait = 0;
      if (delta>0) this.mean += (delta-this.mean)*.035;
      if (this.mean>.042) this.quality=.65;
      else if (this.mean<.027) this.quality=1;
      if (!change && this.wait<1/(this.quality===1?60:30)-.001) return;
      const step=this.wait;
      this.wait=0;
      this.wet=true; this.view=view; this.local=local;
      if (!paused) this.elapsed=Number.isFinite(time)?time:this.elapsed+step;
      c.clearRect(0,0,w,h);
      const driver=view==='cab'||view==='close';
      const v=clamp(speed/110,0,1.6);
      this.falling(c,step,v,view);
      if (driver) this.close=view==='close';
      if (!this.blades || (driver && change)) this.blades=this.layout(w,h,local);
      if (driver && !this.built) this.glassDrops(null,0,v);
      this.sweep(step,wiper,this.blades);
      // Keep the glass wet and the blades moving during station and coach shots.
      if (this.built) this.glassDrops(driver ? c : null,step,v);
      if (driver) for (const blade of this.blades) this.motor(c,blade);
    }
  }
  window.RailRain = RailRain;
})();
