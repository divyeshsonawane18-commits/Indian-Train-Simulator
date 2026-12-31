/* A live glass speedometer inset in the physical driver's desk. */
(()=>{
 let previous='',g;
 const C='#a5edf0',lime='#78f6a7',amber='#ffce50',warn='#ff755d',white='#eefaff',bg='#061923',grey='#85a6b4';
 const sig={green:['CLEAR',lime],red:['STOP',warn],yellow:['CAUTION',amber],double:['ATTENTION',amber]};
 const hex=n=>Math.max(-1,Math.min(1,n));
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function label(text,x,y,size,color=white,align='left',bold=600){
   g.font=bold+' '+size+'px Inter, sans-serif';g.fillStyle=color;
   g.textAlign=align;g.textBaseline='middle';g.fillText(text,x,y)
 }
 function line(x,y,a,b,w,c){g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.lineWidth=w;g.strokeStyle=c;g.stroke()}
 function arc(x,y,r,a,b,w,c){g.beginPath();g.arc(x,y,r,a,b);g.lineWidth=w;g.strokeStyle=c;g.stroke()}
 function dot(x,y,r,c){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()}
 function speedometer(speed,limit,classic,shape,small){
   g.save();
   g.translate(503,181);g.scale(Math.min(1.04,shape),Math.min(1,1.04/shape));g.translate(-503,-181);
   const x=503,y=181,r=153,start=.745*Math.PI,range=1.51*Math.PI;
   const angle=n=>start+n*range/160;
   const pos=(n,k)=>[x+Math.cos(angle(n))*k,y+Math.sin(angle(n))*k];
   if(classic){
     dot(x,y,r+12,'#455967');dot(x,y,r+7,'#131b21');dot(x,y,r,'#e5dfcb');
     arc(x,y,r-6,start,angle(160),5,'#283331')
   }else{
     dot(x,y,r+7,'#0a232d');arc(x,y,r-4,start,angle(160),11,'#344b51');
     arc(x,y,r-4,start,angle(Math.max(.01,speed)),11,C)
   }
   arc(x,y,r-4,angle(limit),angle(160),8,classic?'#bc4138':warn);
   const ink=classic?'#212b2a':white;
   for(let n=0;n<=160;n+=5){
     const [x1,y1]=pos(n,r-11),[x2,y2]=pos(n,r-(n%20===0?30:20));
     line(x1,y1,x2,y2,n%20===0?4:2,ink);
     if(n%20===0&&!small){const [a,b]=pos(n,r-52);label(n,a,b,23,ink,'center',700)}
   }
   const [ax,ay]=pos(speed,r-18),[bx,by]=pos(speed,small?97:classic?-19:76);
   line(bx,by,ax,ay,classic?5:8,classic?'#ae241a':amber);
   if(small){
     label(Math.round(speed),x,y-4,102,classic?ink:white,'center',760);
     label('km/h',x,y+74,42,classic?ink:C,'center',640);
     g.restore();return
   }
   if(classic){dot(x,y,12,'#293131');dot(x,y,5,'#a89b88');rect(x-70,y+30,140,58,'#172722')}
   label(Math.round(speed),x,classic?y+63:y+4,classic?56:82,classic?amber:white,'center',720);
   label('km/h',x,classic?y+108:y+68,25,classic?ink:grey,'center');g.restore();
 }
 function display(el,s,car,id,aspect,post,clock,zone,light){
   if(!el||!el.getContext)return;
   if(!g)g=el.getContext('2d');if(!g)return;
   const doors=s.stationDoor!=null?s.stationDoor>0:!!s.dwell;
   const kph=car.v*3.6,limit=Math.round(car.limit*3.6),pct=Math.round(car.power*100),selected=!car.auto&&Number.isFinite(car.manualSpeed)?car.manualSpeed:null;
   const distance=post?Math.max(0,Math.round(post.s-car.s)):null;
   const key=[innerWidth,innerHeight,Math.round(kph*3),limit,pct,selected,id,s.local,aspect,clock,distance,zone,light,car.auto,car.protected,doors].join('/');
   if(key===previous)return;
   previous=key;
   const classic=id==='gj',ink=classic?'#ffd393':C;
   rect(0,0,1000,360,classic?'#111c20':bg);
   const [name,color]=sig[aspect]||sig.green;
   // All digits use physical screen space. Correct the dial for the
   // responsive aspect of the photographed inset in each orientation.
   const shape=(el.clientHeight||360)*1000/((el.clientWidth||1000)*360);
   const small=innerHeight<610||innerWidth<825;
   if(small){
     const compact=innerHeight<610;
     const range=distance===null?'OPEN':distance>=1000?(distance/1000).toFixed(1)+' km':distance+' m';
     rect(12,12,303,75,'#18363e');rect(692,12,294,75,'#18363e');
     label('LIMIT',34,51,compact?43:35,grey);label(limit,292,52,compact?58:49,white,'right',760);
     dot(48,161,20,color);if(aspect==='double')dot(48,206,17,color);
     label(name,84,165,name.length>7?36:44,color);
     label(range,163,263,54,white,'center',710);
     label(clock,839,51,compact?47:42,ink,'center');
     label(doors?'DOORS':pct<0?'BRAKE':selected!==null?'TARGET':pct>0?'POWER':'READY',844,138,43,pct<0?warn:ink,'center');
     label(doors?'OPEN':selected!==null?selected+' km/h':Math.abs(pct)+'%',844,206,55,pct<0?warn:ink,'center',700);
     label(zone,844,300,zone.length>10?31:40,white,'center');
     speedometer(kph,limit,classic,shape,true);
     el.setAttribute('aria-label',Math.round(kph)+' km/h · '+name+' · Limit '+limit+' · '+zone);
     return
   }
   rect(9,11,305,55,'#18363e');rect(687,11,303,55,'#18363e');
   label(s.local?'WR · EMU 12 CAR':classic?'WAP-7   ·   22953':'VB   ·   20901',30,40,34,ink);
   label(clock,838,40,35,ink,'center');
   label('LINE LIMIT',28,104,26,grey);label(limit,287,107,48,white,'right',730);
   line(25,144,298,144,2,'#4d7076');
   dot(47,190,16,color);if(aspect==='double')dot(47,224,13,color);
   label(name,87,192,31,color);
   label(distance===null?'OPEN LINE':distance>=1000?(distance/1000).toFixed(1)+' km':distance+' m',86,237,34);
   rect(12,285,304,57,'#13323b');
   label(car.auto?'ASSISTED':car.protected?'PROTECTION':'MANUAL',164,315,30,car.auto?lime:amber,'center',700);
   speedometer(kph,limit,classic,shape,false);
   const action=doors?'DOORS':pct<0?'BRAKE':selected!==null?'TARGET':pct>0?'POWER':'READY';
   const col=pct<0?warn:ink;
   label(action,704,107,29,col);
   label(doors?'OPEN':selected!==null?selected+' km/h':Math.abs(pct)+'%',968,108,35,col,'right');
   rect(706,141,262,20,'#344c54');rect(837,141,hex(pct/100)*131,20,pct<0?warn:lime);rect(835,136,4,30,white);
   label('LIGHTS',704,206,27,grey);label(['OFF','DIM','HIGH'][light],969,206,29,light?amber:grey,'right');
   line(704,244,969,244,2,'#4d7076');
   label(zone,836,291,zone.length>15?23:29,ink,'center',670);
   el.setAttribute('aria-label',Math.round(kph)+' km/h · '+name+' · Limit '+limit+' · '+zone);
 }
 window.DeskDisplay={display}
})();
