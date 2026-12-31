/* =====================================================================
   RETINA TRACKER: APP CODE                     (this one file is the app)

   FOR THE AI ASSISTANT: RULES   (AGENTS.md says how to publish a change)
   1. This is the only file to change. Keep it as one complete file.
   2. Raise VERSION below (1.1 to 1.2) with every change, also when going back
      to older code, and say in NEWS, in one plain sentence, what is new.
   3. Do NOT change SCHEMA, or rename or remove any stored field (see STORED
      DATA). To store something new, add an optional field and treat a missing
      value as "not recorded", because old entries will not have it.
   4. No internet: no fetch, no outside scripts, fonts, images or analytics.
      The phone blocks them. Never open or alter browser storage directly.
      Saving goes only through job(), as described in SAVING. Only host.latest()
      reaches out, to fetch newer app code. Keep the Sync button working.
   5. Never put patient data, sample patients or passwords in this file.
   6. Figures are worked out in PART 2 only. If the doctor did not ask for a
      figure to change, do not touch PART 2. If they did, add a test in PART 7
      and tell them, in plain words, which past figures will change.
   7. Keep window.RetinaApp and its fields (end of file). The phone runs
      selfTest() and draws every screen on a copy of the entries before it
      accepts a new version. If anything fails, the old version stays.
   8. Escape text typed by the doctor with esc() before putting it in HTML.

   STORED DATA (D)
   D.visits[]  id, uhid, date 'YYYY-MM-DD', time 'HH:MM', ts (saved at, ms),
               pay 'Paying'|'Free', pin, inv[] names, drugs[] names, gp, ind,
               rop, star, note, vaR, vaL, post (added from the post-op list),
               startAt (ms) and sec (exam seconds), reLog[{t,x}] re-exams
               added by editing: t start ms, x seconds, both null if untimed,
               tr[] treatments: k 'Injections'|'Lasers'|'Surgeries', name,
               eye 'R'|'L'|'B', done, dd (date done), n (sittings),
               oth, amt (for "Others"), res {va, c, re} the result
   D.surg[]    id, uhid, date, ts, pay, pin, type, eye, dx, dxo (which
               diagnosis, for "Others"), note, star, oth,
               amt, res, cx (late or complex), cxn (why), fu{on, lost, c, re,
               note, e, ok} the 6-month check (3 months up to 2.1). e = one
               result for each eye: {R:{r 'S'|'Q'|'F', w kind}}, none if not yet
               given; ok = later surgeries already considered. 'Vit lavage' as
               a diagnosis is shown as Rebleed; fu.cp complications found at
               the check and ic those during surgery, for each eye:
               {R:[{n name, g 1 mild|2 moderate|3 severe, x text}]}, [] is
               none, no list is not recorded; fu.cat cataract since surgery
               {R:'N' no|'Y' yes|'O' operated|'X' not phakic before}; stop (discharged from the post-op list: the date,
               or 1 from older versions), chk (checked on)
   D.rop[]     id, uhid, date, ts, pay, pin, drug, eye, n (sittings), note
   D.days{}    by date: op opinions, rop telescreening, tot total OPD, mo,
               fe, emr, notes[{t,x}], out (left out of figures),
               away[{k 'Left'|'Late'|'Whole day', r reason, f from, to,
               a OPD total on leaving, b on return, n note, rest}]
   D.kv        lists, off (hidden items), hide (hidden report parts),
               prices {name:[{from,p,f,s}]} p paying, f free or null if not
               offered, s sittings; fair [{from,mo,fe,me,cr,ba}]; set {...}
   Prices and fair share are dated lists: past figures keep the old values.

   SAVING
   Change D, call touch(id) if the change is to a visit, then
   job('Message', undoFunction). job() saves every change in one step.

   PARTS  1 look and starting values   2 rules and figures   3 PDF
          4 logging screens            5 report screens      6 configure
          7 tests
   ===================================================================== */
(function(){
'use strict';
const VERSION='2.5',SCHEMA=1;
const NEWS='Complications are now entered on the day of surgery and at the 6-month check, each with how severe it was, and Excellence shows them for each eye.';

// ============ PART 1: look and starting values ============
const CSS=`:root{--g:#F4F6F6;--w:#FFFFFF;--ink:#17252C;--mu:#56656D;--ln:#E1E7E8;--a:#1D5C6C;--t:#DFECEF;--at:#7A4E0E;--ab:#F8F0E1;--seg:#E8EDEE;--red:#9A3B32}
html,body{height:100%}
body{margin:0;background:var(--g);-webkit-text-size-adjust:100%}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
#app,.app{color:var(--ink);font-family:Figtree,'Segoe UI',system-ui,sans-serif;font-size:16px;line-height:1.4}
h1,h2,p{margin:0}h1{font-size:22px;line-height:1.2;font-weight:600}h2{font-size:14px;font-weight:500;color:var(--mu)}
h2.big{font-size:16px;font-weight:600;color:var(--ink)}
button,input,select{font:inherit;color:inherit}button{border:0;padding:0;cursor:pointer;background:none;touch-action:manipulation}
input,select{border:0;background:none;min-width:0}input::placeholder{color:#66757C}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--a);outline-offset:2px}
[role=dialog]:focus{outline:none}
.mu{color:var(--mu)}.s{font-size:14px}.b{font-weight:600}.num{font-variant-numeric:tabular-nums}.amb{color:var(--at)}.ac{color:var(--a)}.f1{flex:1;min-width:0}
.row{display:flex;align-items:center;gap:12px}.col{display:flex;flex-direction:column;gap:16px;min-width:0}.g8{gap:8px}.g6{gap:6px}
/* frame */
.narrow{height:100vh;height:100dvh;display:flex;flex-direction:column;position:relative;overflow:hidden}
.narrow main{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:14px 16px 16px;scrollbar-width:none}
.narrow .page{max-width:640px;margin:0 auto;display:flex;flex-direction:column;gap:16px}
.wide{min-height:100vh;display:flex}
.wide main{flex:1;min-width:0;padding:32px clamp(24px,3vw,48px) 40px}
.wide .page{max-width:1080px;margin:0 auto;display:flex;flex-direction:column;gap:24px}
.wide h1{font-size:26px}
.two{display:flex;flex-direction:column;gap:16px}.wide .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 40px;align-items:start}.wide .two.str{align-items:stretch;gap:24px}
.wide .two>.col{gap:24px}
.tabs{flex:none;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);padding:6px 8px max(12px,env(safe-area-inset-bottom));background:var(--w);border-top:1px solid var(--ln)}
.tabs a{position:relative;min-height:50px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;text-decoration:none;font-size:12px;font-weight:500;color:var(--mu)}
.tabs:has(a:nth-child(6)) a{font-size:11px;white-space:nowrap}@media(max-width:385px){.tabs:has(a:nth-child(6)){padding-left:2px;padding-right:2px}.tabs:has(a:nth-child(6)) a{font-size:10px}}.tabs a[aria-current]{color:var(--a);font-weight:600}
.dot{position:absolute;top:2px;left:calc(50% + 7px);min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:var(--a);color:#fff;font-size:11px;line-height:17px;text-align:center}
.rail{flex:0 0 232px;background:var(--w);padding:28px 16px 20px;display:flex;flex-direction:column;gap:4px;position:sticky;top:0;align-self:flex-start;height:100vh;overflow-y:auto}
.rail .nm{padding:0 12px 14px;font-size:18px;font-weight:600}.rail h2{padding:14px 12px 4px}
.nav{min-height:46px;padding:0 12px;border-radius:14px;display:flex;align-items:center;gap:12px;text-decoration:none;font-weight:500;color:var(--mu);width:100%;text-align:left}
.nav[aria-current]{background:var(--t);color:var(--a);font-weight:600}
/* header */
.hd{display:flex;align-items:center;gap:8px;min-height:48px}.hd .f1{padding-right:4px}
.ib{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center}.narrow .hd>.ib:first-child{margin-left:-10px}
.sub{font-size:14px;color:var(--mu);display:inline-flex;align-items:center;gap:2px;min-height:24px}
button.sub{color:var(--a);font-weight:500;padding:6px 0;margin:-6px 0;position:relative}button.sub::after{content:'';position:absolute;inset:-6px -8px}
.pill{flex:none;min-height:44px;padding:0 16px;border-radius:22px;background:var(--w);font-size:15px;font-weight:500;white-space:nowrap;display:inline-flex;align-items:center;gap:8px}
.pill.on{background:var(--t);color:var(--a);box-shadow:inset 0 0 0 1.5px var(--a)}
.pill.gp:not(.on){background:var(--g)}.pill.act{color:var(--a);font-weight:600}.pill.tint{background:var(--t);color:var(--a);font-weight:600}.pill.fill{background:var(--a);color:#fff;font-weight:600}
.pills{display:flex;flex-wrap:wrap;gap:8px}
.card{background:var(--w);border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:12px;min-width:0}
.box{background:var(--w);border-radius:20px;padding:4px 16px;min-width:0}
.grp{display:flex;flex-direction:column;gap:8px;min-width:0}
.lab{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:24px}
.lk{position:relative;color:var(--a);font-size:14px;font-weight:600;min-height:24px;white-space:nowrap}.lk::after{content:'';position:absolute;inset:-10px -8px}
.li{min-height:56px;display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;text-align:left;border-top:1px solid var(--ln);padding:6px 0}
.li:first-child{border-top:0}
.li>.f1>div+div{font-size:14px;color:var(--mu)}
.seg{display:flex;padding:3px;gap:2px;border-radius:24px;background:var(--seg)}
.seg>*{flex:1 1 auto;min-height:44px;padding:0 12px;border-radius:22px;font-size:15px;font-weight:600;color:var(--mu);white-space:nowrap}
.seg>[aria-pressed=true]{background:#fff;color:var(--a);box-shadow:0 1px 2px rgba(23,37,44,.14)}
.card .seg,.box .seg{background:var(--seg)}.seg.eye{flex:none;width:156px}.seg.eye>*{padding:0}.seg.need{box-shadow:0 0 0 1.5px var(--at)}
.pri{min-height:52px;padding:0 24px;border-radius:26px;background:var(--a);color:#fff;font-size:17px;font-weight:600;white-space:nowrap}
.pri:disabled{background:#B4C0C4;cursor:default}.sec{min-height:52px;padding:0 20px;border-radius:26px;background:var(--seg);font-weight:600}.sec.red{color:var(--red)}
.fld{display:flex;flex-direction:column;min-width:0}.fld>span{font-size:13px;color:var(--mu);display:flex;justify-content:space-between;gap:8px}.fld input{height:44px;width:100%;padding:0;font-weight:500}
.in{height:44px;border-radius:14px;background:var(--g);padding:0 14px;font-weight:600;text-align:right}.in.l{text-align:left;font-weight:500}
.dt{position:relative;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:22px;background:var(--g);font-size:15px;font-weight:600;white-space:nowrap;cursor:pointer}
.dt.past{background:var(--ab);color:var(--at)}.dt input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}.dt:focus-within{outline:2px solid var(--a);outline-offset:2px}
.sel{position:relative;display:inline-flex;align-items:center}.sel select{appearance:none;-webkit-appearance:none;width:100%;min-height:44px;border-radius:22px;padding:0 36px 0 16px;background:var(--w);font-size:15px;font-weight:600;cursor:pointer}.sel svg{position:absolute;right:12px;pointer-events:none;color:var(--mu)}.sel.g select{background:var(--g)}
.step{display:flex;align-items:center;gap:4px}.step button{width:44px;height:44px;border-radius:50%;background:var(--g);display:grid;place-items:center}.step b{min-width:40px;text-align:center;font-size:18px;font-variant-numeric:tabular-nums}
.step.xl{gap:20px;justify-content:center}.step.xl button{width:64px;height:64px}.step.xl button:last-child{background:var(--t);color:var(--a)}.step.xl b{min-width:90px;font-size:64px;line-height:1;font-weight:400}
.sw{flex:none;padding:8px 0}.sw i{display:block;width:48px;height:28px;padding:3px;border-radius:14px;background:#B4C0C4}.sw i::after{content:'';display:block;width:22px;height:22px;border-radius:50%;background:#fff}.sw[aria-checked=true] i{background:var(--a)}.sw[aria-checked=true] i::after{transform:translateX(20px)}
.t3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.tb{min-height:84px;border-radius:18px;background:var(--w);padding:12px;text-align:left;display:flex;flex-direction:column;gap:4px;font-size:14px;min-width:0;align-items:stretch}.tb b{font-size:15px;font-weight:600;display:flex;justify-content:space-between;align-items:center}.tb.on{background:var(--t);color:var(--a);box-shadow:inset 0 0 0 1.5px var(--a)}.tb span{line-height:1.3;overflow-wrap:anywhere}
.t2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.tip{min-height:56px;padding:8px 14px;border-radius:16px;background:var(--t);color:var(--a);text-align:left;font-size:15px;font-weight:600}.tip span{display:block;font-size:13px;font-weight:500;color:#3B5E69}
.note{display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border-radius:16px;background:var(--ab);color:var(--at);font-size:15px}.note.i{background:var(--t);color:var(--a)}
.drop{margin:0 -16px;border-top:1px solid var(--ln);padding:0 16px}
.save{flex:none;background:var(--w)}.narrow .save{border-top:1px solid var(--ln);padding:10px 16px 10px}.wide .save{border-radius:20px;padding:16px 16px 16px 20px}
.save .in2{max-width:640px;margin:0 auto;display:flex;flex-direction:column;gap:8px}
.stat{flex:none;min-height:44px;padding:4px 16px;display:flex;align-items:center;justify-content:center;gap:10px;font-size:14px;font-weight:600;background:var(--t);color:var(--a);width:100%}.stat.fail{background:var(--ab);color:var(--at)}
.wide .stat{position:fixed;left:calc(50% + 116px);bottom:24px;transform:translateX(-50%);width:auto;border-radius:22px;padding:4px 20px;z-index:4;box-shadow:0 6px 24px rgba(23,37,44,.16)}
.scrim{position:fixed;inset:0;z-index:5;background:rgba(23,37,44,.38);display:flex;align-items:flex-end;justify-content:center}
.sheet{width:100%;max-width:640px;max-height:92%;overflow-y:auto;background:var(--g);border-radius:28px 28px 0 0;padding:22px 16px max(24px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:16px}
.wide .scrim{align-items:center;padding:24px}.wide .sheet{max-width:480px;max-height:min(760px,92vh);border-radius:28px;padding:26px}
.sheet .foot{position:sticky;bottom:0;display:flex;gap:8px}.sheet .foot>*{flex:1}
.drawer{position:absolute;inset:0 auto 0 0;width:min(320px,86%);background:var(--w);padding:20px 16px;display:flex;flex-direction:column;gap:6px;overflow-y:auto}
.drawer .nav{min-height:60px;color:var(--ink);font-size:17px}.drawer .nav[aria-current]{color:var(--a)}.drawer .nav small{display:block;font-size:14px;font-weight:400;color:var(--mu)}

.pick{width:100%;min-height:52px;display:flex;align-items:center;gap:12px;text-align:left;border-top:1px solid var(--ln)}.pick:first-child{border-top:0}.pk{border-top:1px solid var(--ln)}.pk:first-child{border-top:0}.pk .pick{border-top:0}
.tick{flex:none;width:24px;height:24px;border-radius:8px;box-shadow:inset 0 0 0 1.5px #A9B6BB;display:grid;place-items:center;color:#fff}.tick.r{border-radius:50%}.tick.on{background:var(--a);box-shadow:none}
.ctl{display:flex;flex-wrap:wrap;gap:8px;padding:0 0 14px;align-items:center}.ctl .seg>*{padding:0 11px}.ctl .seg.eye{width:138px}.ctl .seg.eye>*{padding:0}
.tile{background:var(--w);border-radius:20px;padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;min-width:0;font-size:14px;line-height:1.35;color:var(--mu)}.tile b{display:block;font-size:32px;line-height:1.1;font-weight:500;color:var(--ink)}.tile strong{display:block;font-weight:600;color:var(--ink)}
.t{width:100%;border-collapse:separate;border-spacing:0;font-size:15px;font-variant-numeric:tabular-nums}.t th,.t td{padding:12px 0 12px 6px;text-align:right;font-weight:400;border-bottom:1px solid var(--ln)}.t th:first-child{text-align:left;padding-left:0}.t thead th{font-size:14px;font-weight:500;color:var(--mu);padding-bottom:8px}.t td:nth-child(2){font-weight:600}.t tbody tr:last-child>*{border-bottom:0}.t.tt th,.t.tt td{padding-top:9px;padding-bottom:9px}.narrow .t.tt{font-size:14px}.t .b>*{font-weight:600}
.plot{position:relative;height:168px}.months{position:absolute;inset:0;display:grid;grid-template-columns:repeat(12,minmax(0,1fr))}.months button{min-width:0;border-radius:12px;display:flex;align-items:flex-end;justify-content:center;font-size:11px;color:var(--mu);padding:0 0 5px}.wide .months button{font-size:13px}.months .on{background:var(--g);color:var(--ink);font-weight:600}
.over{position:absolute;left:0;right:0;pointer-events:none}.pt{position:absolute;width:9px;height:9px;margin:-6.5px 0 0 -6.5px;border:2px solid #fff;border-radius:50%;background:var(--a);box-sizing:content-box}
.bars{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));align-items:end;justify-items:center}.bars i{position:relative;width:62%;max-width:40px;border-radius:4px 4px 0 0;background:#9DBAC2}.bars i>span,.pt>span{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);padding-bottom:2px;font-style:normal;font-size:10px;line-height:12px;color:var(--ink);white-space:nowrap}.wide .bars i>span,.wide .pt>span{font-size:12px;line-height:14px}.bars .on{background:var(--a)}
.gap{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:0}.gap i{font-style:normal;font-size:12px;line-height:18px;font-weight:600;color:var(--at);text-align:center}.gap .on{justify-self:center;min-width:18px;height:18px;border-radius:9px;background:#F1DDB4}
.dd{display:flex;align-items:flex-end;gap:2px;height:120px}.dd i{flex:1;min-width:0;min-height:2px;border-radius:3px 3px 0 0;background:#9DBAC2}.dd .on{background:#D9A441}.ddx{display:flex;gap:2px;font-size:12px;color:var(--mu)}.ddx span{flex:1;min-width:0;display:flex;justify-content:center;white-space:nowrap}
.hb div+div{margin-top:4px;height:8px;border-radius:0 4px 4px 0;background:var(--a)}
.fade{opacity:.38;transition:opacity .2s;pointer-events:none}
.state{min-height:min(420px,60vh);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;color:var(--mu)}.state b{font-size:18px;font-weight:600;color:var(--ink)}
.iris .pu{transform-origin:32px 32px;animation:pu 2.2s ease-in-out infinite}@keyframes pu{0%,100%{transform:scale(.72)}50%{transform:scale(1.28)}}
@media(prefers-reduced-motion:reduce){.iris .pu{animation:none}.fade{transition:none}}
.app svg{display:block}
.sel.va select{font-size:14px;padding:0 26px 0 12px}.sel.va svg{right:8px}
.sel.va select{padding-left:6px;text-align:right}

.narrow .yo{font-size:14px}.narrow .yo th,.narrow .yo td{padding-left:4px}.narrow .yo th:first-child{padding-left:0}.yo td:last-child{font-weight:600;color:var(--a)}

.gate{max-width:420px;width:100%;margin:0 auto;padding:clamp(24px,9vh,96px) 4px 24px;display:flex;flex-direction:column;gap:16px;text-align:center}.gate .iris{align-self:center;margin-bottom:4px}.gate h1{font-size:28px;margin-bottom:6px}.gate ol{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px}
.tip .dt{background:var(--w)}.tip .dt span{display:inline;font-size:14px;font-weight:600;color:inherit}
.foot .pri{padding:0 12px}.pri.wrap{white-space:normal;line-height:1.2}
`;

const FIRST_LISTS={
 Injections:['Avastin','Ranibizumab biosimilar','Eylea','Vabysmo','Accentrix','Ozurdex','IVTA'],
 Lasers:['PRP','Sectoral PRP','Barrage / focal laser','SMPL'],
 Surgeries:['Vitrectomy','Buckle + vitrectomy','Scleral buckle','Silicon oil removal','SOR + reSOI','Vitreous lavage','Core vitrectomy','PPL + SFIOL','Scleral fixation of IOL','Others'],
 Investigations:['OCT','OCTA','FFA','B-scan','Fundus photo','HFA','Blood investigations'],
 Drugs:['Lubricants','NSAIDs','Antioxidants','Steroid drops'],
 'Surgery diagnoses':['RRD','VH','TRD','MH','ERM','SOR','Endoph','CMRD','SFIOL','Cortex / nuc drop','Vit lavage','re RD','Others'],
 'ROP treatments':['Avastin','Ranibizumab biosimilar','Accentrix','Eylea','PRP laser'],
 Complications:['None','Raised IOP','Endophthalmitis','Haemorrhage','Other'],
 'Away reasons':['OT','Meeting','Class','Leave','Permission','Other']};
// Starting prices: [paying, free or null if not offered, usual sittings]
const FIRST_PRICES={Avastin:[5000,1500],'Ranibizumab biosimilar':[9000,null],Accentrix:[18000,null],Eylea:[26000,null],Vabysmo:[62000,null],Ozurdex:[25000,null],IVTA:[2000,500],
 PRP:[1000,300,2],'Sectoral PRP':[1000,300,1],'Barrage / focal laser':[750,300,1],SMPL:[750,300,1],'PRP laser':[1000,300,1],
 OCT:[750,250],OCTA:[750,250],'B-scan':[750,250],HFA:[750,250],'Fundus photo':[250,0],FFA:[1500,500],'Blood investigations':[1500,500],
 Vitrectomy:[50000,9000],'SOR + reSOI':[50000,9000],'Vitreous lavage':[50000,9000],'Buckle + vitrectomy':[50000,9000],'Scleral buckle':[50000,9000],'PPL + SFIOL':[50000,9000],'Scleral fixation of IOL':[50000,9000],'Core vitrectomy':[20000,2000],'Silicon oil removal':[10000,1500],
 Lubricants:[150,150],NSAIDs:[250,250],Antioxidants:[450,450],'Steroid drops':[50,50],Gp:[1500,1500]};
const DAY0='2020-01-01';
const tr=(k,name,eye,done,n)=>({k,name,eye,done:!!done,n:n||1});
const VA=['Not taken','6/6','6/9','6/12','6/18','6/24','6/36','6/60','3/60','CF','HM','PL','No PL'];
const emptyData=()=>({schema:SCHEMA,visits:[],surg:[],rop:[],days:{},kv:{}});
// add anything missing, so entries saved by an older version still open
function fill(d){
 d.visits=d.visits||[];d.surg=d.surg||[];d.rop=d.rop||[];d.days=d.days||{};const k=d.kv=d.kv||{};
 k.lists=k.lists||{};for(const x in FIRST_LISTS)k.lists[x]=k.lists[x]||[...FIRST_LISTS[x]];
 ['SOR + reSOI','Vitreous lavage'].forEach(n=>{const l=k.lists.Surgeries,i=l.indexOf('Others');if(!l.includes(n))l.splice(i<0?l.length:i,0,n)}); // added in 2.2
 k.off=k.off||{LasersSMPL:true};k.hide=k.hide||{};
 k.prices=k.prices||{};for(const x in FIRST_PRICES)if(!k.prices[x]){const[p,f,s]=FIRST_PRICES[x];k.prices[x]=[{from:DAY0,p,f,s:s||1}]}
 k.fair=k.fair&&k.fair.length?k.fair:[{from:DAY0,mo:1,fe:.5,me:1,cr:.5,ba:5}];
 const o=(n,inv,t=[],drugs=[],gp=false)=>({n,inv,tr:t,drugs,gp});
 k.set={fu:1,po:7,pod:3,ig:30,mi:60,mr:60,mg:0,rd:7,h1:'07:30',h2:'18:00',h3:'08:45',n1:'',n2:'',sal:[],bkd:'',mode:'Paying',late:'',bkNo:'',
  pres:[o('OCT only',['OCT']),o('OCT + Avastin',['OCT'],[tr('Injections','Avastin','')]),o('OCT + Eylea',['OCT'],[tr('Injections','Eylea','')]),o('OCT + PRP',['OCT'],[tr('Lasers','PRP','',0,2)]),o('Dry eye drugs',[],[],['Lubricants','Antioxidants'],true)],...(k.set||{})};
 d.schema=SCHEMA;return d}

// ============ PART 2: rules and figures ============
const pad=n=>String(n).padStart(2,'0');
const ymdOf=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const msAt=(d,hm)=>new Date(d+'T'+(hm||'00:00')+':00').getTime();
const addD=(d,n)=>{const x=new Date(d+'T12:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const nd=(a,b)=>Math.max(0,Math.round((new Date(b+'T12:00Z')-new Date(a+'T12:00Z'))/864e5)+1);
const dim=ym=>new Date(Date.UTC(+ym.slice(0,4),+ym.slice(5,7),0)).getUTCDate();
const addM=(ym,n)=>{const t=+ym.slice(0,4)*12+ +ym.slice(5,7)-1+n;return Math.floor(t/12)+'-'+pad(t%12+1)};
const moveM=(d,n)=>{const ym=addM(d.slice(0,7),n);return ym+'-'+pad(Math.min(+d.slice(8),dim(ym)))};
const mins=t=>{const[a,b]=t.split(':');return a*60+ +b};
const numOr=v=>v===''||v===null||v===undefined||isNaN(Number(v))?null:Number(v);
const at=(list,date)=>{let b=null,e=null;for(const x of list){if(x.from<=date&&(!b||x.from>=b.from))b=x;if(!e||x.from<e.from)e=x}return b||e};

// a diagnosis as it is shown: 'Vit lavage' is the procedure, the diagnosis is a rebleed
const dxN=x=>x==='Vit lavage'?'Rebleed':x;
// Rules(D): every figure in the app comes from here. Make a new one after D changes.
function Rules(D){
 const K=D.kv,byD=new Map(),byU=new Map(),LINK=new Map(),TAKES=new Map(),DS=new Map(),C=new Map();
 const push=(m,k,x)=>{const a=m.get(k);a?a.push(x):m.set(k,[x])};
 const u=x=>{let o=byU.get(x);if(!o)byU.set(x,o={v:[],s:[],r:[]});return o};
 D.visits.forEach(v=>{push(byD,v.date,v);u(v.uhid).v.push(v)});D.surg.forEach(s=>u(s.uhid).s.push(s));D.rop.forEach(s=>u(s.uhid).r.push(s));
 const ord=(a,b)=>(a.ts||0)-(b.ts||0)||(a.id<b.id?-1:1),byDate=(a,b)=>a.date<b.date?-1:a.date>b.date?1:ord(a,b);
 byD.forEach(a=>a.sort(ord));
 // Linking. A surgery takes over earlier surgery advice for that patient; an ROP treatment takes over earlier injection or
 // laser advice, injections with injections and lasers with lasers. Linked advice still counts as advised on its own day; only its money is not added twice. Advice already marked done links only if it is the same procedure.
 const same=(t,name,eye,v,x)=>v.date===x.date||(t.name===name&&(t.eye===eye||t.eye==='B'||eye==='B'));
 byU.forEach(o=>{if(!o.s.length&&!o.r.length)return;o.v.sort(byDate);
  const link=(list,kinds,name)=>[...list].sort(byDate).forEach(x=>o.v.forEach(v=>v.date<=x.date&&v.tr.forEach(t=>{if(kinds.includes(t.k)&&!LINK.has(t)&&(!t.done||same(t,name(x),x.eye,v,x))){LINK.set(t,x);push(TAKES,x.id,t)}})));
  link(o.s,['Surgeries'],x=>x.type);const L=x=>/laser/i.test(x.drug||''),nm=x=>x.drug==='PRP laser'?'PRP':x.drug;link(o.r.filter(x=>!L(x)),['Injections'],nm);link(o.r.filter(L),['Lasers'],nm)});
 // ---- prices: the price in force on the advice date; "not offered" to Free patients counts as nothing ----
 const amt=(name,pay,date,eye,n)=>{const l=K.prices[name];if(!l||!l.length)return 0;const p=at(l,date);return((pay==='Free'?p.f:p.p)||0)*(eye==='B'?2:1)*(n||1)};
 const trAmt=(t,v)=>t.name==='Others'?+t.amt||0:amt(t.name,v.pay,v.date,t.eye,t.k==='Lasers'?t.n:1);
 const surgAmt=s=>s.type==='Others'?+s.amt||0:amt(s.type,s.pay,s.date,s.eye);
 const ropAmt=s=>amt(s.drug,s.pay,s.date,s.eye,s.drug==='PRP laser'?s.n:1);
 // ---- time away ----
 // Left for the day with no OPD total at leaving: the day's total is shared out by the work hours before leaving (an estimate).
 const part=x=>{const a=mins(K.set.h1),b=mins(K.set.h2),t=x.f?mins(x.f):a;return b>a?Math.min(1,(t-a)/(b-a)):0};
 const gone=x=>x.k!=='Whole day'&&(x.rest||(!x.to&&!!x.f)); // did not come back, or not back yet
 function awayOf(d){const D0=D.days[d],o={excl:0,whole:false,out:!!(D0&&D0.out),missing:false,est:false,iv:[]};if(!D0)return o;
  const tot=numOr(D0.tot)||0;
  D0.away.forEach(x=>{if(x.k==='Whole day'){o.whole=true;return}
   const a=numOr(x.a),b=numOr(x.b),s=msAt(d,x.f);
   if(gone(x)&&!(b!==null&&!x.rest)){if(a!==null)o.excl+=Math.max(0,tot-a);else if(x.rest&&tot>0&&part(x)>0){o.excl+=tot-Math.round(tot*part(x));o.est=true}else o.missing=true;o.iv.push([s,Math.max(s,msAt(d,K.set.h2))]);return}
   if(a!==null&&b!==null)o.excl+=Math.max(0,b-a);else o.missing=true;
   if(x.to||gone(x))o.iv.push([s,x.to?msAt(d,x.to):Math.max(s,msAt(d,K.set.h2))])});
  return o}
 // ---- one day's fair share ----
 // est: 'left' = no total for the whole day, so the total at leaving is used; 'hours' = shared out by hours
 function dayShare(d,seen){const x=D.days[d];let tot=x?numOr(x.tot)||0:0,est='';
  if(x&&!(tot>0)){const l=x.away.find(y=>y.k==='Left'&&y.rest&&numOr(y.a)>0);if(l){tot=numOr(l.a);est='left'}}
  if(!(tot>0&&x.mo>=1))return{ok:false,why:'total'};
  const a=awayOf(d);if(a.whole||a.out)return{ok:false,why:'away'};if(a.missing)return{ok:false,why:'missing'};
  const P=tot-a.excl;if(!(P>0))return{ok:false,why:'check'};
  const w=at(K.fair,d),W=x.mo*w.mo+x.fe*w.fe,fair=w.me/W;if(!(W>0))return{ok:false,why:'total'};
  return{ok:true,est:a.est?'hours':est,T:tot,P,W,my:w.me,fair,exp:P*fair,cred:seen+((+x.op||0)+(+x.rop||0))*w.cr,ba:w.ba}}
 // ---- one day's counts and timings ----
 function dayStat(d){let o=DS.get(d);if(o)return o;const st=K.set,rows=byD.get(d)||[];
  DS.set(d,o={seen:0,pay:0,free:0,ind:0,post:0,gp:0,reP:0,re:0,ex:[0,0],exI:[0,0],exN:[0,0],bt:[0,0],rt:[0,0],tp:[0,0],tpI:[0,0],tpN:[0,0],inv:{},drugs:{},tr:{},ropV:0});
  const us=new Map(),T=[],add=(a,x)=>{a[0]+=x;a[1]++};
  const timed=(t,x,re,ind)=>{if(!t||x===null||x===undefined||ymdOf(t)!==d)return;T.push([t,x]);
   if(re){if(x>=st.mr&&x<=st.ig*60)add(o.rt,x)}else if(x>=st.mi&&x<=st.ig*60){add(o.ex,x);add(ind?o.exI:o.exN,x)}};
  rows.forEach(v=>{const first=!us.has(v.uhid);if(first)us.set(v.uhid,0);else us.set(v.uhid,us.get(v.uhid)+1);
   if(first){o.seen++;v.pay==='Free'?o.free++:o.pay++}
   timed(v.startAt,v.sec,!first,v.ind);
   (v.reLog||[]).forEach(e=>{us.set(v.uhid,us.get(v.uhid)+1);timed(e.t,e.x,true)});
   if(v.ind)o.ind++;if(v.post)o.post++;if(v.gp)o.gp++;if(v.rop)o.ropV++;
   v.inv.forEach(n=>o.inv[n]=(o.inv[n]||0)+1);v.drugs.forEach(n=>o.drugs[n]=(o.drugs[n]||0)+1);
   v.tr.forEach(t=>{const k=t.k+'|'+t.name,q=o.tr[k]||(o.tr[k]={adv:0,done:0,eyes:0,sit:0});q.adv++;q.eyes+=t.eye==='B'?2:1;q.sit+=+t.n||1;if(t.done)q.done++})});
  us.forEach(n=>{if(n){o.reP++;o.re+=n}});
  T.sort((a,b)=>a[0]-b[0]);const iv=awayOf(d).iv;
  for(let i=1;i<T.length;i++){const e=T[i-1][0]+T[i-1][1]*1000,g=(T[i][0]-e)/1000;if(g<st.mg||g<0||g>st.ig*60||iv.some(x=>x[0]<=T[i][0]&&x[1]>=e))continue;add(o.bt,g)}
  // time per patient: from one patient's first entry to the next one's, when both were typed on the day itself
  let pv=0;const nw=new Set();rows.forEach(v=>{if(nw.has(v.uhid))return;nw.add(v.uhid);if(!v.ts||ymdOf(v.ts)!==d)return;const g=(v.ts-pv)/1000;if(pv&&g>=st.mi&&g<=st.ig*60&&!iv.some(x=>x[0]<=v.ts&&x[1]>=pv)){add(o.tp,g);add(v.ind?o.tpI:o.tpN,g)}pv=v.ts});
  return o}
 const dates=[...new Set([...byD.keys(),...Object.keys(D.days)])].sort();
 const firstV=[...D.visits,...D.surg,...D.rop].reduce((a,x)=>!a||x.date<a?x.date:a,'');
 const within=(l,f,t)=>l.filter(x=>x.date>=f&&x.date<=t);
 // ---- every count for a period ----
 function sum(f,t){const key='s'+f+t;if(C.has(key))return C.get(key);
  const o={seen:0,pay:0,free:0,ind:0,post:0,gp:0,reP:0,re:0,ex:[0,0],exI:[0,0],exN:[0,0],bt:[0,0],rt:[0,0],tp:[0,0],tpI:[0,0],tpN:[0,0],ropV:0,inv:{},drugs:{},tr:{},op:0,tele:0,emr:0,emrMine:0,emrDays:0,
   cnt:0,left:0,out:0,days:0,above:0,within:0,below:0,T:0,P:0,exp:0,seenC:0,cred:0,oP:0,oW:0,myW:0,ba:5,entries:0,miss:[],est:[]};
  dates.forEach(d=>{if(d<f||d>t)return;const s=dayStat(d),x=D.days[d];o.entries+=(byD.get(d)||[]).length;if(s.seen)o.days++;
   ['seen','pay','free','ind','post','gp','reP','re','ropV'].forEach(k=>o[k]+=s[k]);['ex','exI','exN','bt','rt','tp','tpI','tpN'].forEach(k=>{o[k][0]+=s[k][0];o[k][1]+=s[k][1]});
   ['inv','drugs'].forEach(k=>{for(const n in s[k])o[k][n]=(o[k][n]||0)+s[k][n]});for(const n in s.tr){const q=o.tr[n]||(o.tr[n]={adv:0,done:0,eyes:0,sit:0});for(const y in q)q[y]+=s.tr[n][y]}
   if(x){o.op+=+x.op||0;o.tele+=+x.rop||0;if(numOr(x.emr)!==null){o.emr+=+x.emr;o.emrMine+=s.seen;o.emrDays++}}
   const y=dayShare(d,s.seen);
   if(y.ok){const z=s.seen/y.exp;o[z>1+y.ba/100?'above':z<1-y.ba/100?'below':'within']++;o.T+=y.T;o.cnt++;o.P+=y.P;o.exp+=y.exp;o.seenC+=s.seen;o.cred+=y.cred;o.oP+=Math.max(0,y.P-s.seen);o.oW+=y.W-y.my;o.myW+=y.my;o.ba=y.ba;if(y.est==='hours')o.est.push(d)}
   else if(y.why==='away')o.out++;else if(s.seen||y.why!=='total'){o.left++;o.miss.push([d,y.why])}});
  o.surg=within(D.surg,f,t);o.rop=within(D.rop,f,t);o.ropT=new Set(o.rop.map(x=>x.uhid)).size;o.od=new Set(o.surg.map(x=>x.date)).size;
  o.ropB=o.ropV?new Set(within(D.visits,f,t).filter(v=>v.rop).map(v=>v.uhid)).size:0;
  o.ratio=o.exp>0?o.seenC/o.exp:null;o.ratioC=o.exp>0?o.cred/o.exp:null;
  o.vs=o.oW>0&&o.oP>0&&o.myW>0?o.seenC/o.myW/(o.oP/o.oW)*100:null;
  o.share=o.P?o.seenC/o.P*100:null;o.fair=o.P?o.exp/o.P*100:null;
  const cN=o.ex[1]+o.rt[1],ca=cN?(o.ex[0]+o.rt[0])/cN:null,ba=o.bt[1]?o.bt[0]/o.bt[1]:null;
  o.util=ca!==null&&ba!==null&&ca+ba>0?ca/(ca+ba)*100:null;
  const av=x=>x[1]?x[0]/x[1]:null;o.exA=av(o.ex);o.exIA=av(o.exI);o.exNA=av(o.exN);o.btA=av(o.bt);o.rtA=av(o.rt);
  C.set(key,o);return o}
 // ---- time away, by reason ----
 function awaySum(f,t,now){const st=K.set,o={};
  for(const d in D.days){if(d<f||d>t)continue;const day=D.days[d],tot=numOr(day.tot);
   day.away.forEach(x=>{const q=o[x.r]||(o[x.r]={n:0,whole:0,min:0,miss:0,gap:0});
    if(x.k==='Whole day'){q.whole++;q.min+=Math.max(0,mins(st.h2)-mins(st.h1));return}
    q.n++;const s=x.f?msAt(d,x.f):null,end=msAt(d,st.h2),e=x.to?msAt(d,x.to):x.rest||d!==ymdOf(now)?end:Math.min(now,end);
    if(s!==null&&(x.to||gone(x)))q.min+=Math.max(0,(e-s)/6e4);
    const a=numOr(x.a),b=gone(x)&&numOr(x.b)===null?tot:numOr(x.b);if(a!==null&&b!==null)q.miss+=Math.max(0,b-a);else q.gap++})}
  return o}
 // ---- money. adv = advised, con = confirmed; each is [OPD, OT, ROP] x [paying, free] ----
 function money(f,t){const key='m'+f+t;if(C.has(key))return C.get(key);
  const z=()=>[[0,0],[0,0],[0,0]],adv=z(),con=z(),on=d=>d>=f&&d<=t;
  D.visits.forEach(v=>{const c=v.pay==='Free'?1:0,h=on(v.date);
   if(h){let b=0;v.inv.forEach(n=>b+=amt(n,v.pay,v.date));v.drugs.forEach(n=>b+=amt(n,v.pay,v.date));if(v.gp)b+=amt('Gp',v.pay,v.date);adv[0][c]+=b;con[0][c]+=b}
   v.tr.forEach(x=>{const m=trAmt(x,v);if(!m)return;if(h)adv[0][c]+=m;if(x.done&&!LINK.has(x)&&on(x.dd&&x.dd>v.date?x.dd:v.date))con[0][c]+=m})});
  const op=(l,i,a)=>l.forEach(s=>{if(!on(s.date))return;const c=s.pay==='Free'?1:0,m=a(s);con[i][c]+=m;if(!TAKES.has(s.id))adv[i][c]+=m});
  op(D.surg,1,surgAmt);op(D.rop,2,ropAmt);
  const T=a=>a.reduce((n,x)=>n+x[0]+x[1],0),o={adv,con,advT:T(adv),conT:T(con)};C.set(key,o);return o}
 // salary earned between two dates; a new amount applies from its month onward
 const salOf=m=>{let b=null;K.set.sal.forEach(s=>{if(s.m<=m&&(!b||s.m>=b.m))b=s});return b?+b.a:0};
 function salary(f,t){let n=0;for(let m=f.slice(0,7);m<=t.slice(0,7);m=addM(m,1)){const L=dim(m),a=m===f.slice(0,7)?+f.slice(8):1,b=m===t.slice(0,7)?+t.slice(8):L;n+=salOf(m)*(b-a+1)/L}return n}
 // ---- record of surgery and treatment ----
 const LOW=[...VA].reverse().slice(0,-1),lv=x=>LOW.indexOf(x);
 const mid=l=>l.length?[...l].sort((a,b)=>a-b)[Math.floor((l.length-1)/2)]:null;
 const eyeVa=(v,e)=>{const a=e==='L'?['vaL','vaR']:['vaR','vaL'];return e==='B'&&lv(v[a[0]])<0?v[a[1]]:v[a[0]]};
 const vaBefore=s=>{const o=byU.get(s.uhid);let b=null;if(o)o.v.forEach(v=>{if(v.date<=s.date&&!v.post&&lv(eyeVa(v,s.eye))>=0&&(!b||byDate(b,v)<0))b=v});return b?eyeVa(b,s.eye):'Not taken'};
 function record(f,t){const key='x'+f+t;if(C.has(key))return C.get(key);
  const s=sum(f,t),vs=within(D.visits,f,t),cnt=(l,k)=>{const m={};l.forEach(x=>{const n=k(x);if(n)m[n]=(m[n]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1])};
  const rows=k=>{const m=Object.keys(s.tr).filter(x=>x.startsWith(k+'|')).map(x=>[x.slice(k.length+1),s.tr[x].adv,s.tr[x].done]);return m.sort((a,b)=>b[1]-a[1])};
  const R=s.surg.filter(x=>x.res),K=comps(f,t),rep=R.filter(x=>x.res.re==='Yes').length;
  const pr=l=>{const q=l.filter(([a,b])=>lv(a)>=0&&lv(b)>=0);return{n:q.length,a:mid(q.map(x=>lv(x[0]))),b:mid(q.map(x=>lv(x[1])))}};
  const inj=[];let injDone=0;vs.forEach(v=>v.tr.forEach(x=>{if(x.k!=='Injections'||LINK.has(x)||!x.done)return;injDone++;if(x.res)inj.push([eyeVa(v,x.eye),x.res.va])}));
  const E={R:'right eye',L:'left eye',B:'both eyes'},stars=[...s.surg.filter(x=>x.star).map(x=>[x.date,x.type+', '+E[x.eye]]),...vs.filter(v=>v.star).map(v=>[v.date,v.tr.length?v.tr.map(x=>x.name+', '+E[x.eye]).join('; '):v.inv.join(', ')||'OPD visit'])].sort((a,b)=>b[0].localeCompare(a[0]));
  const ia=rows('Injections'),la=rows('Lasers'),ro=cnt(s.rop,x=>x.drug),lz=s.rop.filter(x=>/laser/i.test(x.drug)).length;
  const o={surg:s.surg.length,ia,la,inj:ia.reduce((a,x)=>a+x[1],0),done:ia.reduce((a,x)=>a+x[2],0),fu:R.length,k:K,c:K.aft.all.h,cn:K.aft.all.n,rp:rep,cp:K.aft.all.n?K.aft.all.h/K.aft.all.n*100:null,rpp:R.length?rep/R.length*100:null,
   ty:cnt(s.surg,x=>x.type),dg:cnt(s.surg,x=>dxN(x.dx)),ro,lz,ri:s.rop.length-lz,rt2:s.rop.length,rb:s.ropB,rv:s.ropV,op:s.op,
   vS:{...pr(R.map(x=>[vaBefore(x),x.res.va])),of:s.surg.length},vI:{...pr(inj),of:injDone},nc:stars};
  C.set(key,o);return o}
 // ---- results at 6 months, one for each eye operated in the period ----
 // fin: eyes first operated for a detachment in the period, and how many have the retina on at the last result, oil removal included
 function outcomes(f,t,today){const z=()=>({S:0,Q:0,F:0}),o={all:z(),rou:z(),cx:z(),dx:{},lost:0,wait:0,soon:0,late:0,saved:0,gone:0,on:0,fin:0},ey=s=>s.eye==='B'?['R','L']:[s.eye||'R'],RDS=['RRD','TRD','CMRD','re RD'],E=new Map();
  within(D.surg,f,t).forEach(s=>ey(s).forEach(e=>{const x=s.fu||{},c=!x.lost&&x.e&&x.e[e];if(x.lost){o.lost++;return}if(!c){moveM(s.date,6)<=today?o.wait++:o.soon++;return}
   const n=dxN(s.dx)||'Not recorded',q=o.dx[n]||(o.dx[n]=z());o.all[c.r]++;o[s.cx?'cx':'rou'][c.r]++;q[c.r]++;if(c.w==='late')o.late++;if(c.w==='saved')o.saved++;if(c.w==='gone')o.gone++}));
  [...D.surg].sort(byDate).forEach(s=>{if(RDS.includes(s.dx)||s.dx==='SOR')ey(s).forEach(e=>push(E,s.uhid+e,[s,e]))});
  E.forEach(l=>{const i=l.findIndex(([s])=>RDS.includes(s.dx));if(i<0||l[i][0].date<f||l[i][0].date>t)return;const[s,e]=l[l.length-1],c=s.fu&&!s.fu.lost&&s.fu.e&&s.fu.e[e];if(!c)return;o.fin++;if(c.r==='F'?c.w==='bleed':c.w!=='late')o.on++});
  return o}
 // ---- complications, for each eye operated in the period. h moderate or severe, m only mild. An eye with several counts once, by the worst ----
 function comps(f,t){const z=()=>({n:0,h:0,m:0}),part=()=>({all:z(),rou:z(),cx:z(),dx:{},it:{},un:0}),o={dur:part(),aft:part(),cat:{N:0,Y:0,O:0,X:0}};
  const put=(p,s,l)=>{const g=Math.max(0,...l.map(c=>c.g)),n=dxN(s.dx)||'Not recorded';[p.all,s.cx?p.cx:p.rou,p.dx[n]||(p.dx[n]=z())].forEach(q=>{q.n++;if(g>1)q.h++;else if(g)q.m++});l.forEach(c=>{(p.it[c.n]||(p.it[c.n]=[0,0,0]))[c.g-1]++})};
  within(D.surg,f,t).forEach(s=>(s.eye==='B'?['R','L']:[s.eye||'R']).forEach(e=>{const i=s.ic&&s.ic[e],x=s.fu||{};i?put(o.dur,s,i):o.dur.un++;if(x.lost)return;const c=x.cp&&x.cp[e];if(c)put(o.aft,s,c);else if(x.c||(s.res&&s.res.c))o.aft.un++;const k=x.cat&&x.cat[e];if(k)o.cat[k]++}));
  return o}
 return{outcomes,comps,D,byD,byU,LINK,TAKES,dates,first:firstV,amt,trAmt,surgAmt,ropAmt,awayOf,dayShare,dayStat,sum,awaySum,money,salary,record,LOW,vaBefore,visitsOn:d=>byD.get(d)||[],of:x=>byU.get(x)||{v:[],s:[],r:[]}}}

// complications by name, most frequent first: [name, mild, moderate, severe]
const cpItems=p=>Object.entries(p.it).sort((a,b)=>b[1].reduce((x,y)=>x+y)-a[1].reduce((x,y)=>x+y)).map(([n,g])=>[n,...g.map(String)]);

// ---- the report periods ----
const wk=d=>addD(d,-((new Date(d+'T12:00').getDay()+6)%7)); // the Monday of that week
const PER=['Today','This week','Last week','This month','Last month','Last 3 months','Last 6 months','Last 12 months','This calendar year','This financial year','Last financial year','All time','Custom dates'];
function span(p,today,first,CD){const ym=today.slice(0,7),fy=+today.slice(5,7)>=4?+today.slice(0,4):today.slice(0,4)-1;
 if(p==='Today')return[today,today];
 if(p==='This week')return[wk(today),today];
 if(/^Last \d+ months$/.test(p)){const m=addM(ym,-1);return[addM(ym,-p.split(' ')[1])+'-01',m+'-'+pad(dim(m))]} // whole months, up to the end of last month
 if(p==='This calendar year')return[ym.slice(0,4)+'-01-01',today];
 if(p==='Last week'){const m=addD(wk(today),-7);return[m,addD(m,6)]}
 if(p==='This month')return[ym+'-01',today];
 if(p==='Last month'){const m=addM(ym,-1);return[m+'-01',m+'-'+pad(dim(m))]}
 if(p==='This financial year')return[fy+'-04-01',today];
 if(p==='Last financial year')return[fy-1+'-04-01',fy+'-03-31'];
 if(p==='Custom dates')return[CD.f,CD.t];
 return[first||today,today]}

// ============ PART 3: PDF (A4, drawn on the phone, no outside service) ============
const MF=['January','February','March','April','May','June','July','August','September','October','November','December'],num=n=>Number(n).toLocaleString('en-IN'),unesc=t=>String(t).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
function makePDF(which,o){
 const R=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
 const B=[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
 const X={'×':[0xD7,584],'–':[0x96,556],'−':[0x96,556],'\u00a0':[0x20,278],'’':[0x92,250],'·':[0xB7,278]};
 const code=c=>X[c]?X[c][0]:c.charCodeAt(0)<256?c.charCodeAt(0):63;
 const width=(s,z,b)=>[...s].reduce((n,c)=>n+(X[c]?X[c][1]:(b?B:R)[c.charCodeAt(0)-32]||556),0)*z/1000;
 const rgb=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' ');
 const INK='#17252C',MU='#56656D',LN='#D5DDDF',A='#1D5C6C',H=841.89,L=51,Wd=493;
 const pages=[[]],SV=[[]];let y=0,pg=0;const out=(s,v)=>{pages[pg].push(s);if(v)(SV[pg]=SV[pg]||[]).push(v)},n=v=>(+v).toFixed(2);
 const T=(x,yy,s,z=10.5,k={})=>{s=unesc(s).replace(/₹/g,'Rs ');if(k.w){while(s.length>2&&width(s,z,k.b)>k.w)s=s.slice(0,-2).trimEnd()+'.'}const w=width(s,z,k.b),px=k.r?x-w:k.c?x-w/2:x;out(`BT /${k.b?'F2':'F1'} ${z} Tf ${rgb(k.f||INK)} rg ${n(px)} ${n(H-yy)} Td (${[...s].map(c=>{const d=code(c);return d>126||d<32?'\\'+d.toString(8).padStart(3,'0'):'()\\'.includes(c)?'\\'+c:c}).join('')}) Tj ET`,`<text x="${n(k.r||k.c?x:px)}" y="${n(yy)}" font-size="${z}"${k.b?' font-weight="700"':''}${k.r?' text-anchor="end"':k.c?' text-anchor="middle"':''} fill="${k.f||INK}">${String(s).replace(/[&<>]/g,c=>c==='&'?'&amp;':c==='<'?'&lt;':'&gt;')}</text>`)};
 const box=(x,yy,w,h,f)=>out(`${rgb(f)} rg ${n(x)} ${n(H-yy-h)} ${n(w)} ${n(h)} re f`,`<rect x="${n(x)}" y="${n(yy)}" width="${n(w)}" height="${n(h)}" fill="${f}"/>`);
 const path=(p,f,w,d)=>out(`${rgb(f)} RG ${w} w 1 j 1 J [${d||''}] 0 d ${p.map(([a,b],i)=>`${n(a)} ${n(H-b)} ${i?'l':'m'}`).join(' ')} S [] 0 d`,`<polyline points="${p.map(q=>q.map(n).join(',')).join(' ')}" fill="none" stroke="${f}" stroke-width="${w}"${d?` stroke-dasharray="${d}"`:''}/>`);
 const wrap=(s,z,w,b)=>{const r=[];let l='';for(const t of s.split(' ')){const q=l?l+' '+t:t;if(l&&width(q,z,b)>w){r.push(l);l=t}else l=q}r.push(l);return r};
 const room=h=>{if(y+h>795){pages.push([]);pg=pages.length-1;y=56}};
 const Q=o.R,E=o.X,D=o.six,MO=D.M,fmt=num;
 // blocks: {h, draw(x, y, w)}
 const table=(t,[heads,rows],w0)=>({h:26+rows.length*19.5+14,draw(x,yy,w){T(x,yy+11,t,12,{b:1});const c=heads.length-1,a=Array.isArray(w0),f=a?w0[0]:w0,cw=(w-w*f)/c,X=i=>a?x+w*w0[i]:x+w*f+cw*i; // w0: share of the width for the first column, or that and where each other column ends
  yy+=28;heads.forEach((h,i)=>i&&T(X(i),yy,h,9.5,{r:1,f:MU}));path([[x,yy+6],[x+w,yy+6]],LN,.7);rows.forEach((r,j)=>{const ry=yy+19.5*(j+1);r.forEach((v,i)=>i?T(X(i),ry,v,10,{r:1,b:i===1}):T(x,ry,v,10,{w:w*f-6}));if(j<rows.length-1)path([[x,ry+6],[x+w,ry+6]],LN,.5)})}});
 const hbars=(t,rows)=>({h:20+rows.length*22,draw(x,yy,w){T(x,yy+11,t,12,{b:1});const m=Math.max(1,...rows.map(r=>r[1]));rows.forEach(([l,v],i)=>{const q=yy+28+i*22;T(x,q,l,10,{w:w-50});T(x+w,q,num(v),10,{b:1,r:1});box(x,q+4,w*v/m,3.6,A)})}});
 const seg0=(l,f,st)=>{let c=[];const end=()=>{if(c.length===1)box(c[0][0]-1.5,c[0][1]-1.5,3,3,f);else if(c.length)path(c,f,st?1:2,st);c=[]};l.forEach(q=>q?c.push(q):end());end()};
 const share={h:(D.BD||[]).some(n=>n)?146:134,draw(x,yy,w){T(x,yy+11,'My share, '+D.N,12,{b:1});const vs=[...D.SH,...D.FR].filter(v=>v!==null);if(!vs.length){T(x,yy+50,'No OPD totals yet',10,{f:MU});return}const X=i=>x+w*(i+.5)/12,g=(Math.max(...vs)-Math.min(...vs))*.15||1,lo=Math.min(...vs)-g,hi=Math.max(...vs)+g,p=(v,i)=>v===null?null:[X(i),yy+98-(v-lo)/(hi-lo)*52];(D.BD||[]).forEach((n,i)=>{if(n){box(X(i)-9,yy+18,18,11,'#F1DDB4');T(X(i),yy+26.5,num(n),8,{c:1,b:1,f:'#7A4E0E'})}});seg0(D.FR.map(p),'#6E7E84','3 3');seg0(D.SH.map(p),A);D.SH.forEach((v,i)=>v!==null&&T(X(i),p(v,i)[1]-6,v.toFixed(1)+'%',8.5,{c:1,b:1}));MO.forEach((m,i)=>T(X(i),yy+113,m,9,{c:1,f:MU}));let l=11;while(l>0&&D.SH[l]===null)l--;T(x,yy+129,`Solid: mine, ${D.SH[l].toFixed(1)}% in ${MO[l]}. Dashed: fair share, ${D.FR[l].toFixed(1)}%.`,9,{f:MU});if((D.BD||[]).some(n=>n))T(x,yy+141,'Days not entered: '+D.BD.map((n,i)=>n?MO[i]+' '+n:'').filter(Boolean).join(', ')+'.',9,{f:'#7A4E0E',w})}};
 const pats={h:111,draw(x,yy,w){T(x,yy+11,'Patients seen, '+D.N,12,{b:1});const mx=Math.max(1,...D.PT);D.PT.forEach((v,i)=>{const h=(v||0)/mx*54,c=x+w*(i+.5)/12;if(v!==null){box(c-12,yy+92-h,24,h,A);T(c,yy+88-h,num(v),9,{c:1,b:1})}T(c,yy+106,MO[i],9,{c:1,f:MU})})}};
 const full=b=>{if(!b)return;room(b.h);b.draw(L,y,Wd);y+=b.h+5};
 const pairs=b=>{b=b.filter(Boolean);for(let i=0;i<b.length;i+=2){const h=Math.max(b[i].h,b[i+1]?b[i+1].h:0);room(h);b[i].draw(L,y,(Wd-30)/2);if(b[i+1])b[i+1].draw(L+(Wd+30)/2,y,(Wd-30)/2);y+=h+18}};
 const stats=a=>{a=a.filter(Boolean);for(let i=0;i<a.length;i+=4){room(50);let mx=0;a.slice(i,i+4).forEach(([v,l],j)=>{const x=L+j*(Wd/4);T(x,y+16,v,19);const ls=wrap(l,9.5,Wd/4-14);ls.forEach((s,k)=>T(x,y+30+k*12,s,9.5,{f:MU}));mx=Math.max(mx,ls.length)});y+=34+mx*12}y+=10};
 const head=(t,p)=>{y=56;T(L,y+14,t,21,{b:1});T(L,y+31,p,11,{f:MU});T(L+Wd,y+14,o.name||'',11,{b:1,r:1});T(L+Wd,y+31,o.role||'',11,{r:1,f:MU});path([[L,y+44],[L+Wd,y+44]],INK,.8);y+=62};
 const s=o.show;
 const yt=o.Y&&table('Compared with last year',o.Y.t,.34),yl=o.Y?wrap(o.Y.n,9,(Wd-30)/2):[],yo=yt&&{h:yt.h+yl.length*12,draw(x,yy,w){yt.draw(x,yy,w);yl.forEach((l,i)=>T(x,yy+yt.h+6+i*12,l,9,{f:MU}))}};
 const rN=z=>z.S+z.Q+z.F,rC=(z,k)=>z[k]+(rN(z)?' ('+Math.round(z[k]/rN(z)*100)+'%)':''),rR=(l,z)=>[l,fmt(rN(z)),rC(z,'S'),rC(z,'Q'),rC(z,'F')],rH=['Eyes checked','Success','Qualified','Failure'],rA=O=>[rR('All',O.all),...[['Routine',O.rou],['Late or complex',O.cx]].filter(q=>rN(q[1])).map(q=>rR(...q))],rD=O=>Object.entries(O.dx).sort((a,b)=>rN(b[1])-rN(a[1])).map(([n,z])=>rR(n,z));
 const rT=O=>(O.fin?'Retina on after all surgeries, at the last result: '+O.on+' of '+O.fin+' eyes operated for detachment ('+Math.round(O.on/O.fin*100)+'%). ':'')+(O.late?'Late redetachment after oil removal, counted as qualified: '+O.late+'. ':'')+(O.saved||O.gone?'Endophthalmitis failures: '+O.saved+' with the eye saved, '+O.gone+' with the eye removed. ':'')+'Lost to follow-up, not counted: '+O.lost+'. Waiting for a result: '+O.wait+'. Not yet 6 months: '+O.soon+'.';
 // complications, as tables: [title, heads, rows, width of the first column]
 const cpC=(a,n)=>a+(n?' ('+Math.round(a/n*100)+'%)':''),cpH=['','Eyes','Moderate or severe','Only mild','None'],cpT=k=>[['Complications during surgery',k.dur],['Complications at the 6-month check',k.aft]].flatMap(([t,p])=>p.all.n?[[t,cpH,[['All',p.all],['Routine',p.rou],['Late or complex',p.cx]].filter((q,i)=>!i||q[1].n).map(([l,z])=>[l,fmt(z.n),cpC(z.h,z.n),cpC(z.m,z.n),fmt(z.n-z.h-z.m)]),.28],...(Object.keys(p.it).length?[[t.replace('Complications','Each complication'),['','Mild','Moderate','Severe'],cpItems(p),.5]]:[]),...(p===k.aft?[['Complications by diagnosis',cpH,Object.entries(p.dx).sort((a,b)=>b[1].n-a[1].n).map(([l,z])=>[l,fmt(z.n),cpC(z.h,z.n),cpC(z.m,z.n),fmt(z.n-z.h-z.m)]),.28]]:[])]:[]),cpN=k=>{const q=k.cat,h=q.N+q.Y+q.O;return'Counted for each eye, by its worst complication. '+(k.dur.un?'Eyes without an answer for during surgery, not counted: '+k.dur.un+'. ':'')+(k.aft.un?'Eyes from earlier checks not graded, not counted: '+k.aft.un+'. ':'')+(h?'Cataract since surgery, expected and not counted as a complication: '+(q.Y+q.O)+' of '+h+' phakic eyes, '+q.O+' already operated.':'')};
 if(which==='Full'){
  const F=o.F,on=k=>!F.sec||F.sec[k]!==false,x=F.s,GN='#1E7A46',RD='#A8322A',AM='#7A4E0E',OR='#C98A2B',hm=m=>{m=Math.round(m);return m>=60?Math.floor(m/60)+'h '+m%60+'m':m+'m'},rs=n=>'Rs '+num(Math.round(n)),one=v=>v===null||v===undefined?'–':v.toFixed(1)+'%',rt=v=>v===null?'–':v.toFixed(2)+'×',mi=v=>v===null?'–':(v/60).toFixed(1)+' min',per=(a,b)=>b?(a/b).toFixed(1):'–',pct=(a,b)=>b?(a/b*100).toFixed(1)+'%':'–',mon=d=>MF[d.slice(5,7)-1].slice(0,3)+' '+d.slice(0,4),day=d=>+d.slice(8)+' '+mon(d),sg=n=>{n=Math.round(+n.toFixed(6));return(n>0?'+':n<0?'−':'')+num(Math.abs(n))},pl=(n,w)=>num(n)+' '+w+(n===1?'':'s'),isL=r=>/laser/i.test(r.drug),las=l=>l.filter(isL).length,sum2=a=>a[0]+a[1],T3=m=>[0,1].map(i=>m[0][i]+m[1][i]+m[2][i]);
  // ---- text blocks ----
  const para=(s,z=10.5,f=INK,ind=0)=>{const l=wrap(s,z,Wd-ind);l.forEach(q=>{room(z+5);T(L+ind,y+z,q,z,{f});y+=z+4});y+=4},note=s=>{y-=6;para(s,9,MU);y+=6};
  const big=(t,h=120)=>{room(h);y+=6;T(L,y+13,t,14.5,{b:1,f:A});path([[L,y+20],[L+Wd,y+20]],A,.8);y+=32};
  // a table that runs over pages. Each cell is text, or [text, colour]. w0 is the share of the width for the first column.
  const tab=(t,heads,rows,w0=.4,k={})=>{if(!rows.length)return;const z=k.z||9.5,rh=z+7.5,c=heads.length-1,cw=Wd*(1-w0)/c,X=i=>L+Wd*w0+cw*i,hh=heads.map(h=>String(h).split('|')),hl=Math.max(...hh.map(h=>h.length));let i=0;
   while(i<rows.length){room(44+hl*11+rh*Math.min(3,rows.length-i));if(t){T(L,y+11,i?t+', continued':t,11.5,{b:1});y+=17}hh.forEach((h,j)=>h.forEach((q,m)=>T(j?X(j):L,y+9+(hl-h.length+m)*10.5,q,z-.7,{r:!!j,f:MU})));y+=hl*10.5+4;path([[L,y],[L+Wd,y]],LN,.8);
    do{const r=rows[i++];r.forEach((v,j)=>{const[s,f]=Array.isArray(v)?v:[v];T(j?X(j):L,y+z+2.5,s,z,j?{r:1,f:f||INK,b:!!r.bold||!!k.b&&j===1}:{w:Wd*w0-6,b:!!r.bold})});y+=rh;path([[L,y],[L+Wd,y]],LN,.4)}while(i<rows.length&&y+rh<795)}
   y+=16};
  // two facts to a line
  const facts=(t,l)=>{l=l.filter(Boolean);const w=(Wd-24)/2,z=9.5;room(40+l.length*17);if(t){T(L,y+11,t,11.5,{b:1});y+=17}l.forEach(r=>{room(18);[0,1].forEach(i=>{if(r[i*2]===undefined)return;const a=L+i*(w+24);T(a,y+12,r[i*2],z,{w:w-90});T(a+w,y+12,r[i*2+1],z,{r:1,b:1});path([[a,y+17],[a+w,y+17]],LN,.4)});y+=17});y+=14};
  // two bars for each month, side by side with their figures
  const bars=(t,na,nb,ca,cb,rows)=>{if(!rows.length)return;const m=Math.max(1e-9,...rows.flatMap(r=>[r[1],r[3]]).filter(v=>v!==null));let i=0;while(i<rows.length){room(70);T(L,y+11,i?t+', continued':t,11.5,{b:1});box(L,y+20,10,7,ca);T(L+14,y+27,na,9,{f:MU});const q=L+30+width(na,9);box(q,y+20,10,7,cb);T(q+14,y+27,nb,9,{f:MU});y+=36;do{const[n,a,ta,b,tb]=rows[i++];T(L,y+12,n,9.5);if(a===null)T(L+62,y+12,ta,9,{f:MU});else{box(L+62,y+1,Math.max(1,a/m*360),7,ca);T(L+68+a/m*360,y+7.5,ta,8.5);box(L+62,y+10,Math.max(1,b/m*360),7,cb);T(L+68+b/m*360,y+16.5,tb,8.5)}y+=23}while(i<rows.length&&y+23<795)}y+=12};
  const chg=(a,b,k)=>{if(a===null||b===null||a===undefined||b===undefined)return'–';const d=a-b;let s;if(k==='pts'){s=+d.toFixed(1);s=(s>0?'+':s<0?'−':'')+Math.abs(s).toFixed(1)+' pts'}else if(k==='x'){s=(d>0?'+':d<0?'−':'')+Math.abs(d).toFixed(2)}else if(k==='n')s=sg(d);else{if(!b)return'–';const p=Math.round(d/b*100);s=(p>0?'+':p<0?'−':'')+Math.abs(p)+'%'}return[s,Math.abs(d)<1e-9||/^0/.test(s)?MU:d>0?GN:RD]};
  const items=k=>Object.entries(x[k]).sort((a,b)=>b[1]-a[1]).map(([n,v])=>[n,fmt(v)]),vsC=q=>q.vs===null||!q.seenC?null:q.vs*q.cred/q.seenC,off=q=>q.left+q.out,mn=F.money,M=F.m;
  // ---- summary: always there ----
  head('Full report',Q.span);const aw=Object.values(F.aw).reduce((n,q)=>n+q.min,0);
  para(`Over this period I saw ${pl(x.seen,'unique patient')} on ${pl(F.n,'working day')}, ${per(x.seen,F.n)} a day. With ${pl(x.re,'re-exam')}, that is ${pl(x.seen+x.re,'exam')} in all.`+(x.ratio===null?'':` My share of the OPD was ${one(x.share)}, against a fair share of ${one(x.fair)} for the doctors present, a workload ratio of ${rt(x.ratio)}.${x.vs===null?'':` I saw ${Math.round(x.vs)}% of the average of the other doctors.`} Over ${pl(x.cnt,'counted day')} that is ${num(Math.abs(Math.round(x.seenC-x.exp)))} patients ${x.seenC<x.exp?'below':'above'} the number expected.`)+(x.surg.length?` I also did ${x.surg.length===1?'1 surgery':num(x.surg.length)+' surgeries'} on ${pl(x.od,'operating day')}.`:'')+(aw?` Time away from OPD for other duties and leave, ${hm(aw)}, does not count against me.`:''));y+=4;
  facts('Key figures',[['Working days',fmt(F.n),'Unique patients',fmt(x.seen)],['Patients per working day',per(x.seen,F.n),'Exams with re-exams',fmt(x.seen+x.re)],['My share of OPD',one(x.share),'Fair share',one(x.fair)],['Workload ratio',rt(x.ratio),'With opinions and telescreening',rt(x.ratioC)],['Me vs other doctors',x.vs===null?'–':one(x.vs),'With opinions and telescreening',one(vsC(x))],['Above or below fair share',x.exp?sg(x.seenC-x.exp):'–','With opinions and telescreening',x.exp?sg(x.cred-x.exp):'–'],['Surgeries',fmt(x.surg.length),'Operating days',fmt(x.od)],
   (x.ropV||x.rop.length)&&['ROP babies seen',fmt(x.ropB),'ROP babies treated',fmt(x.ropT)],on('emr')&&x.emrDays&&['Hospital EMR count',fmt(x.emr),'This app, same days',fmt(x.emrMine)],o.money&&['Money advised',rs(M.advT),'Money confirmed',rs(M.conT)]]);
  const why=k=>x.miss.filter(m=>k.includes(m[1])).length,nt=x.miss.filter(m=>m[1]==='total').length;
  facts('Days and fair share',[['Days with entries',fmt(F.n),'Days compared with fair share',fmt(x.cnt)],['Above fair share',fmt(x.above),'Below fair share',fmt(x.below)],['Within '+x.ba+'% of fair share',fmt(x.within),'No OPD total entered',fmt(nt)],['Away totals missing or wrong',fmt(why(['missing','check'])),'Away or left out on purpose',fmt(x.out)]]);
  // ---- month by month ----
  const Z=F.months;let ra=0;
  if(on('monthly')&&Z.length){big('Month by month');
   tab('',['Month','Days','Patients','Exams','Per day','Mine','Fair','Ratio','Vs others','Surplus','Running','Surgeries'],Z.map(m=>{const q=m.q;ra+=q.seenC-q.exp;return[mon(m.a),fmt(m.n),fmt(q.seen),fmt(q.seen+q.re),per(q.seen,m.n),one(q.share),one(q.fair),rt(q.ratio),q.vs===null?'–':Math.round(q.vs)+'%',q.cnt?sg(q.seenC-q.exp):'–',sg(ra),fmt(q.surg.length)]}),.12,{z:8.5});
   note('Surplus is patients seen minus the number expected on counted days. Running adds it up month after month.');
   if(o.money)tab('Money by month',['Month','Advised','Confirmed'],mn.map(([m,a,c])=>[mon(m),rs(a),rs(c)]),.4);
   bars('My share against fair share','My share','Fair share',A,OR,Z.map(m=>m.q.share===null?[mon(m.a),null,'No OPD totals',null,'']:[mon(m.a),m.q.share,one(m.q.share),m.q.fair,one(m.q.fair)]))}
  // ---- earlier periods ----
  if(on('compare')&&Z.length){big('Compared with earlier periods');
   const cmp=(t,k,lab)=>{tab(t,['Month','Patients',lab,'Per day',lab,'My share',lab,'Surgeries',lab],Z.map(m=>{const q=m.q,p=m[k],b=p&&p.q;return[mon(m.a)+(m.part?' *':''),fmt(q.seen),b?chg(q.seen,b.seen):'–',per(q.seen,m.n),b&&m.n&&p.n?chg(q.seen/m.n,b.seen/p.n):'–',one(q.share),b?chg(q.share,b.share,'pts'):'–',fmt(q.surg.length),b?chg(q.surg.length,b.surg.length,'n'):'–']}),.15,{z:9})};
   cmp('Each month against the month before','pm','Change');cmp('Each month against the same month last year','py','Change');
   note((Z.some(m=>m.py)?'':'There are no entries from a year earlier yet, so those changes are blank. ')+(Z.some(m=>m.part)?'* Part of a month, compared with the same dates of the earlier month. ':'')+'Changes in share are in percentage points.');
   if(F.ly){const a=F.ly.a,b=F.ly.b,W=(n,u,v,f,k)=>[n,f(u),f(v),chg(u,v,k)],d=(s,n)=>n?s.seen/n:null,N=v=>v===null?'–':fmt(v),sp=s=>s.exp?s.seenC-s.exp:null,ro=[W('Working days',F.ly.an,F.ly.bn,N,'n'),W('Unique patients',a.seen,b.seen,N),W('Patients per working day',d(a,F.ly.an),d(b,F.ly.bn),v=>v===null?'–':v.toFixed(1)),W('Exams with re-exams',a.seen+a.re,b.seen+b.re,N),W('My share of OPD',a.share,b.share,one,'pts'),W('Fair share',a.fair,b.fair,one,'pts'),W('Workload ratio',a.ratio,b.ratio,rt,'x'),W('Me vs other doctors',a.vs,b.vs,one,'pts'),W('Above or below fair share',sp(a),sp(b),v=>v===null?'–':sg(v),'n'),W('Surgeries',a.surg.length,b.surg.length,N,'n'),W('Operating days',a.od,b.od,N,'n')];if(o.money)ro.push(W('Money advised',F.ly.am.advT,F.ly.bm.advT,rs),W('Money confirmed',F.ly.am.conT,F.ly.bm.conT,rs));tab('Same dates last year, from '+day(F.ly.f)+' to '+day(F.ly.t),['Measure','This period','Last year','Change'],ro,.4)}}
  // ---- EMR ----
  if(on('emr')){big('EMR count against this app');if(!x.emrDays)para('No EMR counts were entered in this period.',10,MU);else{facts('',[['Days with an EMR count',fmt(x.emrDays),'Hospital EMR',fmt(x.emr)],['This app, same days',fmt(x.emrMine),'Missing from this app',sg(x.emr-x.emrMine)],['This app as % of EMR',pct(x.emrMine,x.emr)]]);const e=Z.filter(m=>m.q.emrDays);tab('By month',['Month','Days','EMR','This app','Missing','App as % of EMR'],e.map(m=>[mon(m.a),fmt(m.q.emrDays),fmt(m.q.emr),fmt(m.q.emrMine),sg(m.q.emr-m.q.emrMine),pct(m.q.emrMine,m.q.emr)]),.2);bars('EMR and this app, by month','EMR','This app',OR,A,e.map(m=>[mon(m.a),m.q.emr,fmt(m.q.emr),m.q.emrMine,fmt(m.q.emrMine)]))}}
  // ---- case mix ----
  if(on('casemix')){big('Treatments and surgery');const tr=k=>Object.entries(x.tr).filter(([n])=>n.startsWith(k+'|')).sort((a,b)=>b[1].adv-a[1].adv).map(([n,v])=>[n.slice(k.length+1),fmt(v.adv),fmt(v.eyes),...(k==='Lasers'?[fmt(v.sit)]:[]),fmt(v.done)]),cnt=f=>{const m={};x.surg.forEach(s=>{const n=f(s)||'Not recorded';m[n]=(m[n]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([n,v])=>[n,fmt(v),pct(v,x.surg.length)])};
   tab('Injections advised',['Item','Cases','Eyes','Marked done'],tr('Injections'),.46);tab('Lasers advised',['Item','Cases','Eyes','Sittings','Marked done'],tr('Lasers'),.46);tab('Surgeries advised in OPD',['Item','Cases','Eyes','Marked done'],tr('Surgeries'),.46);
   if(x.surg.length){tab('Surgeries operated, by type',['Surgery','Cases','Of all'],cnt(s=>s.type),.6);tab('Surgeries operated, by diagnosis',['Diagnosis','Cases','Of all'],cnt(s=>dxN(s.dx)),.6);if(rN(Q.o.all)){tab('Results at 6 months',['',...rH],rA(Q.o),.28);tab('Results by diagnosis',['Diagnosis',...rH],rD(Q.o),.28)}else{room(40);T(L,y+11,'Results at 6 months',11.5,{b:1});y+=20}para(rT(Q.o),9,MU);if(E.k){const l=cpT(E.k);l.forEach(k=>tab(...k));if(l.length)para(cpN(E.k),9,MU)}}
   tab('Investigations',['Item','Count'],items('inv'),.7);tab('Prescriptions and other OPD work',['Item','Count'],[...items('drugs'),['Glass prescriptions (Gp)',fmt(x.gp)],['Indentations',fmt(x.ind)],['Post-op visits',fmt(x.post)],['Opinions to fellows',fmt(x.op)]],.7);
   const drugs=[...new Set(x.rop.map(r=>r.drug))];
   tab('ROP (retinopathy of prematurity)',['Measure','Count'],[['Babies seen in OPD',fmt(x.ropB)],['ROP visits in OPD',fmt(x.ropV)],['Telescreening cases',fmt(x.tele)],['Babies treated',fmt(x.ropT)],['Injections given',fmt(x.rop.length-las(x.rop))],['Lasers given',fmt(las(x.rop))]],.7);
   tab('ROP treatments by type',['Treatment','Count','Eyes'],drugs.map(n=>{const l=x.rop.filter(r=>r.drug===n);return[n,fmt(l.length),fmt(l.reduce((a,r)=>a+(r.eye==='B'?2:1),0))]}),.6);
   tab('ROP month by month',['Month','Babies','Visits','Telescreening','Injections','Lasers'],Z.filter(m=>m.q.ropV||m.q.tele||m.q.rop.length).map(m=>[mon(m.a),fmt(m.q.ropB),fmt(m.q.ropV),fmt(m.q.tele),fmt(m.q.rop.length-las(m.q.rop)),fmt(las(m.q.rop))]),.2)}
  // ---- time ----
  if(on('time')){big('Time and re-exams');tab('',['Measure','Value','Based on'],[['Average exam',mi(x.exA),pl(x.ex[1],'timed exam')],['Exam with indentation',mi(x.exIA),pl(x.exI[1],'timed exam')],['Exam without indentation',mi(x.exNA),pl(x.exN[1],'timed exam')],['Time between patients',mi(x.btA),pl(x.bt[1],'gap')],['Time per patient, entry to entry',mi(x.tp[1]?x.tp[0]/x.tp[1]:null),pl(x.tp[1],'gap')],['Utilisation',x.util===null?'–':Math.round(x.util)+'%','exams and re-exams'],['Re-examined patients',fmt(x.reP),pct(x.reP,x.seen)+' of patients'],['Average re-exam',mi(x.rtA),pl(x.rt[1],'timed re-exam')],['Total re-exam time',hm(x.rt[0]/60),'of '+pl(x.re,'re-exam')],['Share of exam time on re-exams',pct(x.rt[0],x.ex[0]+x.rt[0]),'timed exams only']],.44,{b:1})}
  // ---- away ----
  if(on('away')){big('Other duties and time away');const r=Object.entries(F.aw);if(!r.length)para('No time away was entered in this period.',10,MU);else{tab('',['Reason','Times','Whole days','Time','Patients missed'],r.map(([n,q])=>[n,fmt(q.n),fmt(q.whole),hm(q.min),fmt(q.miss)]),.3);note('Patients who came while I was away are taken out of my expected share. A whole day counts as the full work day.')}}
  // ---- money ----
  if(o.money){big('Money');const g=(n,a,b)=>{const r=[n,rs(a[0]),rs(a[1]),rs(sum2(a))];r.bold=b;return r};tab('',['','Paying','Free','Both'],[g('OPD advised',M.adv[0]),g('OPD confirmed',M.con[0]),g('OT advised, no earlier OPD advice',M.adv[1]),g('OT confirmed',M.con[1]),g('ROP advised, no earlier OPD advice',M.adv[2]),g('ROP confirmed',M.con[2]),g('Total advised',T3(M.adv),1),g('Total confirmed',T3(M.con),1)],.4);note('Investigations, drugs and glasses count as advised and confirmed at once. Injections, lasers and surgeries count as advised on the day of the advice, and as confirmed on the day they are done.')}
  // ---- days to note ----
  if(F.low.length){big('Days to note');para(pl(F.low.length,'day')+' below fair share or with totals missing.',10,MU);F.low.slice(0,90).forEach(r=>{const nl=r.note?wrap(r.note,9,Wd-12).slice(0,4):[];room(20+nl.length*12);T(L,y+10,day(r.d),10,{b:1});T(L+85,y+10,fmt(r.n)+' seen, '+r.exp+' expected',10);T(L+Wd,y+10,r.why,10,{r:1,f:AM});nl.forEach((l,i)=>T(L+12,y+23+i*12,l,9,{f:MU}));y+=19+nl.length*12;path([[L,y-3],[L+Wd,y-3]],LN,.5)});if(F.low.length>90){T(L,y+10,'Showing the latest 90 days.',9,{f:MU});y+=16}y+=14}
  // ---- weeks ----
  if(on('weekly')&&F.weeks.length){big('Week by week');tab('',['Week from','Days','Patients','Exams','My share','Fair','Surplus','Surgeries'],F.weeks.map(k=>[day(k.a),fmt(k.n),fmt(k.q.seen),fmt(k.q.seen+k.q.re),one(k.q.share),one(k.q.fair),k.q.cnt?sg(k.q.seenC-k.q.exp):'–',fmt(k.q.surg.length)]),.2,{z:9})}
  // ---- how it is worked out: always there ----
  big('How the figures are worked out',160);
  [['Unique patients','are counted once a day by hospital number. Re-exams are extra visits by the same patient on the same day.'],['Fair share','divides each day’s OPD patients by the doctors present. A medical officer counts '+Q.w.mo+', a fellow '+Q.w.fe+' and I count '+Q.w.me+'. Patients who came while I was away are not counted.'],['Workload ratio','is the patients I saw divided by the number expected. Within '+x.ba+'% either side counts as fair.'],['Opinions and telescreening:','each opinion to a fellow and each ROP telescreening case adds '+Q.w.cr+' of a patient, only where the report says so.'],['Other doctors’ average','is one pooled figure for everyone else, not for any single doctor.'],['Days counted:','days with no OPD total, with totals for time away missing, or left out are not in the fair share. '+fmt(off(x))+' were not counted in this period.'+(x.est.length?' On '+pl(x.est.length,'day')+' the patients present were estimated from the hours.':'')],['Times','run from typing the hospital number to saving. Exams under '+F.st.mi+' seconds or over '+F.st.ig+' minutes, re-exams under '+F.st.mr+' seconds and gaps over '+F.st.ig+' minutes are ignored.'],['Surgical results','are judged at 6 months for each eye, by a set definition for each diagnosis. Vision worse means 2 lines or more. Planned steps such as oil removal are not resurgery. Oil still in is not a full success. A drop in vision only from cataract is ignored.'],['Complications','are graded mild, moderate or severe, mostly by the published CORDS scale for detachment surgery. Those during surgery are kept apart. A new detachment or rebleed that already decides the result is not counted again. Cataract is shown separately.'],['Money','uses the price in force on the day of the advice.'],['All figures','are entered by me. They measure the amount of work, not its quality. No patient numbers are included.']].forEach(([a,b],i)=>{if(a==='Money'&&!o.money)return;const l=wrap(a+' '+b,9.5,Wd-26);room(l.length*13+4);box(L,y+5,3,3,A);l.forEach((s,j)=>{if(!j){T(L+10,y+9.5,a,9.5,{b:1});const w=width(a+' ',9.5,1);const s1=s.slice(a.length+1);T(L+10+w,y+9.5,s1,9.5,{f:MU})}else T(L+10,y+9.5+j*13,s,9.5,{f:MU})});y+=l.length*13+4});
 }else if(which==='Workload'){
  head('Workload',Q.span);
  const big=Q.s.ratio===null?'–':+Q.s.ratio.toFixed(2)+'×',hx=L+width(big,58,1)+18;T(L,y+44,big,58,{b:1,f:A});T(hx,y+22,'fair share '+Q.lab,15,{b:1});T(hx,y+40,fmt(Q.seenC)+' patients seen on counted days, '+fmt(Q.exp)+' expected',11,{f:MU});y+=70;
  stats([s.seen&&[fmt(Q.uniq),'Unique patients'+(Q.chg?', '+Q.chg:'')],s.vs&&[Q.vs,'Of other doctors’ average'],Q.s.ratio!==null&&[(Q.sur>0?'+':'')+fmt(Math.abs(Q.sur)),'Patients '+(Q.sur<0?'below':'above')+' fair share'],s.surg&&[fmt(Q.surg),'Surgeries on '+Q.od+(Q.od===1?' day':' days')],s.exams&&[fmt(Q.ex),'Exams, with '+fmt(Q.re)+' re-exams'],s.exams&&[Q.rt,'Spent on re-exams'],s.rop&&[fmt(Q.rb),'ROP babies, '+Q.rv+' visits'],s.rop&&[fmt(Q.rt2),'ROP treatments']]);
  if(o.money){T(L,y+10,'Money',12,{b:1});T(L+Wd,y+10,Q.adv+' advised · '+Q.conf+' confirmed',11,{b:1,r:1});y+=30}
  const drop=[!s.seen&&'Patients seen',!s.vs&&'Me vs others',!s.surg&&'Surgeries'];
  full(Q.six&&share);full(Q.six&&s.seen&&pats);
  pairs([!yo&&Q.cmp&&table('Compared with the month before',[Q.cmp[0],Q.cmp[1].filter(r=>!drop.includes(r[0]))],.34),yo,s.away&&Q.away.length&&table('Time away from OPD',[['','Times','Time','Missed'],Q.away],.3)]);
  const note='Fair share divides each day’s OPD total by the doctors present: a medical officer counts '+Q.w.mo+', a fellow '+Q.w.fe+'. Patients who came while I was away are not counted. '+(s.vs?'Other doctors’ average is a pooled figure for the group. ':'')+Q.cntT+(Q.bad.length?' Totals not entered: '+Q.bad.slice(0,8).map(([d])=>+d.slice(8)+' '+MF[d.slice(5,7)-1].slice(0,3)).join(', ')+(Q.bad.length>8?' and '+(Q.bad.length-8)+' more':'')+'. These days are not in the fair share.':'')+(Q.est.length?' Estimated days share out the OPD total by the hours before I left.':'')+' '+(s.emr&&Q.s.emrDays?'Hospital EMR count for the same period: '+fmt(Q.emr)+'. ':'')+'All data is self-entered.';
  const ls=wrap(note,9.5,Wd);room(30+ls.length*13);y=Math.max(y,776-ls.length*13);path([[L,y],[L+Wd,y]],LN,.7);T(L,y+16,'How this is worked out',9.5,{b:1});ls.forEach((l,i)=>T(L,y+30+i*13,l,9.5,{f:MU}));
 }else{
  head('Surgical and clinical record',Q.span);
  stats([[fmt(E.surg),'Surgeries'],[fmt(E.inj),'Injections advised'],s.comp&&E.cn&&[E.cp.toFixed(1)+'%','Moderate or severe complications, '+E.c+' of '+E.cn+(E.cn===1?' eye':' eyes')],s.comp&&E.fu&&[E.rpp.toFixed(1)+'%','Repeat surgery, '+E.rp+' of '+E.fu],s.rop&&[fmt(Q.rt2),'ROP treatments: '+E.ri+' injections, '+E.lz+' lasers'],s.rop&&[fmt(Q.rb),'ROP babies seen, '+Q.rv+' visits'],s.op&&[fmt(Q.op),'Opinions given to fellows']]);
  const nc=E.nc.slice(0,15).map(([d,a])=>[a,MF[d.slice(5,7)-1].slice(0,3)+' '+d.slice(0,4)]),half=Math.ceil(nc.length/2),cases={h:26+half*19.5,draw(x0,yy){const w=(Wd-30)/2;T(x0,yy+11,'Notable cases'+(E.nc.length>15?', latest 15':''),12,{b:1});nc.forEach(([a,c],i)=>{const x=x0+(i<half?0:w+30),q=yy+30+i%half*19.5;T(x,q,a,10,{w:w-60});T(x+w,q,c,10,{r:1,f:MU})})}};
  const las=table('Lasers',[['','Advised'],E.la.map(a=>a.slice(0,2))],.7);
  const p0=pg,few=(l,n)=>l.length>n?[...l.slice(0,n-1),['Others',l.slice(n-1).reduce((a,r)=>a+r[1],0)]]:l,col=(a,x)=>{let q=y;pg=p0;a.filter(Boolean).forEach(k=>{if(q+k.h>800){pg++;if(!pages[pg])pages.push([]);q=56}k.draw(x,q,(Wd-30)/2);q+=k.h+18});return[pg,q]};
  [pg,y]=[col([s.type&&E.ty.length&&hbars('Surgeries by type',few(E.ty,12)),s.inj&&E.ia.length&&table('Injections',[['','Advised'],E.ia.map(a=>a.slice(0,2))],.7),yo],L),col([s.diag&&E.dg.length&&hbars('Surgeries by diagnosis',few(E.dg,12)),s.inj&&E.la.length&&las],L+(Wd+30)/2)].sort((a,b)=>b[0]-a[0]||b[1]-a[1])[0];
  if(s.res&&E.surg&&rN(Q.o.all)){[table('Results at 6 months',[['',...rH],rA(Q.o)],.28),table('Results by diagnosis',[['',...rH],rD(Q.o)],.28)].forEach(k=>{room(k.h);k.draw(L,y,Wd);y+=k.h+4});wrap(rT(Q.o),9,Wd).forEach(l=>{room(14);T(L,y+9,l,9,{f:MU});y+=12.5});y+=14}
  {const l=s.comp&&E.surg?cpT(E.k):[];if(l.length){l.forEach(([t,h,q,w])=>{const k=table(t,[h,q],w);room(k.h);k.draw(L,y,Wd);y+=k.h+4});wrap(cpN(E.k),9,Wd).forEach(z=>{room(14);T(L,y+9,z,9,{f:MU});y+=12.5});y+=14}}
  if(s.note&&nc.length){room(cases.h);cases.draw(L,y);y+=cases.h+18}
 }
 if(o.svg)return pages.map((p,i)=>(SV[i]||[]).join('')+(pages.length>1?`<text x="${L+Wd}" y="${H-26}" font-size="9" text-anchor="end" fill="${MU}">${i+1}</text>`:''));
 const obj=['<</Type/Catalog/Pages 2 0 R>>','',...['Helvetica','Helvetica-Bold'].map(f=>`<</Type/Font/Subtype/Type1/BaseFont/${f}/Encoding/WinAnsiEncoding>>`)],kids=[];
 pages.forEach((p,i)=>{if(pages.length>1)p.push(`BT /F1 9 Tf ${rgb(MU)} rg ${n(L+Wd-10)} 26 Td (${i+1}) Tj ET`);const c=p.join('\n'),k=obj.length+1;kids.push(k+' 0 R');obj.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${k+1} 0 R>>`,`<</Length ${c.length}>>\nstream\n${c}\nendstream`)});
 obj[1]=`<</Type/Pages/Kids[${kids.join(' ')}]/Count ${kids.length}>>`;
 let f='%PDF-1.4\n';const off=[];obj.forEach((b,i)=>{off.push(f.length);f+=`${i+1} 0 obj\n${b}\nendobj\n`});const xr=f.length;
 f+=`xref\n0 ${obj.length+1}\n0000000000 65535 f \n${off.map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${obj.length+1}/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`;
 return Uint8Array.from(f,c=>c.charCodeAt(0));
}


// ============ PART 4: logging screens ============
// start() draws the app inside el. host is supplied by the phone: save, replaceAll, download, check, useCode, goBack ...
function start(el,host,data,opt){
opt=opt||{};
const FRESH=!(data&&data.kv&&data.kv.set);
let TODAY=ymdOf(Date.now()),D=fill(data||emptyData());
const ac=new AbortController(),sig=ac.signal,listen=(t,e,f)=>t.addEventListener(e,f,{signal:sig}),phone=host.mode==='phone';
if(!document.getElementById('css-app')){const s=document.createElement('style');s.id='css-app';document.head.append(s)}document.getElementById('css-app').textContent=CSS;

const P={
 back:'<path d="M15 5l-7 7 7 7"/>',right:'<path d="M9 5l7 7-7 7"/>',down:'<path d="M6 9l6 6 6-6"/>',up:'<path d="M12 19V5M6 11l6-6 6 6"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
 patient:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',surgery:'<path d="M4 20l6-6"/><path d="M9 11l9-8c2 3 2 6-1 9l-4 4z"/>',
 todo:'<path d="M4 6l1.5 1.5L8 5"/><path d="M4 13l1.5 1.5L8 12"/><path d="M12 6.5h8M12 13.5h8M12 20h8M5 20h1"/>',
 day:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>',
 workload:'<path d="M5 20v-7M12 20V5M19 20v-10"/>',excellence:'<path d="M12 4l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z"/>',detail:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 configure:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',log:'<path d="M5 4h14v16H5z"/><path d="M9 9h6M9 13h6"/>',
 leave:'<path d="M13 4H6v16h7"/><path d="M10 12h10M16 8l4 4-4 4"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',close:'<path d="M6 6l12 12M18 6L6 18"/>',
 share:'<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v7h14v-7"/>',search:'<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',link:'<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
 cal:'<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 10h16M8 4v4M16 4v4"/>',refresh:'<path d="M19 12a7 7 0 1 1-2-5l2 2"/><path d="M19 4v5h-5"/>',trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',clock:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'};
P.star=P.excellence;P.today=P.day;P.opd=P.log;P.money=P.detail;P.trends=P.todo;P.full=P.share;
const ic=(n,s=22,fill='none')=>`<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${P[n]}</svg>`;
const iris=(s=72)=>`<svg class="iris" aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" fill="#DFECEF" stroke="#1D5C6C" stroke-width="3"/><g stroke="#8FB3BD" stroke-width="1.8" stroke-linecap="round">${Array.from({length:20},(_,i)=>{const a=i*Math.PI/10,r=i%2?17:19;return `<path d="M${(32+Math.cos(a)*r).toFixed(1)} ${(32+Math.sin(a)*r).toFixed(1)}L${(32+Math.cos(a)*23.5).toFixed(1)} ${(32+Math.sin(a)*23.5).toFixed(1)}"/>`}).join('')}</g><g class="pu"><circle cx="32" cy="32" r="11" fill="#17252C"/></g><circle cx="37" cy="27" r="2.6" fill="#fff"/></svg>`;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let H=[];const on=f=>`data-h="${H.push(f)-1}"`,inp=f=>`data-i="${H.push(f)-1}"`;
const DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dm=d=>{const[y,m,x]=d.split('-');return +x+' '+MN[m-1]+(y===TODAY.slice(0,4)?'':' '+y)},wd=d=>DN[new Date(d+'T12:00').getDay()]+' '+dm(d);
const digits=(s,n)=>s.replace(/\D/g,'').slice(0,n);
const pill=(l,o,f,c='')=>`<button type="button" class="pill ${o?'on':''} ${c}" aria-pressed="${!!o}" ${on(f)}>${l}</button>`;
const seg=(items,cur,f,c='',al)=>`<div class="seg ${c}" role="group"${al?` aria-label="${al}"`:''}>${items.map(x=>{const[l,v,a]=Array.isArray(x)?x:[x,x];return `<button type="button"${a?` aria-label="${a}"`:''} aria-pressed="${cur===v}" ${on(()=>f(v))}>${l}</button>`}).join('')}</div>`;
const eye=(v,f,need)=>seg([['R','R','Right eye'],['L','L','Left eye'],['B','B','Both eyes']],v,f,'eye'+(need?' need':''),'Eye');
const lab=(t,x='')=>`<div class="lab"><h2>${t}</h2>${x}</div>`,lk=(t,f)=>`<button type="button" class="lk" ${on(f)}>${t}</button>`;
const grp=(...x)=>`<section class="grp">${x.join('')}</section>`,box=x=>`<div class="box">${x}</div>`;
const li=(l,r,s='')=>`<div class="li"><div class="f1"><div>${l}</div>${s?`<div>${s}</div>`:''}</div>${r}</div>`;
const lib=(l,r,s,f)=>`<button type="button" class="li" ${on(f)}><div class="f1"><div>${l}</div>${s?`<div>${s}</div>`:''}</div><span class="row g6 mu">${r}${ic('right',18)}</span></button>`;
const step=(v,f,by=1,min=0,c='',n='')=>`<div class="step ${c}"><button type="button" aria-label="${n} less" ${on(()=>f(Math.max(min,+(v-by).toFixed(2))))}>${ic('minus',c?26:18)}</button><b aria-live="polite">${v}</b><button type="button" aria-label="${n} more" ${on(()=>f(+(v+by).toFixed(2)))}>${ic('plus',c?26:18)}</button></div>`;
const sw=(o,f,l)=>`<button type="button" class="sw" role="switch" aria-label="${esc(l)}" aria-checked="${!!o}" ${on(f)}><i></i></button>`;
const sel=(v,opts,f,l,c='',st='')=>`<span class="sel ${c}" style="${st}"><select aria-label="${l}" ${inp(e=>f(e.value))}>${opts.map(o=>`<option value="${esc(o)}" ${o===v?'selected':''}>${c==='va'&&o==='Not taken'?'Add':esc(o)}</option>`).join('')}</select>${ic('down',16)}</span>`;
const date=(v,f,l='Date',max=TODAY)=>`<label class="dt ${v!==TODAY?'past':''}">${ic('cal',18)}<span>${v===TODAY?'Today':dm(v)}</span><input type="date" aria-label="${l}" value="${v}" ${max?`max="${max}"`:''} ${inp(e=>e.value&&f(e.value))}></label>`;
const nin=(id,v,f,ph='–',w=110,n=4)=>`<input id="${id}" class="in num" style="width:${w}px" inputmode="numeric" autocomplete="off" placeholder="${ph}" value="${esc(v)}" ${inp(e=>f(digits(e.value,n)))}>`;
const lin=(id,l,x)=>`<label class="li" for="${id}"><span>${l}</span>${x}</label>`;
const top=(t,s='')=>`<div class="row" style="align-items:flex-start"><div class="f1"><h2 id="dlg" style="font-size:22px;line-height:1.25;font-weight:600;color:var(--ink)">${t}</h2>${s?`<div class="s mu">${s}</div>`:''}</div><button type="button" class="ib" style="background:var(--seg);margin:-6px 0 0" aria-label="Close" ${on(close)}>${ic('close',20)}</button></div>`;
const sheet=x=>`<div class="scrim" data-scrim><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="dlg">${x}</div></div>`;

const KIND={Injections:'inj',Lasers:'las',Surgeries:'sur'},EN={R:'right',L:'left',B:'both eyes'},E1={R:'right eye',L:'left eye',B:'both eyes'};
// S is what the screen is showing; D (visits, surg, rop, days, kv) is what is stored. DB is another name for D.
const START={modeless:0};
const S={wide:false,route:'patient',sheet:null,mode:D.kv.set.mode||'Paying',st:null,q:0,checking:false,v:null,g:null,draft:{},asked:'',
 d:TODAY,nt:{t:'Free',x:''},r:{per:'This month',xper:'All time',load:null,ready:{},m:11,money:false,yoy:false,mon:false,sal:false,tper:'This financial year',fper:'This financial year',sec:{monthly:true,compare:true,casemix:true,time:true,away:true,emr:true,weekly:false},fnotes:true,pv:null,pvb:false,pvz:false,tg:'Month',mg:'Month',mc:'Both',item:'Patients and exams',itemG:'',tn:0,mn:0,to:'',upd:''},
 c:{mod:'',kind:'Injections',nw:null,item:'',nof:false,pay:'',free:'',sit:1,start:TODAY,saved:false,...at(D.kv.fair,TODAY),scr:'Workload',s1:'',sm:TODAY.slice(0,7),sed:null,salS:false,bkErr:''}};
let DB=D,DAYS=D.days,LISTS=D.kv.lists,RU=null;
const SETK=['pres','fu','po','pod','ig','mi','mr','mg','rd','h1','h2','h3','n1','n2','sal','bkd','late','bkNo'];
const pullSet=()=>SETK.forEach(k=>S.c[k]=D.kv.set[k]),sync=()=>{SETK.forEach(k=>D.kv.set[k]=S.c[k]);D.kv.set.mode=S.mode};
pullSet();S.off=D.kv.off;S.hide=D.kv.hide;RU=Rules(D);
const prNow=n=>D.kv.prices[n]?at(D.kv.prices[n],TODAY):null;
let ID=0;const nid=()=>'e'+Date.now().toString(36)+(ID++%1296).toString(36).padStart(2,'0')+Math.floor(Math.random()*46656).toString(36).padStart(3,'0');
const visit=(uhid,date,time,o)=>({id:nid(),uhid,date,time,pay:'Paying',pin:'',inv:[],tr:[],vaR:'Not taken',vaL:'Not taken',ind:false,rop:false,gp:false,drugs:[],note:'',star:false,...o});
const fmt=n=>Number(n).toLocaleString('en-IN');
// a day with nothing saved yet starts with the staff numbers of the last saved day before it
const newDay=d=>{let l='';for(const k in DAYS)if(k<d&&k>l)l=k;const s=DAYS[l]||{mo:5,fe:4};return{op:0,rop:'',tot:'',mo:s.mo,fe:s.fe,emr:'',notes:[],away:[]}};
const day=d=>DAYS[d]||newDay(d),dayW=d=>DAYS[d]||(DAYS[d]=newDay(d));
const away=()=>(DAYS[TODAY]||{away:[]}).away.find(x=>x.k==='Left'&&!x.to&&!x.rest)||null;
const offToday=()=>{const x=DAYS[TODAY];return!!x&&(x.out||x.away.some(a=>a.k==='Whole day'))};
const isLate=()=>{const n=now24();return DB.visits.length>0&&n>S.c.h3&&n<S.c.h2&&S.c.late!==TODAY&&!RU.visitsOn(TODAY).length&&!(DAYS[TODAY]||{away:[]}).away.length};
const blankV=(date=TODAY)=>({id:null,uhid:'',date,pay:S.mode,pin:'',inv:[],tr:[],vaR:'Not taken',vaL:'Not taken',ind:false,rop:false,gp:false,re:false,drugs:[],note:'',star:false,more:false,all:false,ok:'',t0:0});
const blankG=(rop,date=TODAY)=>({id:null,rop:!!rop,uhid:'',date,pay:S.mode,pin:'',type:'',drug:'',n:1,eye:'',dx:'',dxo:'',note:'',star:false,oth:'',amt:'',ok:'',t0:0});
S.v=blankV();S.g=blankG();

const shown=k=>LISTS[k].filter(x=>!S.off[k+x]);
const up=(o,x)=>{Object.assign(o,x);render()};
// ---- saving: the form clears at once, saving goes on behind it. One job() is one all-or-nothing write to the phone. ----
const TOUCH=new Set(),touch=id=>TOUCH.add(id),SNAP={visits:new Map(),surg:new Map(),rop:new Map(),days:new Map(),kv:new Map()},KVK=['lists','off','hide','prices','fair','set'];
const strip=x=>JSON.stringify(x,(k,v)=>k==='now'?undefined:v);
const RECENT=()=>addD(TODAY,-60),eachSmall=f=>{const r=RECENT();DB.visits.forEach(x=>x.date>=r&&f('visits',x.id,x));DB.surg.forEach(x=>f('surg',x.id,x));DB.rop.forEach(x=>f('rop',x.id,x));for(const d in DAYS)f('days',d,DAYS[d]);KVK.forEach(k=>f('kv',k,D.kv[k]))};
const snapAll=()=>{for(const s in SNAP)SNAP[s].clear();TOUCH.clear();eachSmall((s,k,x)=>SNAP[s].set(k,strip(x)))};
snapAll();if(FRESH)SNAP.kv.clear(); // no settings saved yet: the first save writes them all
let CHAIN=Promise.resolve();
function changes(){const out=[],had={surg:new Set(),rop:new Set(),days:new Set(),visits:new Set()};sync();
 const put=(s,k,x)=>{const j=strip(x);if(SNAP[s].get(k)!==j)out.push({s,k,v:JSON.parse(j),j});if(had[s])had[s].add(k)};
 eachSmall(put);
 if(TOUCH.size)DB.visits.forEach(x=>{if(TOUCH.has(x.id)&&!had.visits.has(x.id))put('visits',x.id,x)});
 TOUCH.forEach(k=>{if(!had.visits.has(k)&&!had.surg.has(k)&&!had.rop.has(k))out.push({s:'visits',k,v:null})});
 for(const s of['visits','surg','rop','days'])for(const k of SNAP[s].keys())if(!had[s].has(k)&&!out.some(c=>c.s===s&&c.k===k)&&(s!=='visits'||!DB.visits.some(x=>x.id===k)))out.push({s,k,v:null});
 return out}
const flush=()=>{if(S.view||host.mode==='laptop')return Promise.resolve();const p=CHAIN.then(()=>{const c=changes(),t=[...TOUCH];TOUCH.clear();if(!c.length)return;return host.save(c.map(({s,k,v})=>({s,k,v}))).then(()=>{c.forEach(x=>x.v===null?SNAP[x.s].delete(x.k):SNAP[x.s].set(x.k,x.j))},e=>{t.forEach(k=>TOUCH.add(k));throw e})});CHAIN=p.catch(()=>{});return p};
let T0,T5;const say=(k,t,undo)=>{clearTimeout(T0);S.st={k,t,undo};if(k==='saved')T0=setTimeout(()=>{S.st=null;render()},undo?6000:3000);render()};
const attempt=(done,undo)=>{clearTimeout(T5);T5=setTimeout(()=>say('saving','Saving'),300);flush().then(()=>{clearTimeout(T5);S.q=0;say('saved',done,undo)},e=>{clearTimeout(T5);S.err=String(e&&e.message||e);say('fail',(S.q>1?S.q+' changes not saved':'Not saved')+', tap to retry')})};
const job=(done,undo)=>{if(S.view)return;relink();S.q++;S.last={done,undo};render();attempt(done,undo)};
const retry=()=>attempt(S.last.done,S.last.undo);
const quiet=()=>{relink();render();flush().catch(()=>{S.q++;S.last={done:'Saved'};say('fail','Not saved, tap to retry')})};

const statbar=()=>S.st?`<div class="stat ${S.st.k}" role="status">${S.st.k==='saving'?iris(22):S.st.k==='saved'?ic('check',18):''}${S.st.k==='fail'?`<button type="button" class="b" style="min-height:44px" ${on(retry)}>${S.st.t}</button>`:`<span>${S.st.t}</span>`}${S.st.k==='saved'&&S.st.undo?lk('Undo',()=>{const u=S.st.undo;S.st=null;u();job('Undone')}):''}</div>`:'';
// ---- records ----
const seen=d=>RU.dayStat(d).seen;
const hist=u=>{const o=RU.of(u),m=k=>x=>({k,x});return[...o.v.map(m('v')),...o.s.map(m('s')),...o.r.map(m('r'))].sort((a,b)=>b.x.date.localeCompare(a.x.date)||(b.x.ts||0)-(a.x.ts||0))};
const trT=t=>t.name+(t.eye?' '+t.eye:'');
const dxT=x=>x.dx==='Others'&&x.dxo?'Others: '+x.dxo:dxN(x.dx)||'';
const recT=({k,x})=>k==='v'?[x.post?'Post-op visit':'',...x.inv,...x.tr.map(t=>trT(t)+(t.done?', done':', advised')),x.rop?'ROP baby':'',x.gp?'Gp':'',x.reLog&&x.reLog.length?(x.reLog.length>1?x.reLog.length+' re-exams':'Re-exam'):''].filter(Boolean).join(' · ')||'No details':k==='s'?[x.type+' '+x.eye,dxT(x),x.cx?'Complex':'',x.fu&&x.fu.lost?'Lost to follow-up':resT(x)].filter(Boolean).join(' · '):x.drug+' '+x.eye+(x.drug==='PRP laser'?' · '+x.n+(x.n>1?' sittings':' sitting'):'');
const KN={v:'OPD visit',s:'Surgery',r:'ROP treatment'};
const advice=(u,d,kinds)=>RU.of(u).v.filter(v=>v.date<=d).flatMap(v=>v.tr.filter(t=>!t.done&&!RU.LINK.has(t)&&kinds.includes(t.k)).map(t=>({v,t})));
const find=q=>{const m={};[...DB.visits,...DB.surg,...DB.rop].forEach(x=>{if(x.uhid.includes(q)&&(!m[x.uhid]||m[x.uhid].date<x.date))m[x.uhid]=x});return Object.values(m).sort((a,b)=>(b.uhid.endsWith(q)-a.uhid.endsWith(q))||b.date.localeCompare(a.date))};
const fresh=f=>f.id?false:!!(f.uhid||f.dx||f.type||f.drug||(f.tr&&f.tr.length)||(f.inv&&f.inv.length));
let T1;const typeU=(f,x)=>{f.uhid=digits(x,10);f.ok='';clearTimeout(T1);S.checking=f.uhid.length>3;render();if(f.uhid.length===10)f.t0=f.t0||Date.now();else f.t0=0;if(S.checking)T1=setTimeout(()=>{S.checking=false;if(f.uhid.length===10&&hist(f.uhid).length)choose(f,f.uhid);render()},250)};
// a UHID already saved for that day opens that entry again, keeping anything ticked so far
const reopen=(f,u)=>{const p=DB.visits.filter(v=>v.uhid===u&&v.date===f.date).sort((a,b)=>(b.ts||0)-(a.ts||0))[0];if(!p)return false;
 const x=JSON.parse(JSON.stringify(p)),or=(a,b)=>[...a,...b.filter(y=>!a.includes(y))];
 x.inv=or(x.inv,f.inv);x.drugs=or(x.drugs,f.drugs);x.tr=[...x.tr,...f.tr.filter(t=>!x.tr.some(y=>y.name===t.name))];['ind','gp','rop','star'].forEach(k=>x[k]=x[k]||f[k]);
 ['vaR','vaL'].forEach(k=>{if(f[k]!=='Not taken')x[k]=f[k]});x.pin=f.pin||x.pin;x.note=x.note||f.note;
 const seenOnly=p.post&&!p.startAt&&!(p.reLog||[]).length; // added from the post-op list and not examined yet
 S.draft.v=blankV(f.date);S.v={...blankV(),...x,ok:u,t0:f.t0,re:p.date===TODAY&&!seenOnly};S.st=null;return true};
const choose=(f,u)=>{clearTimeout(T1);S.checking=false;if(f===S.v&&!f.id){f.t0=f.t0||Date.now();if(reopen(f,u)){render();toTop();return}}const h=hist(u),l=h[0];f.uhid=u;f.ok=u;f.t0=f.t0||Date.now();if(!f.pin)f.pin=(h.find(x=>x.x.pin)||{x:{}}).x.pin||'';
 if(f===S.v);
 else if(!f.rop){const a=advice(u,f.date,['Surgeries'])[0];if(a&&!f.type){f.type=a.t.name;f.eye=a.t.eye}}
 else{const a=advice(u,f.date,['Injections','Lasers'])[0];if(a&&!f.drug){const n=a.t.k==='Lasers'?'PRP laser':a.t.name;if(LISTS['ROP treatments'].includes(n)){f.drug=n;f.eye=a.t.eye}}}
 render()};
const edit=(k,x)=>{const key=k==='v'?'v':'g',f=S[key];if(!f.id)S.draft[key]=f;
 if(k==='v')S.v={...blankV(),...JSON.parse(JSON.stringify(x)),ok:x.uhid,t0:Date.now(),more:!!(x.note||x.drugs.length||(x.reLog&&x.reLog.length))};
 else S.g={...blankG(k==='r'),...JSON.parse(JSON.stringify(x)),rop:k==='r',ok:x.uhid};
 S.st=null;go(k==='v'?'patient':'surgery')};
const leaveEdit=key=>{const f=S[key];S[key]=S.draft[key]||(key==='v'?blankV():blankG(f.rop));delete S.draft[key]};
const relink=()=>{sync();RU=Rules(D)};
// ---- shared parts of the two forms ----
const kebab=()=>S.wide||S.view?'':`<button type="button" class="ib" aria-label="Menu" ${on(()=>open({t:'menu'}))}>${ic('menu',24)}</button>`;
const doneOn=(t,from,x)=>{t.dd=x<from?from:x};
const markDone=x=>{x.t.done=!x.t.done;x.t.now=x.t.done;x.t.dd=x.t.done?TODAY:'';touch(x.v.id);job(x.t.done?'Marked done':'Changed back',()=>{x.t.done=!x.t.done;x.t.now=x.t.done;x.t.dd=x.t.done?TODAY:'';touch(x.v.id)})};
const doneDate=x=>date(x.t.dd||TODAY,d=>{doneOn(x.t,x.v.date,d);touch(x.v.id);job('Date changed')},'Date it was done').replace('class="dt past','class="dt').replace('class="dt','style="min-height:36px" class="dt');
const advTile=x=>x.t.done?`<div class="tip"><span>${esc(x.t.name)}, ${EN[x.t.eye]}, done</span>${doneDate(x)}</div>`:`<button type="button" class="tip" ${on(()=>markDone(x))}><span>${esc(x.t.name)}, ${EN[x.t.eye]}, advised</span>Mark done</button>`;
const uhidCard=(f,key)=>{const h=f.ok?hist(f.uhid).filter(r=>r.x.id!==f.id):[],m=!f.id&&!f.ok&&f.uhid.length>3&&!S.checking?find(f.uhid):[],full=f.uhid.length===10;
 const vis=h.filter(r=>r.k==='v').length,su=h.length-vis;
 const hint=f.id?'':S.checking?'Checking…':f.ok?'Last here '+dm((h[0]||{x:f}).x.date):full?'New patient':f.uhid?f.uhid.length+' of 10 digits':'';
 return `<section class="card" style="gap:8px;padding-bottom:10px"><div class="row g8" style="justify-content:space-between">${seg(['Free','Paying'],f.pay,x=>{f.pay=x;if(!f.id)S.mode=x;S.v.id||(S.v.pay=S.mode);S.g.id||(S.g.pay=S.mode);render()},'',"Hospital type, stays until changed").replace('class="seg ','style="flex:0 1 190px" class="seg ')}${date(f.date,x=>up(f,{date:x}),key==='v'?'Visit date':'Date of surgery')}</div>
 <div class="row" style="align-items:flex-end"><label class="fld f1" for="uhid"><span>UHID<span class="${f.ok?'ac':''}" aria-live="polite">${hint}</span></span><input id="uhid" class="num" style="font-size:27px;letter-spacing:.02em" inputmode="numeric" autocomplete="off" placeholder="Any 4 digits" value="${f.uhid}" ${f.id?'readonly':''} ${inp(e=>typeU(f,e.value))}></label><label class="fld" style="width:64px" for="pin"><span>PIN</span><input id="pin" class="num" inputmode="numeric" autocomplete="off" placeholder="–" value="${esc(f.pin)}" ${inp(e=>up(f,{pin:digits(e.value,8)}))}></label></div>
 ${m.length?`<div class="drop">${m.slice(0,5).map(x=>`<button type="button" class="li" ${on(()=>choose(f,x.uhid))}><div class="f1"><div class="num b">${x.uhid.replace(f.uhid,`<span class="ac">${f.uhid}</span>`)}</div><div>${dm(x.date)}${x.dx?' · '+esc(dxT(x)):''}</div></div><span class="mu">${ic('right',18)}</span></button>`).join('')}${m.length>5?`<div class="li s mu">${m.length-5} more. Type another digit.</div>`:''}</div>`:''}
 ${!m.length&&!f.ok&&!f.id&&!S.checking&&f.uhid.length>3&&!full?`<div class="s mu">No match yet. Type all 10 digits for a new patient.</div>`:''}
 ${h.length?`<div class="drop"><button type="button" class="li s" style="min-height:44px;color:var(--a);font-weight:600" ${on(()=>open({t:'hist',u:f.uhid}))}><span>${[vis&&vis+' earlier visit'+(vis>1?'s':''),su&&su+(su>1?' operations':' operation')].filter(Boolean).join(' · ')}</span>${ic('right',18)}</button></div>`:''}</section>`};
const saveBar=(f,miss,parts,label,f1)=>`<div class="save"><div class="in2"><div class="row g8"><p class="f1 s ${miss&&f.uhid?'amb':'mu'}" aria-live="polite" style="line-height:1.35">${esc(miss||parts.filter(Boolean).join(' · '))}</p>${f.rop&&f===S.g?'':`<button type="button" class="ib" style="width:48px;height:48px;background:${f.star?'var(--t)':'var(--g)'};color:${f.star?'var(--a)':'var(--mu)'}" aria-label="Notable case" aria-pressed="${f.star}" ${on(()=>up(f,{star:!f.star}))}>${ic('star',22,f.star?'currentColor':'none')}</button>`}<button type="button" class="pri" ${on(()=>{if(miss){say('saved',miss);return}f1()})}>${label}</button></div></div></div>`;
const editNote=(key,what)=>{const f=S[key];return `<div class="note i" style="align-items:center;padding:6px 8px 6px 16px"><span class="f1"><b class="b">Saved ${what}</b>, ${dm(f.date)}</span><button type="button" class="ib" aria-label="Delete this entry" ${on(()=>open({t:'del',key}))}>${ic('trash',20)}</button><button type="button" class="pill act" ${on(()=>{leaveEdit(key);render()})}>Cancel</button></div>`};
const pickRow=(l,v,f)=>`<button type="button" class="li" ${on(f)}><span class="mu">${l}</span><span class="row g6"><span class="${v?'b':'mu'}">${v?esc(v):'Choose'}</span><span class="mu">${ic('right',18)}</span></span></button>`;
// ---- Patient visit ----
// today's two counters. They belong to the day, not to the patient on the form, so saving a patient leaves them alone.
const counters=()=>{const d=day(TODAY),set=k=>x=>{dayW(TODAY)[k]=x;auto()};return `<section class="card" style="padding:12px 16px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px"><div><div class="s mu">Opinions today</div><div style="margin-left:-4px">${step(d.op,set('op'),1,0,'','Opinions')}</div></div><label for="ro1"><span class="s mu" style="display:block">ROP telescreening today</span><input id="ro1" class="in num l" style="width:100%" inputmode="numeric" autocomplete="off" placeholder="0" value="${esc(d.rop)}" ${inp(e=>set('rop')(digits(e.value,4)))}></label></section>`};
function viewPatient(){const f=S.v,n=seen(f.date);
 // older advice also shows when today's entry is opened again
 const old=f.ok&&(!f.id||f.date===TODAY)?RU.of(f.uhid).v.filter(v=>v.date<f.date).sort((a,b)=>b.date.localeCompare(a.date)):[],prev=f.id?[]:old;
 const op=f.ok&&!f.id?RU.of(f.uhid).s.filter(x=>x.date<f.date).map(x=>{const b=prev.find(v=>v.date<=x.date)||{};return{v:{id:x.id,date:x.date,vaR:b.vaR||'Not taken',vaL:b.vaL||'Not taken'},x,t:{name:x.type,eye:x.eye,get res(){return x.res},set res(r){x.res=r}}}}):[];
 const rl=[...prev.flatMap(v=>v.tr.filter(t=>t.done&&!t.now&&t.k==='Surgeries').map(t=>({v,t}))),...op].sort((a,b)=>b.v.date.localeCompare(a.v.date)),rs=rl.find(x=>!x.t.res)||rl[0],ads=old.flatMap(v=>v.tr.filter(t=>(!t.done||t.now)&&!RU.LINK.has(t)).map(t=>({v,t}))),adN=ads.filter(x=>!x.t.done).length;
 const po=f.ok&&!f.id?RU.of(f.uhid).s.filter(inPost):[];
 const noEye=f.tr.find(t=>!t.eye),miss=!f.uhid?'Enter the UHID':f.uhid.length<10?(f.uhid.length>3&&!S.checking&&find(f.uhid).length?'Pick a match, or type all 10 digits':'UHID needs 10 digits'):noEye?'Choose an eye for '+noEye.name:'';
 const parts=[f.pay,...f.inv,...f.tr.map(t=>t.name+' '+EN[t.eye]+(t.done?', done':'')),f.ind&&'Indentation',f.rop&&'ROP baby',f.re&&'Re-exam',f.gp&&'Gp issued',...f.drugs];
 const inv=shown('Investigations'),hd=`<header class="hd">${kebab()}<div class="f1"><h1>${f.id?'Edit visit':'New patient'}</h1><button type="button" class="sub" ${on(()=>open({t:'day',d:f.date}))}>${f.date===TODAY?'Today':dm(f.date)} · ${n} seen${ic('right',14)}</button></div><button type="button" class="pill ${away()?'tint':'act'}" style="padding:0 14px" ${on(()=>open({t:away()?'back':'leave',r:shown('Away reasons')[0]||'Other',a:'',b:''}))}>${ic('leave',18)}${away()?'I’m back':'I’m leaving'}</button></header>`;
 const pre=S.c.pres.length?grp(lab('Presets'),`<div class="pills">${S.c.pres.map(p=>pill(esc(p.n),preOn(f,p),()=>{if(preOn(f,p)){f.inv=f.inv.filter(x=>!p.inv.includes(x));f.tr=f.tr.filter(t=>!p.tr.some(y=>y.k===t.k&&y.name===t.name));f.drugs=f.drugs.filter(x=>!p.drugs.includes(x));if(p.gp)f.gp=false;render();return}const added=[];p.inv.forEach(x=>f.inv.includes(x)||f.inv.push(x));p.tr.forEach(t=>{if(!f.tr.some(y=>y.name===t.name)){const x=tr(t.k,t.name,'',0,t.n);f.tr.push(x);added.push(x)}});p.drugs.forEach(x=>f.drugs.includes(x)||f.drugs.push(x));if(p.gp)f.gp=true;added.length?open({t:'preeye',l:added}):render()})).join('')}</div>`):'';
 const a=counters()+(f.id?'':topLine(f))+uhidCard(f,'v')+(rs||ads.length||po.length?`<div class="t2">${po.map(x=>`<button type="button" class="tip" ${on(()=>discharge([x]))}><span>Post-op: ${esc(x.type)}, ${EN[x.eye]}</span>Discharge</button>`).join('')}${rs?`<button type="button" class="tip" ${on(()=>rs.x?openCheck(rs.x,true):open({t:'result',v:rs.v,tr:rs.t,...(rs.t.res||{va:'Not taken',c:'None',re:'No'})}))}><span>Last ${esc(rs.t.name)}</span>${rs.t.res?'Result added':'Add result'}</button>`:''}${ads.length>2?`<button type="button" class="tip" ${on(()=>open({t:'adv',l:ads}))}><span>${ads.length} treatments advised</span>${adN===ads.length?'Mark done':adN?adN+' left to mark':'All done'}</button>`:ads.map(advTile).join('')}</div>`:'')
 +pre
 +grp(lab('Investigations'),`<div class="pills">${inv.map(x=>pill(x,f.inv.includes(x),()=>up(f,{inv:tog(f.inv,x)}))).join('')}</div>`);
 const b=''
 +grp(lab('Treatment'),`<div class="t3">${Object.keys(KIND).map(k=>{const t=f.tr.filter(x=>x.k===k);return `<button type="button" class="tb ${t.length?'on':''}" ${on(()=>open({t:'treat',k}))}><b>${k==='Surgeries'?'Surgery':k}</b>${t.length?t.map(x=>`<span class="${x.eye?'':'amb b'}">${esc(x.name)} ${x.eye?'<b style="display:inline">'+x.eye+'</b>':'· eye?'}${x.done?' · done':''}</span>`).join(''):`<span class="mu">Add</span>`}</button>`}).join('')}</div>`,
 f.tr.length?`<div class="t2">${['R','L'].map(e=>`<div class="row g8" style="background:var(--w);border-radius:22px;padding-left:16px"><span class="s mu" style="white-space:nowrap">Vision <b class="b" style="color:var(--ink)">${e}</b></span>${sel(f['va'+e],VA,x=>up(f,{['va'+e]:x}),(e==='R'?'Right':'Left')+' eye vision, today','va','flex:1;min-width:0')}</div>`).join('')}</div>`:'')
 +grp(`<div class="pills">${pill('Indentation',f.ind,()=>up(f,{ind:!f.ind}))}${pill('Gp issued',f.gp,()=>up(f,{gp:!f.gp}))}${pill('ROP baby',f.rop,()=>up(f,{rop:!f.rop}))}</div>`,
 `<div class="card">${lab('Drugs')}<div class="pills">${shown('Drugs').map(x=>`${pill(x,f.drugs.includes(x),()=>up(f,{drugs:tog(f.drugs,x)}))}`).join('').replace(/class="pill  "/g,'class="pill " style="background:var(--g)"')}</div><label class="fld" for="vn"><span>Note</span><input id="vn" autocomplete="off" placeholder="Anything to remember" value="${esc(f.note)}" ${inp(e=>up(f,{note:e.value}))}></label>${preOf(f)?`<div class="li" style="min-height:44px;padding:6px 0 0"><span class="mu">Use these choices again</span>${lk('Save as preset',()=>open({t:'preset',n:preOf(f)}))}</div>`:''}</div>`);
 const save=saveBar(f,miss,parts,f.id?'Update':'Save and next',saveV);
 const n2=(f.reLog||[]).length,nb=f.id?editNote('v','visit')+(f.date===TODAY||n2?`<div class="card">${f.date===TODAY?`<div class="li" style="min-height:52px;padding:0"><div class="f1"><div class="b">Re-exam</div><div class="s mu">${f.re?'Counted and timed when you tap Update':'Correction only. Not counted'}</div></div>${sw(f.re,()=>up(f,{re:!f.re}),'Re-exam')}</div>`:''}${n2?`<div class="s mu">${n2} re-exam${n2>1?'s':''} already recorded ${lk('Remove last',()=>{f.reLog=f.reLog.slice(0,-1);render()})}</div>`:''}</div>`:''):'';
 return{body:hd+nb+(S.wide?`<div class="two"><div class="col">${a}</div><div class="col">${b}${save}</div></div>`:a+b),foot:S.wide?'':save}}
// a preset is on when everything in it is ticked; tapping it then takes those items off again
const preOn=(f,p)=>(p.inv.length||p.tr.length||p.drugs.length||p.gp)&&p.inv.every(x=>f.inv.includes(x))&&p.tr.every(t=>f.tr.some(y=>y.k===t.k&&y.name===t.name))&&p.drugs.every(x=>f.drugs.includes(x))&&(!p.gp||f.gp);
const preOf=f=>[...f.inv,...f.tr.map(t=>t.name),...f.drugs,f.gp&&'Gp'].filter(Boolean).join(' + ');
const tog=(l,x)=>l.includes(x)?l.filter(y=>y!==x):[...l,x];
function saveV(){const f=S.v,{more,all,ok,t0,re,...x}=f,now=Date.now(),sec=t0?Math.round((now-t0)/1000):null;
 if(f.id){const i=DB.visits.findIndex(v=>v.id===f.id),old=DB.visits[i],tm=x.date===ymdOf(now)&&t0;if(re)x.reLog=[...(x.reLog||[]),tm?{t:t0,x:sec}:{t:null,x:null}];DB.visits[i]=x;touch(x.id);leaveEdit('v');job(re?'Re-exam saved':'Updated',()=>{DB.visits[DB.visits.findIndex(v=>v.id===x.id)]=old;touch(x.id)})}
 else{const n=new Date();x.id=nid();x.time=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');x.ts=now;if(x.date===ymdOf(now)&&t0){x.startAt=t0;x.sec=sec}if(re)x.reLog=[{t:null,x:null}];DB.visits.push(x);touch(x.id);S.v=blankV(f.date);relink();job('Saved. Ready for patient '+(seen(f.date)+1),()=>{DB.visits=DB.visits.filter(v=>v.id!==x.id);touch(x.id);if(!fresh(S.v)&&!S.v.id)S.v=f})}
 toTop()}
// ---- Surgery and ROP treatment ----
function viewSurgery(){const f=S.g,what=f.rop?f.drug:f.type;
 const adv=f.ok&&!f.id?advice(f.uhid,f.date,!f.rop?['Surgeries']:!f.drug?['Injections','Lasers']:/laser/i.test(f.drug)?['Lasers']:['Injections']):[],same=f.ok?RU.of(f.uhid)[f.rop?'r':'s'].filter(x=>x.date===f.date&&x.id!==f.id):[];
 const miss=!f.uhid?'Enter the UHID':f.uhid.length<10?(f.uhid.length>3&&!S.checking&&find(f.uhid).length?'Pick a match, or type all 10 digits':'UHID needs 10 digits'):!what?'Choose the '+(f.rop?'treatment':'surgery'):!f.eye?'Choose an eye':!f.rop&&!f.dx?'Choose a diagnosis':!f.rop&&!f.id&&!icOk(f)?'Complication during surgery: No or Yes?':'';
 const hd=`<header class="hd">${kebab()}<div class="f1"><h1 ${S.wide?'':'style="font-size:20px"'}>${f.id?'Edit ':'New '}${f.rop?'ROP treatment':'surgery'}</h1><button type="button" class="sub" ${on(()=>open({t:'cases',rop:f.rop}))}>${f.rop?'All treatments':'All surgeries'}${ic('right',14)}</button></div>${f.id?'':`<button type="button" class="pill act" style="padding:0 12px 0 14px;gap:4px" ${on(()=>{const d=S.g;S.g=S.draft.other||blankG(!f.rop);S.draft.other=d;render()})}>${f.rop?'Surgery':'ROP treatment'}${ic('right',16)}</button>`}</header>`;
 const a=(f.id||f.rop?'':lineBtn('check3',checks()))+uhidCard(f,'g')+(adv.length?`<div class="note" role="status">${ic('link',20)}<span>${adv.map(x=>`<b class="b">${dm(x.v.date)}: ${esc(trT(x.t))} advised.</b>`).join(' ')} Saving links ${adv.length>1?'them':'it'}, so nothing is counted twice.</span></div>`:'')+(same.length?`<div class="note" role="status">${ic('clock',20)}<span><b class="b">${same.map(x=>esc(x.type||x.drug)+', '+EN[x.eye]).join(' and ')}: already saved for this date.</b></span></div>`:'');
 const b=box((f.rop?pickRow('Treatment',f.drug,()=>open({t:'pick',l:'ROP treatment',k:'ROP treatments',f,p:'drug'})):pickRow('Surgery',f.type,()=>open({t:'pick',l:'Surgery',k:'Surgeries',f,p:'type'})))
  +(f.drug==='PRP laser'&&f.rop?`<div class="li"><span class="mu">Sittings</span>${step(f.n,x=>up(f,{n:x}),1,1,'','Sittings')}</div>`:'')
  +`<div class="li"><span class="mu">Eye</span>${eye(f.eye,x=>{icEye(f,x);up(f,{eye:x})})}</div>`
  +(f.rop?'':pickRow('Diagnosis',dxN(f.dx),()=>open({t:'pick',l:'Diagnosis',k:'Surgery diagnoses',f,p:'dx'})))
  +(f.dx==='Others'&&!f.rop?`<label class="li" for="dxo"><span class="mu">Which diagnosis</span><input id="dxo" class="in l f1" autocomplete="off" placeholder="Details" value="${esc(f.dxo||'')}" ${inp(e=>up(f,{dxo:e.value}))}></label>`:'')
  +(f.type==='Others'&&!f.rop?`<label class="li" for="oth"><span class="mu">Which surgery</span><input id="oth" class="in l f1" autocomplete="off" placeholder="Details" value="${esc(f.oth)}" ${inp(e=>up(f,{oth:e.value}))}></label>`+lin('oa','<span class="mu">Amount, ₹</span>',nin('oa',f.amt,x=>up(f,{amt:x}),'–',110,7)):'')
  +(f.rop?'':`<div class="li"><span class="mu">Late or complex presentation</span>${sw(f.cx,()=>up(f,{cx:!f.cx}),'Late or complex presentation')}</div>`+(f.cx?`<label class="li" for="cxn"><span class="mu">What was complex</span><input id="cxn" class="f1" style="height:44px;text-align:right" autocomplete="off" placeholder="Optional" value="${esc(f.cxn||'')}" ${inp(e=>up(f,{cxn:e.value}))}></label>`:'')+icRow(f)+(f.id?pickRow('6-month check',f.fu&&f.fu.lost?'Lost to follow-up':hasRes(f)?resT(f):due(f)?'Result needed':'Due '+dm(moveM(f.date,6)),()=>openCheck(f,false)):''))
  +`<label class="li" for="gn"><span class="mu">Note</span><input id="gn" class="f1" style="height:44px;text-align:right" autocomplete="off" placeholder="Optional" value="${esc(f.note)}" ${inp(e=>up(f,{note:e.value}))}></label>`);
 const save=saveBar(f,miss,[f.pay,what+' '+(EN[f.eye]||''),f.rop?'':dxT(f)],f.id?'Update':'Save and next',saveG);
 const nb=f.id?editNote('g',f.rop?'ROP treatment':'surgery'):'';
 return{body:hd+nb+(S.wide?`<div class="two"><div class="col">${a}</div><div class="col">${b}${save}</div></div>`:a+b),foot:S.wide?'':save}}
function saveG(){const f=S.g,{ok,rop,t0,...x}=f,T=rop?'rop':'surg';
 if(f.id){const i=DB[T].findIndex(v=>v.id===f.id),old=DB[T][i];DB[T][i]=x;leaveEdit('g');job('Updated',()=>{DB[T][DB[T].findIndex(v=>v.id===x.id)]=old})}
 else{if(!rop)x.cx=!!x.cx;x.id=nid();x.ts=Date.now();DB[T].push(x);S.g=blankG(rop,f.date);job('Saved. Ready for the next one',()=>{DB[T]=DB[T].filter(v=>v.id!==x.id);if(!fresh(S.g)&&!S.g.id)S.g=f})}
 toTop()}
function delRec(key){const f=S[key],T=key==='v'?'visits':f.rop?'rop':'surg',i=DB[T].findIndex(x=>x.id===f.id),old=DB[T][i];DB[T].splice(i,1);touch(old.id);leaveEdit(key);close();job('Deleted',()=>{DB[T].splice(i,0,old);touch(old.id)});toTop()}
// ---- the two lists after surgery ----
const ago=d=>Math.round((new Date(TODAY+'T12:00')-new Date(d+'T12:00'))/864e5),due=s=>TODAY>=moveM(s.date,6);
// Post-op patients stay on the list every day until discharged. Surgeries before POST0 had already left it under the old 7-day rule.
const POST0='2026-12-22',inPost=s=>!s.stop&&s.date>=POST0&&s.date<=TODAY,seenT=u=>DB.visits.some(v=>v.uhid===u&&v.date===TODAY),people=l=>new Set(l.map(s=>s.uhid)).size;
const pinOf=x=>x.pin||(RU.of(x.uhid).v.filter(v=>v.pin).sort((a,b)=>b.date.localeCompare(a.date))[0]||{}).pin||'';
const postL=()=>offToday()?[]:DB.surg.filter(s=>inPost(s)&&s.date<TODAY).sort((a,b)=>b.date.localeCompare(a.date));
const discharge=l=>{l.forEach(x=>x.stop=TODAY);job(l.length>1?l.length+' discharged':'Discharged',()=>l.forEach(x=>{delete x.stop}))};
// ---- the 6-month result. fu.e holds one result for each eye operated: r 'S' success, 'Q' qualified, 'F' failure, and w which kind where it matters ----
const RN={S:'Success',Q:'Qualified success',F:'Failure'},RD0=['Retina on, after oil removal or with no oil used. Vision same or better','Retina on with oil still in, or macula on with peripheral SRF, or vision worse','Redetachment that involves the macula or needs surgery'];
const DEFS={RRD:RD0,TRD:RD0,CMRD:RD0,'re RD':['Retina on, after oil removal or with no oil used','Retina on with oil still in, or macula on with peripheral SRF','Redetachment, also under oil'],
 VH:['Retina on, no rebleed. Vision same or better','Rebleed that settled without surgery, or vision worse','Rebleed not clearing, resurgery or detachment'],
 MH:['Hole closed, type 1. Vision same or better','Type 2 closure, or closed but vision worse','Never closed, reopened or detached'],
 ERM:['Contour better. Vision same or better','Contour better but vision worse','Contour unchanged, resurgery or detachment'],
 SOR:['Retina on, with no redetachment, rebleed or resurgery','Macula on with peripheral SRF, or rebleed that cleared without surgery, or vision worse, or redetachment after 3 months','Redetachment within 3 months, or rebleed needing surgery at any time'],
 SFIOL:['Vision 6/9 or better, or the eye’s best possible. IOL centred','Vision worse than that, or IOL decentred with the optic in the visual axis','IOL resurgery or detachment'],
 Endoph:['Infection cleared, retina on, vision 3/60 or better','Infection cleared, eye not shrunken, vision worse than 3/60','Phthisis, detachment, infection not controlled, or eye removed'],
 'Cortex / nuc drop':['No resurgery. Vision 6/12 or better, or the eye’s best possible','No resurgery. Vision worse than that','Detachment or resurgery'],
 'Vit lavage':['No rebleed, retina on','Rebleed that cleared or spares the macula','Rebleed blocking vision, or resurgery']};
DEFS.Rebleed=DEFS['Vit lavage'];
const defOf=x=>DEFS[x.dx]||['The aim of the surgery was met','Met in part','Not met, or resurgery needed'];
// where the kind of result is asked for
const WHY6=(dx,r)=>dx==='SOR'&&r==='Q'?[['Late redetachment','late'],['Another reason','other']]:dx==='SOR'&&r==='F'?[['Redetachment','rd'],['Rebleed','bleed'],['Other','other']]:dx==='Endoph'&&r==='F'?[['Eye saved','saved'],['Eye removed','gone']]:null;
const eyesOf=x=>x.eye==='B'?['R','L']:[x.eye||'R'],hasRes=x=>!!(x.fu&&x.fu.e&&eyesOf(x).every(e=>x.fu.e[e])),resT=x=>!hasRes(x)?'':eyesOf(x).map(e=>(x.eye==='B'?E1[e]+' ':'')+(x.eye==='B'?RN[x.fu.e[e].r].toLowerCase():RN[x.fu.e[e].r])).join(', ').replace(/^./,c=>c.toUpperCase());
// oil removal and a secondary lens are planned steps, not resurgery
const PLAN=['Silicon oil removal','PPL + SFIOL','Scleral fixation of IOL'],after=x=>RU.of(x.uhid).s.filter(y=>y.id!==x.id&&y.date>x.date&&(y.eye==='B'||x.eye==='B'||y.eye===x.eye)).sort((a,b)=>a.date.localeCompare(b.date));
// a result already given is asked about again when an unplanned surgery was logged on that eye later on
const newOp=x=>hasRes(x)&&!eyesOf(x).every(e=>x.fu.e[e].r==='F')&&after(x).some(y=>!PLAN.includes(y.type)&&y.date>x.fu.on&&!(x.fu.ok||[]).includes(y.id));
const needs=x=>(due(x)&&!hasRes(x)&&!(x.fu&&x.fu.lost))||newOp(x);
const checks=()=>DB.surg.filter(needs).sort((a,b)=>a.date.localeCompare(b.date));
// from the list the answer is saved at once; from an entry being edited it is saved with Update
// ---- complications. Severity mostly follows CORDS, the scale for detachment surgery. Where it depends, the choices are listed instead of a number ----
const GN3=['Mild','Moderate','Severe'],G3=GN3.map((l,i)=>[l,i+1]);
const DUR=[['Lens touch',[['Capsule intact',1],['Capsule breached',2]]],['Iatrogenic retinal break',1],['PFCL or oil under the retina',2],['Dropped lens fragment or IOL',2],['Suprachoroidal haemorrhage',[['Macula not involved',2],['Macula involved',3]]],['Subretinal bleed at the macula',3],['Other',G3]];
const AFT=[['Raised IOP, on drops',1],['Raised IOP, needed surgery',2],['Lasting hypotony',[['No macular folds',2],['Macular folds',3]]],['Neovascular glaucoma',3],['Macular oedema',1],['New macular hole',2],['New retinal detachment',2,['RRD','TRD','CMRD','re RD','SOR']],['Vitreous haemorrhage',[['Settled without surgery',1],['Needed surgery',2]],['VH','Vit lavage','Rebleed','SOR']],['Uveitis, not infective',1],['Endophthalmitis',3,['Endoph']],['Corneal decompensation',2],['IOL decentred',1],['IOL dislocated',2],['Buckle exposure or infection',2],['Unexplained vision loss',2],['Phthisis',3],['Other',G3]];
const CATS=[['No','N'],['Yes','Y'],['Already operated','O'],['Not phakic before surgery','X']];
const icOk=f=>!!(f.ic&&eyesOf(f).every(e=>f.ic[e])),cpTx=(x,m)=>eyesOf(x).map(e=>m&&m[e]&&m[e].length?(x.eye==='B'?E1[e]+': ':'')+m[e].map(c=>c.n==='Other'&&c.x?c.x:c.n).join(', '):'').filter(Boolean).join('. ').replace(/^./,c=>c.toUpperCase());
// the answer moves with the eye when the eye is corrected; for both eyes each needs its own
const icEye=(f,e)=>{if(!f.ic)return;const o=f.ic,k=Object.keys(o);if(e==='B'){f.ic=k.length&&k.every(q=>!o[q].length)?{R:[],L:[]}:{...o}}else if(e&&!o[e]&&k.length===1)f.ic={[e]:o[k[0]]};else if(e&&o[e])f.ic={[e]:o[e]}};
const icRow=f=>{const ok=icOk(f),tx=ok?cpTx(f,f.ic):'';return `<div class="li"><span class="mu">Complication during surgery</span>${seg(['No','Yes'],!ok?'':tx?'Yes':'No',v=>{if(v==='No')up(f,{ic:Object.fromEntries(eyesOf(f).map(e=>[e,[]]))});else open({t:'ic',f,m:JSON.parse(JSON.stringify(f.ic&&Object.values(f.ic).some(l=>l.length)?f.ic:{}))})},'','Complication during surgery')}</div>`+(tx?pickRow('',tx,()=>open({t:'ic',f,m:JSON.parse(JSON.stringify(f.ic))})):'')};
// buttons for one eye. l: the list so far, undefined until answered
const cpPick=(D0,l,set,dx,id)=>`<div class="pills">${pill('None',l&&!l.length,()=>set([]))}${D0.filter(d=>!(d[2]&&d[2].includes(dx))||(l||[]).some(c=>c.n===d[0])).map(([n,g])=>{const o=(l||[]).some(c=>c.n===n);return pill(n,o,()=>set(o?l.filter(c=>c.n!==n):[...(l||[]),{n,g:Array.isArray(g)?0:g}]))}).join('')}</div>`
 +(l||[]).map(c=>{const d=D0.find(q=>q[0]===c.n),v=d&&Array.isArray(d[1]);return v?`<div class="card" style="gap:8px"><span class="b">${c.n}</span>${c.n==='Other'?`<input id="${id}ot" class="in l" style="width:100%" aria-label="Which complication" placeholder="Which one" autocomplete="off" value="${esc(c.x||'')}" ${inp(e=>{c.x=e.value;render()})}>`:''}${seg(d[1],c.g,g=>{c.g=g;render()},'',c.n)}</div>`:''}).join('');
const cpMiss=(x,m)=>{for(const e of eyesOf(x)){const l=m[e],w=x.eye==='B'?', '+E1[e]:'';if(!l)return 'Choose complications, or None'+w;const c=l.find(c=>!c.g);if(c)return c.n+': choose one of the options'+w}return ''};
const cpEye=(x,t,e)=>x.eye==='B'?t+', '+E1[e]:t;
// the single answer that versions before 2.5 read
const cpOld=(x,m)=>{const l=eyesOf(x).flatMap(e=>m[e]||[]).map(c=>c.n);return !l.length?'None':l.includes('Endophthalmitis')?'Endophthalmitis':l.some(n=>n.startsWith('Raised IOP'))?'Raised IOP':l.includes('Vitreous haemorrhage')?'Haemorrhage':'Other'};
const openCheck=(x,now)=>{const o=x.fu||x.res||{};open({t:'check',x,now,e:JSON.parse(JSON.stringify((x.fu&&x.fu.e)||{})),lost:!!(x.fu&&x.fu.lost),c:o.c||'',cp:JSON.parse(JSON.stringify((x.fu&&x.fu.cp)||{})),cat:{...((x.fu&&x.fu.cat)||{})},re:o.re||'',note:(x.fu&&x.fu.note)||''})};
const lineBtn=(t,n)=>n.length?`<button type="button" class="note i b" style="align-items:center;width:100%;min-height:48px;padding:10px 16px;text-align:left" ${on(()=>open({t,l:n,did:{}}))}><span class="f1">${t==='post'?(k=>k?`${k} post-op patient${k>1?'s':''} to see today`:'Post-op patients all seen. Discharge any?')(people(n.filter(x=>!seenT(x.uhid)))):`6-month checks to enter: ${n.length}`}</span>${ic('right',18)}</button>`:'';
const daysTo=d=>d?ago(d):999,bkText=()=>S.c.bkd?(ago(S.c.bkd)?ago(S.c.bkd)+(ago(S.c.bkd)>1?' days ago':' day ago'):'today'):'never';
const bkDue=()=>S.c.rd>0&&daysTo(S.c.bkd||RU.first||TODAY)>=(host.safe===false?1:S.c.rd); // never backed up: count from the first entry
const ask=(q,s,no,yes)=>`<div class="note i" role="status" style="flex-direction:column;align-items:stretch;gap:10px;padding:14px 16px"><div><b class="b">${q}</b>${s?`<div class="s">${s}</div>`:''}</div><div class="t2">${[no,yes].map(([l,f],i)=>`<button type="button" class="pill ${i?'fill':''}" style="justify-content:center" ${on(f)}>${l}</button>`).join('')}</div></div>`;
// one line at a time at the top of the patient form
const topLine=f=>{const p=postL();
 if(isLate())return ask('Did you start late today?','',['No',()=>{S.c.late=TODAY;quiet()}],['Yes',()=>{S.c.late=TODAY;quiet();S.d=TODAY;go('today',{t:'aw',i:-1,x:{k:'Late',r:'',f:S.c.h1,to:now24(),a:'0',b:'',n:''},dt:TODAY})}]);
 const aw=away();if(aw&&S.asked!==aw.f&&fresh(f))return ask('Are you back?','You are still marked away for '+esc(aw.r)+', since '+aw.f+'.',['Still away',()=>{S.asked=aw.f;render()}],['I’m back',()=>open({t:'back',b:''})]);
 if(p.some(x=>!seenT(x.uhid)))return lineBtn('post',p);
 return bkDue()&&S.c.bkNo!==TODAY&&DB.visits.length?`<div class="note i" style="align-items:center;padding:4px 4px 4px 16px"><button type="button" class="f1 b" style="text-align:left;min-height:44px" ${on(()=>go('configure/backup'))}>${S.c.bkd?'Last backup was '+bkText():'No backup yet'}</button><button type="button" class="pill act" ${on(()=>go('configure/backup'))}>Back up</button><button type="button" class="ib" aria-label="Hide until tomorrow" ${on(()=>{S.c.bkNo=TODAY;quiet()})}>${ic('close',18)}</button></div>`:lineBtn('post',p)};
const didRow=(s,x,t)=>`<span class="row g8 s mu" role="status">${ic('check',18)}<span class="f1">${t}</span>${lk('Undo',()=>{s.did[x.id].undo();delete s.did[x.id];job('Changed back')})}</span>`;
// ---- Today, and any earlier day ----
let T2;const auto=()=>{relink();render();clearTimeout(T2);T2=setTimeout(()=>{T2=0;job('Saved')},700)};
const fixes=()=>{const o=[];for(let i=0;i<60;i++){const d=addD(TODAY,-i);if(!RU.first||d<RU.first)break;const D=DAYS[d]||{away:[],tot:''};if(D.out||D.away.some(x=>x.k==='Whole day'))continue;const w=D.away.filter(x=>x.k!=='Whole day'),op=DB.surg.some(s=>s.date===d);
 const y=op&&!D.away.length?'Surgery logged, but no time away':i&&w.some(x=>x.f&&!x.to&&!x.rest)?'No return time':RU.dayShare(d,1).why==='check'?'Away totals are more than the day’s total':w.some(x=>x.a===''&&!byHours(x,D)||(x.b===''&&!x.rest&&(x.to||i)))?'OPD totals missing for time away':w.some(x=>byHours(x,D))?'Estimated from hours. Add the OPD total when you left':i&&D.tot===''&&seen(d)&&RU.dayShare(d,1).why==='total'?'Total OPD missing':'';if(y)o.push([d,y])}return o};
const byHours=(x,d)=>x.k==='Left'&&x.rest&&x.a===''&&+d.tot>0&&!!x.f,leftOnly=(x,d)=>x.k==='Left'&&x.rest&&x.a!==''&&d.tot==='';
const missed=(x,d)=>{const e=x.rest?d.tot:x.b;return x.a!==''&&e!==''?Math.max(0,e-x.a):null};
const awT=(x,d)=>{const m=missed(x,d);return x.k==='Whole day'?'Whole day':(x.f||'Start missing')+(x.rest?', rest of the day':x.to?' to '+x.to:', not back yet')+' · '+(m!==null?m+' patients missed':leftOnly(x,d)||(x.k==='Left'&&!x.to&&!x.rest&&x.a!=='')?'OPD total '+x.a+' when leaving':byHours(x,d)?'estimated from hours':'totals missing')};
const fy=d=>+d.slice(5,7)>=4?+d.slice(0,4):d.slice(0,4)-1;
const indCard=d=>{const n=f=>RU.sum(f,d).ind;return grp(lab('Indentations'),box([[d===TODAY?'Today':dm(d),RU.dayStat(d).ind],['That week',n(wk(d))],['Financial year '+fy(d)+'–'+String(fy(d)+1).slice(2),n(fy(d)+'-04-01')]].map(([l,v])=>li(l,`<span class="b">${fmt(v)}</span>`)).join('')))};
const band=(x,ba)=>x>1+ba/100?'Above fair share':x<1-ba/100?'Below fair share':'Within fair share';
const emrT=(e,n)=>e===null?'':`This app has ${n}. `+(e===n?'They match':e>n?`${e-n} more in the EMR`:`${n-e} more in this app`)+(e?', '+pc1(n/e*100)+' captured':'');
function viewToday(){const d=day(S.d),past=S.d!==TODAY,q=RU.dayStat(S.d),n=q.seen,t=+d.tot,y=RU.dayShare(S.d,n),here=S.d,keep=()=>{DAYS[here]=d},put=k=>x=>{d[k]=x;keep();auto()};
 const mi=a=>a[1]?(a[0]/a[1]/60).toFixed(1)+' min':'–',sur=x=>sg(Math.round(x))+Math.abs(Math.round(x)),rows=l=>box(l.filter(Boolean).map(([a,b,c])=>li(a,`<span class="b" style="text-align:right">${b}</span>`,c)).join(''));
 const nav=`<header class="hd">${kebab()}<div class="f1"><h1>${past?'Past day':'Today'}</h1><button type="button" class="sub" ${on(()=>open({t:'day',d:S.d}))}>${n} seen${ic('right',14)}</button></div><button type="button" class="ib mu" aria-label="Day before" ${on(()=>up(S,{d:addD(S.d,-1)}))}>${ic('back',20)}</button>${date(S.d,x=>up(S,{d:x}),'Day').replace('class="dt','style="background:'+(past?'var(--ab)':'var(--w)')+'" class="dt')}<button type="button" class="ib mu" aria-label="Day after" ${past?'':'disabled style="opacity:.3"'} ${on(()=>up(S,{d:addD(S.d,1)}))}>${ic('right',20)}</button></header>`;
 const fx=fixes(),bar=(fx.length?`<button type="button" class="note b" style="align-items:center;width:100%;min-height:48px;padding:10px 16px;text-align:left" ${on(()=>open({t:'fix'}))}><span class="f1">${fx.length} ${fx.length>1?'days':'day'} to fix</span>${ic('right',18)}</button>`:'')+(past?`<div class="note" style="align-items:center;padding:6px 8px 6px 16px"><span class="f1"><b class="b">Viewing ${wd(S.d)}</b></span><button type="button" class="pill act" ${on(()=>up(S,{d:TODAY}))}>Back to today</button></div>`:'');
 // ---- what is entered ----
 const why=d.out?'This day is left out of your figures.':y.ok?`${band(n/y.exp,y.ba)}. You saw ${n}, and your fair share is ${Math.round(y.exp)}.`+(y.est==='hours'?` Estimated: about ${y.P} of the ${t} patients came before you left, going by hours. Add the OPD total when you left to make it exact.`:y.est==='left'?` No total for the day yet, so this uses the ${y.T} patients there were when you left.`:''):y.why==='away'?'You were away. This day is not counted.':y.why==='missing'?'Add the missing totals for time away to see your fair share.':y.why==='check'?'The totals for time away add up to more than the day’s total. Please check them.':'Add the total to see your fair share.';
 const op0=past?null:away(),still=op0&&d.tot!==''?`<div class="note"><div class="f1"><b class="b">Still marked away for ${esc(op0.r)}, since ${op0.f}</b><div class="s" style="margin:2px 0 10px">Did you come back to OPD?</div><div class="t2"><button type="button" class="pill" style="justify-content:center" ${on(()=>{op0.rest=true;job('Away for the rest of the day',()=>{op0.rest=false})})}>Did not return</button><button type="button" class="pill fill" style="justify-content:center" ${on(()=>open({t:'aw',i:d.away.indexOf(op0),x:{...op0}}))}>I came back</button></div></div></div>`:'';
 const end=grp(lab('End of day'),box(lin('tot','Total OPD, all doctors',nin('tot',d.tot,put('tot')))+`<div class="li"><span>Medical officers, with me</span>${step(d.mo,put('mo'),1,1,'','Medical officers')}</div><div class="li"><span>Fellows</span>${step(d.fe,put('fe'),1,0,'','Fellows')}</div><p class="note i b" style="margin:4px 0 12px;padding:12px 14px" aria-live="polite">${why}</p>`),still);
 const e=numOr(d.emr),emr=grp(lab('Hospital EMR'),box(`<label class="li" for="emr"><span class="f1"><span style="display:block">EMR count</span>${e===null?'':`<span class="s mu" style="display:block">${emrT(e,n)}</span>`}</span>${nin('emr',d.emr,put('emr'))}</label>`));
 const past2=past?grp(lab('Counted that day'),box(`<div class="li"><span>Opinions to fellows</span>${step(d.op,put('op'),1,0,'','Opinions')}</div>`+lin('ro','ROP telescreening cases',nin('ro',d.rop,put('rop'),'0')))):'';
 const notes=grp(lab('Daily notes'),box(d.notes.map((x,i)=>`<div class="li"><div class="f1"><div>${x.x?esc(x.x):x.t}</div>${x.x&&x.t?`<div>${x.t}</div>`:''}</div><button type="button" class="ib mu" style="margin-right:-12px" aria-label="Delete note" ${on(()=>{const o=d.notes[i];d.notes.splice(i,1);keep();job('Note deleted',()=>d.notes.splice(i,0,o))})}>${ic('trash',18)}</button></div>`).join('')
  +`<div class="li" style="flex-direction:column;align-items:stretch;padding:12px 0;gap:10px">${seg(['Free',['Paying new','Paying new'],['Paying review','Paying review']],S.nt.t,x=>up(S.nt,{t:S.nt.t===x?'':x}),'','Note type').replace(/<button/g,'<button style="padding:0 4px"')}<div class="row g8"><input id="nt" class="in l f1" autocomplete="off" aria-label="Note" placeholder="Note, optional" value="${esc(S.nt.x)}" ${inp(e=>up(S.nt,{x:e.value}))}><button type="button" class="pill tint" ${on(()=>{if(!S.nt.t&&!S.nt.x.trim())return;d.notes.push({t:S.nt.t,x:S.nt.x.trim()});keep();S.nt.x='';job('Note added')})}>Add</button></div></div>`));
 const aw=grp(lab('Time away',lk('Add',()=>open({t:'aw',i:-1,x:{k:'Left',r:'OT',f:'',to:'',a:'',b:'',n:''}}))),box(d.away.length?d.away.map((x,i)=>{const ok=x.k==='Whole day'||missed(x,d)!==null||leftOnly(x,d);return `<button type="button" class="li" ${on(()=>open({t:'aw',i,x:{k:'Left',...x}}))}><div class="f1"><div>${x.k==='Late'?'Started late: ':''}${esc(x.r)}</div><div class="${ok?'':'amb'}">${awT(x,d)}</div>${x.n?`<div>${esc(x.n)}</div>`:''}</div><span class="mu">${ic('right',18)}</span></button>`}).join(''):'<div class="li mu">None</div>')+'').replace(/<\/div><\/section>$/,`<div class="li"><span>Leave this day out of my figures</span>${sw(d.out,()=>{d.out=!d.out;keep();auto()},'Leave this day out of my figures')}</div></div></section>`);
 // ---- the result ----
 const oP=y.ok?y.P-n:0,oW=y.ok?y.W-y.my:0,av=oP>0&&oW>0?oP/oW:null,pv=x=>Math.round(x/y.my/av*100)+'%',one=x=>String(+x.toFixed(1));
 const res=y.ok?grp(lab('Your share'),rows([['Fair share',pc1(y.fair*100),one(y.exp)+' patients expected'],y.T>y.P&&['Present for',y.P+' of '+y.T,'Patients who came while you were away are not counted'],['Patients seen',pc1(n/y.P*100),`${n} seen, ${rat(n/y.exp)}. ${band(n/y.exp,y.ba)}`],['With opinions and telescreening',pc1(y.cred/y.P*100),`${one(y.cred)} credited, ${rat(y.cred/y.exp)}. ${band(y.cred/y.exp,y.ba)}`],
  av!==null&&['Me vs other doctors',pv(n),`${pv(y.cred)} with opinions. Their average is ${one(av)} patients`],['Above or below fair share',sur(n-y.exp),sur(y.cred-y.exp)+' with opinions']])):'';
 const mo=RU.sum(S.d.slice(0,7)+'-01',S.d),month=grp(lab(past?monY(S.d)+', up to this day':'This month so far'),rows([['Above or below fair share',mo.exp>0?sur(mo.seenC-mo.exp):'–',mo.exp>0?sur(mo.cred-mo.exp)+' with opinions':''],['Days counted',mo.cnt,mo.left+mo.out?mo.left+mo.out+' left out':'']]));
 const rp=DB.rop.filter(v=>v.date===S.d),las=rp.filter(v=>/laser/i.test(v.drug)).length,counts=grp(lab('Counts'),rows([['Paying · Free',q.pay+' · '+q.free],['Post-op visits',q.post],['Surgeries entered',DB.surg.filter(v=>v.date===S.d).length],['Opinions to fellows',+d.op||0],['ROP telescreening',+d.rop||0],['ROP babies seen',new Set(RU.visitsOn(S.d).filter(v=>v.rop).map(v=>v.uhid)).size,q.ropV+(q.ropV===1?' visit':' visits')],['ROP injections given',rp.length-las],['ROP lasers given',las]]));
 const xt=q.ex[0]+q.rt[0],xn=q.ex[1]+q.rt[1],ca=xn?xt/xn:null,bt=q.bt[1]?q.bt[0]/q.bt[1]:null,util=ca!==null&&bt!==null&&ca+bt>0?Math.round(ca/(ca+bt)*100)+'%':'–',of=x=>n?pc1(x/n*100)+' of patients':'';
 const time=grp(lab('Time'),rows([['Average exam',mi(q.ex),q.ex[1]?q.ex[1]+' timed':''],['With indentation',mi(q.exI),q.exI[1]?q.exI[1]+' timed':''],['Without indentation',mi(q.exN),q.exN[1]?q.exN[1]+' timed':''],['Time between patients',mi(q.bt),q.bt[1]?q.bt[1]+(q.bt[1]>1?' gaps':' gap'):''],['Utilisation',util,'Share of OPD time spent with patients']]));
 const reX=grp(lab('Re-exams'),rows([['Re-examined patients',q.reP,of(q.reP)],['Re-exams',q.re,of(q.re)],['Total time',q.rt[1]?dur(q.rt[0]/60):'–',q.rt[1]?q.rt[1]+' timed, average '+mi(q.rt):''],['Share of exam time',q.rt[1]&&xt?pc1(q.rt[0]/xt*100):'–']]));
 const m=RU.money(S.d,S.d),sl=RU.salary(S.d,S.d),priv=S.c.sal.length?box(`<button type="button" class="li b" aria-expanded="${!!S.r.sal}" ${on(()=>up(S.r,{sal:!S.r.sal}))}><span>Salary as a share of the day’s money</span><span class="s ac">${S.r.sal?'Hide':'Show'}</span></button>${S.r.sal?li('Advised · confirmed',`<span class="b">${m.advT?pc1(sl/m.advT*100):'–'} · ${m.conT?pc1(sl/m.conT*100):'–'}</span>`):''}`):'';
 const tiles=`<div class="t2">${tile(fmt(n),'Patients seen')}${tile(fmt(n+q.re),'Exams with re-exams')}</div>`;
 return{body:nav+bar+(S.wide?`<div class="two"><div class="col">${end+res+month+emr+past2+aw+notes}</div><div class="col">${tiles+counts+reX+time+indCard(S.d)+priv}</div></div>`:end+res+month+emr+past2+aw+notes+tiles+counts+reX+time+indCard(S.d)+priv)}}
// ---- pop-ups for logging ----
const recRow=(r,s)=>lib(`<span class="b num">${s}</span>`,'',esc(recT(r)),()=>edit(r.k,r.x));
const POP={
 adv(s){return top('Treatments advised','Mark the ones that are now done.')+box(s.l.map(x=>`<div class="li" style="min-height:68px"><div class="f1"><div class="b">${esc(x.t.name)}, ${EN[x.t.eye]}</div><div>Advised ${dm(x.v.date)}</div></div>${x.t.done?`<span class="row g8">${doneDate(x)}${lk('Undo',()=>markDone(x))}</span>`:`<button type="button" class="pill tint" ${on(()=>markDone(x))}>Mark done</button>`}</div>`).join(''))+`<button type="button" class="pri" ${on(close)}>Close</button>`},
 fix(){const l=fixes();return top('Days to fix','These days affect your fair share. Tap one to open it.')+(l.length?box(l.map(([d,y])=>lib(`<span class="b">${wd(d)}</span>`,'',y,()=>{S.d=d;close();toTop()})).join('')):'<p class="mu">Nothing left to fix.</p>')},
 preeye(s){const need=s.l.find(t=>!t.eye);return top('Which eye?','Marked as advised')+box(s.l.map(t=>`<div class="pk"><div class="b" style="padding:12px 0 4px">${esc(t.name)}</div><div class="ctl">${eye(t.eye,e=>up(t,{eye:e}),!t.eye)}</div></div>`).join(''))+`<div class="foot"><button type="button" class="pri" ${on(close)}>${need?'Choose an eye for '+esc(need.name):'Continue'}</button></div>`},
 newpre(s){const n=s.n.trim(),dup=S.c.pres.some(p=>p.n===n),any=s.inv.length||s.tr.length,miss=!any?'Choose at least one item':!n?'Type a name':dup?'This name is already used':'';
  return top('Make a preset','Eye is asked when you use it')+grp(lab('Investigations'),`<div class="pills">${shown('Investigations').map(x=>pill(esc(x),s.inv.includes(x),()=>up(s,{inv:tog(s.inv,x)}))).join('')}</div>`)+Object.keys(KIND).map(k=>grp(lab(k==='Surgeries'?'Surgery':k),`<div class="pills">${shown(k).filter(x=>x!=='Others').map(x=>{const has=s.tr.some(t=>t.k===k&&t.name===x);return pill(esc(x),has,()=>up(s,{tr:has?s.tr.filter(t=>!(t.k===k&&t.name===x)):[...s.tr,tr(k,x,'',0,(prNow(x)||{}).s)]}))}).join('')}</div>`)).join('')
  +`<div class="card"><label class="fld" for="npn"><span>Name</span><input id="npn" autocomplete="off" maxlength="40" value="${esc(s.n)}" ${inp(e=>up(s,{n:e.value}))}></label></div>${miss?`<p class="s mu">${miss}</p>`:''}<div class="foot"><button type="button" class="pri" ${miss?'disabled':''} ${on(()=>{const p={n,inv:[...s.inv],tr:[...s.tr],drugs:[],gp:false};S.c.pres=[...S.c.pres,p];close();job('Preset saved',()=>{S.c.pres=S.c.pres.filter(x=>x!==p)})})}>Save preset</button></div>`},
 preset(s){const f=S.v,n=s.n.trim(),dup=S.c.pres.some(p=>p.n===n);return top('Save as preset',esc(preOf(f)))+`<div class="card"><label class="fld" for="pnm"><span>Name</span><input id="pnm" autocomplete="off" maxlength="40" value="${esc(s.n)}" ${inp(e=>up(s,{n:e.value}))}></label></div>${dup?'<p class="amb s b">There is already a preset with this name.</p>':''}<button type="button" class="pri" ${n&&!dup?'':'disabled'} ${on(()=>{const p={n,inv:[...f.inv],tr:f.tr.map(t=>tr(t.k,t.name,'',0,t.n)),drugs:[...f.drugs],gp:f.gp};S.c.pres=[...S.c.pres,p];if(!f.uhid&&!f.id)S.v=blankV(f.date);close();job('Preset saved',()=>{S.c.pres=S.c.pres.filter(x=>x!==p)})})}>Save preset</button>`},
 restore(s){const d=s.d;return top('Restore this backup?',`Made ${esc(d.made)}`)+box(li('In the backup',`<span class="b">${fmt(d.data.visits.length)} visits, ${fmt(d.data.surg.length)} surgeries</span>`)+li('In the app now',`<span class="b">${fmt(DB.visits.length)} visits, ${fmt(DB.surg.length)} surgeries</span>`))+'<p>The backup replaces all entries and settings in the app now.</p>'+`<div class="foot"><button type="button" class="sec" ${on(close)}>Cancel</button><button type="button" class="pri" ${on(()=>{close();restoreAll(d.data)})}>Restore</button></div>`},
 post(s){const unseen=s.l.filter((x,i)=>!x.stop&&!seenT(x.uhid)&&s.l.findIndex(z=>z.uhid===x.uhid&&!z.stop)===i),old=s.l.filter(x=>!x.stop&&ago(x.date)>30);
  const see=(l,m)=>{const vs=l.map(x=>visit(x.uhid,TODAY,now24(),{pay:x.pay,pin:x.pin,post:true,ts:Date.now()}));const undo=()=>{DB.visits=DB.visits.filter(z=>!vs.includes(z));vs.forEach(v=>{delete s.did[v.uhid];touch(v.id)})};vs.forEach(v=>{DB.visits.push(v);touch(v.id);s.did[v.uhid]=()=>{DB.visits=DB.visits.filter(z=>z!==v);delete s.did[v.uhid];touch(v.id)}});job(m,undo)};
  const line=(t,u)=>`<span class="row g8 s mu f1" role="status">${ic('check',18)}<span class="f1">${t}</span>${u?lk('Undo',()=>{u();job('Changed back')}):''}</span>`,dis=x=>`<button type="button" class="pill" style="justify-content:center;background:var(--g)" ${on(()=>discharge([x]))}>Discharge</button>`;
  return top('Post-op patients','They stay here every day until you discharge them. Seen counts them in today’s OPD.')+box(s.l.map(x=>`<div class="li" style="flex-direction:column;align-items:stretch;gap:10px;padding:14px 0"><div class="f1"><div class="num b">${x.uhid}${pinOf(x)?` <span class="mu" style="font-weight:500">· PIN ${esc(pinOf(x))}</span>`:''}</div><div>${esc(x.type)}, ${EN[x.eye]}${x.dx?' · '+esc(dxT(x)):''}</div><div>${x.pay} · ${dm(x.date)}, ${ago(x.date)>1?ago(x.date)+' days ago':'yesterday'}</div></div>${x.stop?line('Discharged',()=>{delete x.stop}):seenT(x.uhid)?`<div class="row g8">${line('Seen today',s.did[x.uhid])}${dis(x)}</div>`:`<div class="t2">${dis(x)}<button type="button" class="pill tint" style="justify-content:center" ${on(()=>see([x],'Counted as seen today'))}>Seen</button></div>`}</div>`).join(''))
  +(old.length>1?`<button type="button" class="sec" ${on(()=>discharge(old))}>Discharge ${old.length} operated over 30 days ago</button>`:'')+`<div class="foot">${unseen.length>1?`<button type="button" class="sec" ${on(()=>see(unseen,'All counted as seen today'))}>All seen</button>`:''}<button type="button" class="pri" ${on(close)}>Close</button></div>`},
 check3(s){const l=s.l.filter(needs);return top('6-month checks','Operated 6 months ago or more. Check the case sheet, then tap to enter.')+(l.length?box(l.map(x=>lib(`<span class="b num">${x.uhid}</span>`,'',`${esc(x.type)}, ${EN[x.eye]} · ${esc(dxT(x))} · ${dm(x.date)}${newOp(x)?'<br><b class="b amb">Operated again since. Change the result?</b>':x.fu?'<br>Checked before. Result needed':''}`,()=>openCheck(x,true))).join('')):'<p class="mu">All checked.</p>')+`<button type="button" class="pri" ${on(close)}>Close</button>`},
 check(s){const x=s.x,ey=eyesOf(x),D3=defOf(x),early=!due(x),lt=after(x),bad=ey.find(e=>s.e[e]?WHY6(x.dx,s.e[e].r)&&!s.e[e].w:!early),miss=!s.lost&&(bad?(s.e[bad]?'Choose which kind':'Choose the result')+(x.eye==='B'?', '+E1[bad]:''):cpMiss(x,s.cp)?cpMiss(x,s.cp):!s.re?'Choose repeat surgery':'');
  const one=e=>{const c=s.e[e],w=c&&WHY6(x.dx,c.r);return grp(lab(x.eye==='B'?'Result, '+E1[e]:'Result'),box(['S','Q','F'].map((r,i)=>{const o=!!c&&c.r===r,no=early&&r!=='F';return `<button type="button" class="pick" style="align-items:flex-start;padding-top:12px;padding-bottom:12px;${no?'opacity:.45':''}" aria-pressed="${o}" ${no?'disabled':''} ${on(()=>{if(o)delete s.e[e];else s.e[e]={r,w:''};render()})}><span class="tick r ${o?'on':''}">${o?ic('check',16):''}</span><span class="f1"><span class="b" style="display:block">${RN[r]}</span><span class="s mu" style="display:block;font-weight:400">${D3[i]}</span></span></button>`}).join('')),w?`<div class="pills">${w.map(([l,v])=>pill(l,c.w===v,()=>up(c,{w:v}))).join('')}</div>`:'')};
  return top('6-month check',`<span class="num">${x.uhid}</span> · ${esc(x.type)}, ${EN[x.eye]} · ${esc(dxT(x))} · ${dm(x.date)}`)
  +`<div class="note i s"><span>${lt.length?'<b class="b">Since then on this eye:</b> '+lt.map(y=>`${dm(y.date)} ${esc(y.type)}${PLAN.includes(y.type)?' (planned step)':''}`).join(', '):'No later surgery on this eye is entered.'}${early?`<br>This check is due on ${dm(moveM(x.date,6))}. Until then only a failure can be entered.`:''}</span></div>`
  +box(li('<span class="b">Lost to follow-up</span>',sw(s.lost,()=>up(s,{lost:!s.lost}),'Lost to follow-up'),'Also if the patient died before the check'))
  +(s.lost?'':ey.map(one).join('')+pmu('Vision worse means 2 lines or more. New endophthalmitis, phthisis, loss of the eye or no light perception is a failure for every diagnosis, unless there was none before surgery. Oil still in is qualified at best. If two fit, choose the worse. If vision dropped only because of cataract, ignore the drop and judge by the retina. Later cataract surgery is not a resurgery.')
   +ey.map(e=>grp(lab(cpEye(x,'Complications since surgery',e)),cpPick(AFT,s.cp[e],l=>{s.cp[e]=l;render()},x.dx,'c'+e),(s.cp[e]||[]).some(c=>c.n==='Endophthalmitis'||c.n==='Phthisis')&&s.e[e]&&s.e[e].r!=='F'?'<p class="s amb">Endophthalmitis or phthisis is a failure, unless there was no light perception before surgery. Check the result above.</p>':'')).join('')+(!(x.fu&&x.fu.cp)&&s.c?pmu('Your earlier answer: '+esc(s.c)+'.'):'')
   +ey.map(e=>grp(lab(cpEye(x,'Cataract since surgery',e)),`<div class="pills">${CATS.map(([l,v])=>pill(l,s.cat[e]===v,()=>{s.cat[e]===v?delete s.cat[e]:s.cat[e]=v;render()})).join('')}</div>`)).join('')+pmu('Optional. Cataract is expected after vitrectomy, so it is not counted as a complication.')
   +grp(lab('Repeat surgery needed'),seg(['No','Yes'],s.re,re=>up(s,{re}),'','Repeat surgery needed'),'<p class="s mu">Planned steps such as oil removal, and cataract surgery, do not count.</p>'))
  +`<div class="card"><label class="fld" for="fun"><span>Note</span><input id="fun" autocomplete="off" placeholder="Optional" value="${esc(s.note)}" ${inp(e=>up(s,{note:e.value}))}></label></div>${miss?`<p class="s mu">${miss}</p>`:''}<div class="foot"><button type="button" class="pri" ${miss?'disabled':''} ${on(()=>{const old={fu:x.fu,res:x.res},back=()=>{for(const k in old)old[k]===undefined?delete x[k]:x[k]=old[k]},e={};ey.forEach(k=>{if(s.e[k])e[k]={r:s.e[k].r,...(s.e[k].w?{w:s.e[k].w}:{})}});
   const cp={},cat={},c0=cpOld(x,s.cp);ey.forEach(k=>{if(s.cp[k])cp[k]=s.cp[k].map(q=>({n:q.n,g:q.g,...(q.x&&q.x.trim()?{x:q.x.trim()}:{})}));if(s.cat[k])cat[k]=s.cat[k]});
   x.fu={on:TODAY,lost:s.lost,...(s.lost?{}:{cp,...(Object.keys(cat).length?{cat}:{})}),c:s.lost?'':c0,re:s.lost?'':s.re,note:s.note.trim(),...(!s.lost&&Object.keys(e).length?{e,ok:lt.map(y=>y.id)}:{})};if(!s.lost)x.res={va:(x.res&&x.res.va)||'Not taken',c:c0,re:s.re};close();if(s.now)job('Result saved',back)})}>Save</button></div>`},
 ic(s){const f=s.f,miss=cpMiss(f,s.m);return top('During surgery','Tap all that happened')+eyesOf(f).map(e=>grp(f.eye==='B'?lab(E1[e].replace(/^./,c=>c.toUpperCase())):'',cpPick(DUR,s.m[e],l=>{s.m[e]=l;render()},'','d'+e))).join('')+(miss?`<p class="s mu">${miss}</p>`:'')+`<div class="foot"><button type="button" class="pri" ${miss?'disabled':''} ${on(()=>{f.ic=Object.fromEntries(eyesOf(f).map(e=>[e,s.m[e]]));close()})}>Done</button></div>`},
 pick(s){const f=s.f,q=(s.q||'').toLowerCase(),all=shown(s.k),nm=s.p==='dx'?dxN:x=>x,l=all.filter(x=>nm(x).toLowerCase().includes(q));
  return top(s.l)+(all.length>9?`<label class="box row g8 mu" for="pq" style="padding:0 16px">${ic('search',20)}<input id="pq" class="f1" style="height:50px;color:var(--ink)" autocomplete="off" aria-label="Search" placeholder="Search" value="${esc(s.q||'')}" ${inp(e=>up(s,{q:e.value}))}></label>`:'')
  +(l.length?box(l.map(x=>`<button type="button" class="pick" aria-pressed="${f[s.p]===x}" ${on(()=>{f[s.p]=f[s.p]===x?'':x;if(s.p==='drug')f.n=1;close()})}><span class="tick r ${f[s.p]===x?'on':''}">${f[s.p]===x?ic('check',16):''}</span>${esc(nm(x))}</button>`).join('')):'<p class="mu">No match.</p>')},
 treat(s){const f=S.v,need=f.tr.find(t=>t.k===s.k&&!t.eye);
  return top(s.k==='Surgeries'?'Surgery':s.k,'Tap to add')+box(shown(s.k).concat(f.tr.filter(t=>t.k===s.k&&!shown(s.k).includes(t.name)).map(t=>t.name)).map(x=>{const t=f.tr.find(y=>y.k===s.k&&y.name===x);
   return `<div class="pk"><button type="button" class="pick" aria-pressed="${!!t}" ${on(()=>{t?f.tr.splice(f.tr.indexOf(t),1):f.tr.push(tr(s.k,x,'',0,(prNow(x)||{}).s));render()})}><span class="tick ${t?'on':''}">${t?ic('check',16):''}</span><span class="${t?'b':''}">${esc(x)}</span></button>${t?`<div class="ctl">${eye(t.eye,e=>up(t,{eye:e}),!t.eye)}${seg([['Advised',false],['Done',true]],t.done,v=>up(t,{done:v,dd:v?f.date:''}),'','Status')}${t.done&&f.date<TODAY?`<span class="row g8 s mu">Done on${date(t.dd||f.date,d=>{doneOn(t,f.date,d);render()},'Date it was done')}</span>`:''}${s.k==='Lasers'?`<span class="row g8 s mu">Sittings${step(t.n,n=>up(t,{n}),1,1,'','Sittings')}</span>`:''}${x==='Others'?`<input id="tot2" class="in l" style="width:100%" placeholder="Which surgery" aria-label="Which surgery" autocomplete="off" value="${esc(t.oth||'')}" ${inp(e=>up(t,{oth:e.value}))}><input id="tam" class="in l" style="width:100%" inputmode="numeric" placeholder="Amount, ₹" aria-label="Amount in rupees" autocomplete="off" value="${esc(t.amt||'')}" ${inp(e=>up(t,{amt:digits(e.value,7)}))}>`:''}</div>`:''}</div>`}).join(''))
  +`<div class="foot"><button type="button" class="pri" ${on(close)}>${need?'Choose an eye for '+esc(need.name.split(' ')[0]):'Continue'}</button></div>`},
 hist(s){const h=hist(s.u);return top(`<span class="num">${s.u}</span>`,'Newest first. Tap one to edit it.')+box(h.map(r=>recRow(r,dm(r.x.date)+' <span class="s mu" style="font-weight:500">· '+KN[r.k]+'</span>')).join(''))},
 day(s){const l=[...RU.visitsOn(s.d)].reverse(),q=s.q||'',m=l.filter(v=>v.uhid.includes(q));
  return top(s.d===TODAY?'Seen today':'Seen on '+dm(s.d),l.length?l.length+(l.length>1?' entries':' entry')+'. Tap one to edit it.':'')+(l.length>8?`<label class="box row g8 mu" for="dq" style="padding:0 16px">${ic('search',20)}<input id="dq" class="f1 num" style="height:50px;color:var(--ink)" inputmode="numeric" autocomplete="off" aria-label="Find by UHID" placeholder="Any part of the UHID" value="${q}" ${inp(e=>up(s,{q:digits(e.value,10)}))}></label>`:'')
  +(m.length?box(m.map(x=>recRow({k:'v',x},x.uhid+` <span class="s mu" style="font-weight:500">· ${x.time}</span>`)).join('')):`<p class="mu">${l.length?'No match.':'No entries for that day.'}</p>`)},
 del(s){const f=S[s.key],T=s.key==='g'?(f.rop?['Injections','Lasers']:['Surgeries']):null,l=T&&RU.TAKES.has(f.id);
  return top('Delete this '+(s.key==='v'?'visit':f.rop?'ROP treatment':'surgery')+'?',`<span class="num">${f.uhid}</span> · ${dm(f.date)}`)+`<p>${s.key==='v'?'It comes out of your counts and figures.':l?'The OPD advice it was linked to will stand on its own again.':'It comes out of your counts and figures.'}</p><div class="foot"><button type="button" class="sec" ${on(close)}>Keep</button><button type="button" class="sec red" ${on(()=>delRec(s.key))}>Delete</button></div>`},
 leave(s){return top('Leaving OPD',wd(TODAY))+`<div class="pills">${shown('Away reasons').map(x=>pill(x,s.r===x,()=>up(s,{r:x}))).join('')}</div>`+`<div class="card"><label class="fld" for="oo"><span>OPD total now</span><input id="oo" class="num" style="font-size:27px" inputmode="numeric" autocomplete="off" placeholder="Add later" value="${s.a}" ${inp(e=>up(s,{a:digits(e.value,4)}))}></label></div>${box(`<label class="li" for="on"><span class="mu">Note</span><input id="on" class="f1" style="height:44px;text-align:right" autocomplete="off" placeholder="Optional" value="${esc(s.n||'')}" ${inp(e=>up(s,{n:e.value}))}></label>`+li('Not coming back today',sw(s.rest,()=>up(s,{rest:!s.rest}),'Not coming back today')))}<button type="button" class="pri" ${on(()=>{const x={k:'Left',r:s.r,f:now24(),to:'',a:s.a,b:'',n:(s.n||'').trim(),rest:!!s.rest};dayW(TODAY).away.push(x);close();job(s.rest?'Away for the rest of the day':'Away for '+s.r)})}>I’m leaving</button><div class="grp">${[['Started late today','Late'],['Whole day away','Whole day'],['Another date','Left']].map(([l,k])=>`<button type="button" class="pill" style="width:100%;justify-content:space-between;border-radius:16px;min-height:50px" ${on(()=>{S.d=TODAY;go('today',{t:'aw',i:-1,x:{k,r:k==='Late'?'':s.r,f:k==='Late'?S.c.h1:'',to:'',a:k==='Late'?'0':'',b:'',n:''},dt:TODAY})})}>${l}<span class="mu">${ic('right',18)}</span></button>`).join('')}</div>`},
 back(s){const x=away();if(!x)return top('You are not marked away')+`<button type="button" class="pri" ${on(close)}>Close</button>`;const low=s.b!==''&&x.a!==''&&+s.b<+x.a;return top('Away for '+esc(x.r),'Left at '+x.f+(x.a!==''?', OPD total '+x.a:''))+`<div class="card"><label class="fld" for="oi"><span>OPD total now</span><input id="oi" class="num" style="font-size:27px" inputmode="numeric" autocomplete="off" placeholder="Add later" value="${s.b}" ${inp(e=>up(s,{b:digits(e.value,4)}))}></label></div>${low?`<p class="amb s b">This is lower than the total when you left (${x.a}).</p>`:''}<button type="button" class="pri" ${low?'disabled':''} ${on(()=>{x.to=now24();x.b=s.b;close();job(x.a!==''&&x.b!==''?'Welcome back':'Welcome back. Totals missing, add them in Today')})}>I’m back</button><button type="button" class="sec" ${on(()=>{x.rest=true;close();job('Away for the rest of the day')})}>Not coming back today</button>`},
 aw(s){const x=s.x,d=s.dt||S.d,whole=x.k==='Whole day',tot=numOr(day(d).tot),a=numOr(x.a),b=x.rest?null:numOr(x.b),err=whole?'':x.k==='Late'&&!x.r?'Choose why you started late.':!x.f?'Add the time you '+(x.k==='Late'?'usually start':'left')+'.':x.to&&mins(x.to)<mins(x.f)?'The return time is before the leaving time.':a!==null&&b!==null&&b<a?'The total when back is lower than when leaving.':'',warn=!whole&&tot&&Math.max(a||0,b||0)>tot?'This is more than the day’s total OPD ('+tot+').':'';return top(s.i<0?'Add time away':'Edit time away',wd(d))+seg([['Left OPD','Left'],['Late start','Late'],['Whole day','Whole day']],x.k,k=>up(x,{k,r:k==='Late'&&s.i<0?'':x.r||shown('Away reasons')[0]||'Other',rest:k==='Left'&&x.rest,...(k==='Late'&&s.i<0&&!x.f?{f:S.c.h1,a:x.a||'0'}:{})}),'','Kind')
  +box(`<div class="li"><span>Date</span>${date(d,v=>up(s,{dt:v}),'Date')}</div>`+(x.k==='Late'?`<div class="li" style="flex-direction:column;align-items:stretch;gap:10px;padding:14px 0"><span>Why did you start late?</span><div class="pills">${[...new Set([...shown('Away reasons'),x.r].filter(Boolean))].map(z=>pill(esc(z),x.r===z,()=>up(x,{r:z}),'gp')).join('')}</div></div>`:`<div class="li"><span>Reason</span>${sel(x.r,shown('Away reasons'),r=>up(x,{r}),'Reason','g')}</div>`)+(x.k==='Left'?li('Did not come back that day',sw(x.rest,()=>up(x,{rest:!x.rest,to:'',b:''}),'Did not come back that day')):'')+(whole?'':`<label class="li" for="af"><span>${x.k==='Late'?'Usual start':'Left at'}</span><input id="af" type="time" class="in num" value="${x.f}" ${inp(e=>up(x,{f:e.value}))}></label>${x.rest?'':`<label class="li" for="at"><span>${x.k==='Late'?'Started at':'Back at'}</span><input id="at" type="time" class="in num" value="${x.to}" ${inp(e=>up(x,{to:e.value}))}></label>`}`+lin('aa','OPD total when '+(x.k==='Late'?'due':'leaving'),nin('aa',x.a,v=>up(x,{a:v})))+(x.rest?'':lin('ab','OPD total when '+(x.k==='Late'?'you started':'back'),nin('ab',x.b,v=>up(x,{b:v})))))+`<label class="li" for="an"><span>Note</span><input id="an" class="f1" style="height:44px;text-align:right" autocomplete="off" placeholder="Optional" value="${esc(x.n||'')}" ${inp(e=>up(x,{n:e.value}))}></label>`)
  +(err&&(x.f||s.bad)?`<p class="amb s b">${err}</p>`:'')+(warn?`<p class="amb s b">${warn}</p>`:'')
  +`<div class="foot">${s.i<0?'':`<button type="button" class="sec red" ${on(()=>{const l=dayW(S.d).away,[o]=l.splice(s.i,1),dd=S.d;close();job('Deleted',()=>dayW(dd).away.push(o))})}>Delete</button>`}<button type="button" class="pri" ${on(()=>{if(err){up(s,{bad:1});return}if(s.i>=0){const l=dayW(S.d).away,o=l[s.i];if(d===S.d)Object.assign(o,x);else{l.splice(s.i,1);dayW(d).away.push(x)}}else dayW(d).away.push(x);if(x.k==='Late'&&d===TODAY)S.c.late=TODAY;S.d=d;close();job('Saved')})}>Save</button></div>`},
 result(s){return top('How did it go?',`${esc(s.tr.name)}, ${E1[s.tr.eye]} · ${dm(s.v.date)}`)+grp(lab('Complications'),`<div class="pills">${shown('Complications').map(x=>pill(x,s.c===x,()=>up(s,{c:x}))).join('')}</div>`)+grp(lab('Repeat surgery needed'),seg(['No','Yes'],s.re,x=>up(s,{re:x}),'','Repeat surgery needed'))+`<button type="button" class="pri" ${on(()=>{s.tr.res={va:s.va,c:s.c,re:s.re};touch(s.v.id);close();job('Result saved')})}>Save result</button>`}
};
const now24=()=>{const n=new Date();return String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0')};


// ============ PART 5: report screens ============
const TT={workload:'Workload',excellence:'Excellence',opd:'OPD cases',money:'Money',trends:'Trends',full:'Full report'};
const MF=['January','February','March','April','May','June','July','August','September','October','November','December'];
const rng=(a,b,full)=>{const p=x=>x.split('-').map(Number),[y1,m1,d1]=p(a),[y2,m2,d2]=p(b),M=full?MF:MN;return a===b?`${d1} ${M[m1-1]} ${y1}`:`${d1} ${M[m1-1]}${y1!==y2?' '+y1:''} to ${d2} ${M[m2-1]} ${y2}`};
const monY=d=>MF[d.slice(5,7)-1]+' '+d.slice(0,4);
const CD={f:TODAY.slice(0,7)+'-01',t:TODAY};
const clock=()=>{const n=new Date(),h=n.getHours();return (h%12||12)+':'+pad(n.getMinutes())+(h<12?' am':' pm')};
const inr=n=>{n=Math.round(n);const f=x=>x.toFixed(1).replace(/\.0$/,'');return n>=1e7?'₹'+f(n/1e7)+' Cr':n>=1e5?'₹'+f(n/1e5)+' L':'₹'+fmt(n)};
const dur=m=>{m=Math.round(m);if(!m)return'0m';const h=Math.floor(m/60),r=m%60;return h>=20?fmt(Math.round(m/60))+'h':h?h+'h'+(r?' '+r+'m':''):r+'m'};
const pc1=x=>x===null?'–':x.toFixed(1)+'%',rat=x=>x===null?'–':x.toFixed(2)+'×',r2=x=>x===null?'–':String(+x.toFixed(2));
const sg=n=>n>0?'+':n<0?'−':'';
const pcCh=(a,b)=>{if(!b)return a?'New':'Same';const n=Math.round((a-b)/b*100);return n?sg(n)+Math.abs(n)+'%':'Same'},ptCh=(a,b)=>{if(a===null||b===null)return'–';const n=+(a-b).toFixed(1);return n?sg(n)+Math.abs(n)+' pts':'Same'};
let REPC={for:null,m:new Map()};
const memo=(k,f)=>{if(REPC.for!==RU)REPC={for:RU,m:new Map()};if(!REPC.m.has(k))REPC.m.set(k,f());return REPC.m.get(k)};
const spanOf=p=>span(p,TODAY,RU.first,CD);
// everything one report needs, worked out by Rules
const rep=p=>memo('r'+p+CD.f+CD.t+TODAY,()=>{const[f,t]=spanOf(p),s=RU.sum(f,t),x=RU.record(f,t),o=RU.outcomes(f,t,TODAY),m=RU.money(f,t),aw=RU.awaySum(f,t,Date.now()),month=p==='This month'||p==='Last month';
 const f1=RU.first&&RU.first>f?RU.first:f;
 let cmp=null,chg='';if(month){const pf=addM(f.slice(0,7),-1)+'-01',full=+t.slice(8)===dim(t.slice(0,7)),pt=full?addD(f,-1):moveM(t,-1);if(RU.first&&RU.first<=pt){const q=RU.sum(pf,pt),n=MN[pf.slice(5,7)-1];
  if(q.entries){cmp={t:[['',MN[f.slice(5,7)-1],n],[['Patients seen',fmt(s.seen),fmt(q.seen)],['Workload ratio',rat(s.ratio),rat(q.ratio)],['Me vs others',s.vs===null?'–':Math.round(s.vs)+'%',q.vs===null?'–':Math.round(q.vs)+'%'],['Surgeries',fmt(s.surg.length),fmt(q.surg.length)]]],n:full?'':`1 to ${+t.slice(8)} of each month.`};
   chg=q.seen?(s.seen===q.seen?'Same as ':pcCh(s.seen,q.seen)+' on ')+(p==='This month'?'last month':MF[pf.slice(5,7)-1]):''}}}
 const order=[...LISTS['Away reasons'],...Object.keys(aw).filter(r=>!LISTS['Away reasons'].includes(r))];
 return{p,f,t,s,x,m,o,w:at(D.kv.fair,t),cmp:cmp&&cmp.t,cmpN:cmp&&cmp.n,chg,nil:!s.entries&&!s.surg.length&&!s.rop.length,
  lab:p==='All time'?'since '+monY(RU.first||TODAY):p==='Custom dates'?rng(f,t).replace(new RegExp(' '+TODAY.slice(0,4),'g'),''):p.toLowerCase(),
  span:rng(f1>t?f:f1,t,1),seenC:s.seenC,exp:Math.round(s.exp),uniq:s.seen,vs:s.vs===null?'–':Math.round(s.vs)+'%',sur:Math.round(s.seenC-s.exp),surg:s.surg.length,od:s.od,
  ex:s.seen+s.re,re:s.re,rt:dur(s.rt[0]/60),rb:s.ropB,rv:s.ropV,rt2:s.rop.length,emr:s.emr,emrN:s.emrDays?`On those ${s.emrDays} days I logged ${fmt(s.emrMine)}. Side check only`:'No EMR numbers added',cnt:s.cnt,op:s.op,bad:badD(s),est:[...s.est].reverse(),
  cntT:`${s.cnt} ${s.cnt===1?'day':'days'} counted${s.est.length?`, ${s.est.length} estimated from hours`:''}.${badD(s).length?` ${badD(s).length} without full totals.`:''}${s.out?` ${s.out} away or left out.`:''}`,
  adv:inr(m.advT),conf:inr(m.conT),six:true,
  away:order.filter(r=>aw[r]).map(r=>{const q=aw[r];return[esc(r),q.n?fmt(q.n)+(q.whole?' + '+q.whole+(q.whole>1?' days':' day'):''):q.whole+(q.whole>1?' days':' day'),dur(q.min),q.n&&q.gap<q.n?fmt(q.miss):'–']})}});
// days whose totals were not entered properly, newest first. Today is not over yet, so it is never one of them.
const badD=s=>s.miss.filter(([d])=>d<TODAY).reverse(),WHY={total:'Total OPD not entered',missing:'OPD totals for time away not entered',check:'Totals don’t add up'};
// the last 12 months, oldest first; null where nothing was logged
const endM=p=>p==='Last financial year'||p==='Custom dates'?(x=>x>TODAY?TODAY:x)(spanOf(p)[1]).slice(0,7):TODAY.slice(0,7); // the graphs end with a period that is over, otherwise with this month
const MO=p=>Array.from({length:12},(_,i)=>addM(endM(p),i-11)),MOt=p=>{const l=MO(p),n=m=>MN[m.slice(5)-1]+' '+m.slice(0,4);return endM(p)===TODAY.slice(0,7)?'last 12 months':n(l[0])+' to '+n(l[11])};
const mSum=m=>memo('m'+m,()=>RU.first&&RU.first.slice(0,7)<=m?RU.sum(m+'-01',m+'-'+pad(dim(m))):null);
const mN=m=>MN[m.slice(5)-1];
const six=p=>memo('six'+endM(p)+TODAY,()=>{const l=MO(p).map(mSum);return{SH:l.map(x=>x&&x.share),FR:l.map(x=>x&&x.fair),PT:l.map(x=>x?x.seen:null),BD:l.map(x=>x?badD(x).length:0)}});
// this year against last year, always over the same dates in both years, and only where last year was logged
const lastY=d=>moveM(d,-12),nextY=d=>moveM(d,12);
const yoyT=(w,p,hide)=>{if(!RU.first)return null;const[f0,t]=p==='All time'?span('This financial year',TODAY,RU.first,CD):spanOf(p),ny=nextY(RU.first),f=f0<ny?ny:f0;if(t<f)return null;
 const a=RU.sum(f,t),b=RU.sum(lastY(f),lastY(t));if(!b.entries&&!b.surg.length)return null;
 const X=RU.record(f,t),Y=RU.record(lastY(f),lastY(t)),mo=p==='This month'||p==='Last month',h=mo?[MN[f.slice(5,7)-1]+' '+f.slice(2,4),MN[f.slice(5,7)-1]+' '+lastY(f).slice(2,4)]:[t.slice(0,4),lastY(t).slice(0,4)];
 const N=(l,u,v)=>[l,fmt(u),fmt(v),pcCh(u,v)],las=x=>x.la.reduce((n,l)=>n+l[1],0),R=n=>n===null?'–':Math.round(n)+'%',yr=x=>x.replace(new RegExp(' '+t.slice(0,4),'g'),'');
 const rows=w==='Workload'?[!hide('Patients seen')&&N('Patients seen',a.seen,b.seen),['Workload ratio',rat(a.ratio),rat(b.ratio),a.ratio===null||b.ratio===null?'–':sg(+(a.ratio-b.ratio).toFixed(2))+Math.abs(a.ratio-b.ratio).toFixed(2)],!hide('Me vs others')&&['Me vs others',R(a.vs),R(b.vs),ptCh(a.vs===null?null:Math.round(a.vs),b.vs===null?null:Math.round(b.vs))],!hide('Surgeries')&&N('Surgeries',a.surg.length,b.surg.length)]
 :[N('Surgeries',a.surg.length,b.surg.length),!hide('Injections and lasers')&&N('Injections',X.inj,Y.inj),!hide('Injections and lasers')&&N('Lasers',las(X),las(Y)),!hide('ROP')&&N('ROP treatments',a.rop.length,b.rop.length),!hide('Complications')&&['Moderate or severe complications',pc1(X.cp),pc1(Y.cp),ptCh(X.cp,Y.cp)]];
 return{t:[['',...h,'Change'],rows.filter(Boolean)],n:(w==='Workload'?'':'Injections and lasers are those advised. ')+yr(rng(f,t,1))+' in both years.'+(f!==f0?` Nothing was logged before ${rng(RU.first,RU.first,1)}.`:'')}};

let T4;
const pkOf=w=>w==='excellence'?'xper':w==='trends'?'tper':w==='full'?'fper':'per';
const loadR=kind=>{const r=S.r,rt=S.route;clearTimeout(T4);r.pv=null;r.load=kind;r.spin=true;render();T4=setTimeout(()=>{r.load=null;r.spin=false;try{rep(r[pkOf(rt)]);six(r.per);r.err=false;r.ready[rt]=1;r.upd=clock()}catch(e){r.err=true}render()},40)};
const enterR=()=>{S.r.err=false;if(!S.r.ready[S.route])loadR('first')};
const tile=(v,l,s='')=>`<div class="tile"><b>${v}</b><div>${l}${s?`<strong>${s}</strong>`:''}</div></div>`;
const table=(h,rows,w=34)=>`<table class="t"><thead><tr>${h.map((x,i)=>`<th scope="col"${i?'':` style="width:${w}%"`}>${x||'<br>'}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>i?`<td>${typeof c==='number'?fmt(c):c}</td>`:`<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
const tcard=(t,x)=>grp(lab(t),box(x));
const ttl=(t,c)=>`<div><h2 class="big">${t}</h2>${c?`<p class="s mu">${c}</p>`:''}</div>`;
const months=(al,p)=>`<div class="months">${MO(p).map((m,i)=>`<button type="button" class="${S.r.m===i?'on':''}" aria-label="${mN(m)}: ${al(i)}" ${on(()=>up(S.r,{m:i}))}>${mN(m)}</button>`).join('')}</div>`;
const yp=(v,lo,hi)=>((1-(v-lo)/((hi-lo)||1))*100).toFixed(1);
const pth=(d,lo,hi)=>{let up0=true;return d.map((v,i)=>{if(v===null){up0=true;return''}const s=`${up0?'M':'L'}${((i+.5)/12*600).toFixed(1)} ${yp(v,lo,hi)}`;up0=false;return s}).join(' ')||'M0 0'};
const dots=(d,lo,hi,f)=>d.map((v,i)=>v===null?'':`<span class="pt" style="left:${((i+.5)/12*100).toFixed(2)}%;top:${yp(v,lo,hi)}%">${f?`<span>${f(v)}</span>`:''}</span>`).join('');
const lims=(...a)=>{const v=a.flat().filter(x=>x!==null);if(!v.length)return[0,1];const lo=Math.min(...v),hi=Math.max(...v),g=(hi-lo)*.12||Math.max(1,hi*.1);return[lo-g,hi+g]};
const svgL=(paths,al)=>`<svg ${al?`role="img" aria-label="${al}"`:'aria-hidden="true"'} viewBox="0 0 600 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible">${paths}</svg>`;
const pl=(d,c='#1D5C6C',w=2.5,x='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" ${x}/>`;
const barsH=(d,h)=>`<div class="over bars" style="top:24px;bottom:30px">${d.map((v,i)=>`<i class="${i===h?'on':''}" style="height:${((v||0)/Math.max(1,...d)*100).toFixed(1)}%">${v?`<span>${fmt(v)}</span>`:''}</i>`).join('')}</div>`;
const hbars=(t,rows)=>{const m=Math.max(1,...rows.map(r=>r[1]));return `<section class="card">${ttl(t)}${rows.length?rows.map(([l,v])=>`<div class="hb"><div class="row" style="justify-content:space-between;font-size:15px"><span>${esc(l)}</span><span class="b num">${fmt(v)}</span></div><div style="width:${(v/m*100).toFixed(1)}%"></div></div>`).join(''):'<p class="mu">None in this period</p>'}</section>`};
const vis=k=>!S.hide[(S.route==='workload'?'Workload':'Excellence')+k];
const irisState=()=>`<div class="state" role="status">${iris(76)}<span>Loading</span></div>`;
const errState=()=>`<div class="state" role="alert"><b>Couldn’t load</b><span>If this keeps happening, close the app and open it again.</span><button type="button" class="pill fill" ${on(()=>{S.r.err=false;loadR('first')})}>Try again</button></div>`;
function viewReport(){const r=S.r,w=S.route,pk=pkOf(w),per=r[pk],none=!RU.first,cu=per==='Custom dates';
 let R=null;if(!none&&!r.err&&r.load!=='first')try{R=rep(per)}catch(e){r.err=true}
 const nil=R&&R.nil,ok=R&&!nil;
 const setD=k=>x=>{CD[k]=x;if(CD.f>CD.t)CD[k==='f'?'t':'f']=x;loadR('change')},dt1=(k,l)=>`<div class="row g8 f1"><span class="s mu">${l}</span>${date(CD[k],setD(k),l+' date').replace(/class="dt[^"]*"/,'style="flex:1;background:var(--w);padding:0 12px" class="dt"')}</div>`;
 const cds=cu?`<div class="row g8" ${S.wide?'style="max-width:420px"':''}>${dt1('f','From')}${dt1('t','To')}</div>`:'';
 const ctl=`<div class="row g8">${sel(per,PER,p=>{r[pk]=p;loadR('change')},'Period','',S.wide?'':'flex:1;min-width:0')}${ok&&(w==='workload'||w==='excellence')?`<button type="button" class="pill ${S.wide?'fill':'tint'}" ${on(()=>open({t:'share'}))}>${ic('share',20)}Share PDF</button>`:''}</div>`;
 const upd=r.load==='change'||(r.load&&r.ready[w])?`<span class="sub">${iris(18)}&nbsp;Updating</span>`:r.upd&&!S.view&&!r.err&&r.load!=='first'&&!none?`<button type="button" class="sub mu" style="color:var(--mu);gap:6px" aria-label="Updated ${r.upd}. Refresh" ${on(()=>{relink();loadR('change')})}>Updated ${r.upd}${ic('refresh',15)}</button>`:'<span class="sub">&nbsp;</span>';
 const hd=viewBar()+`<header class="hd" style="flex-wrap:wrap">${kebab()}<div class="f1"><h1>${TT[w]}</h1>${upd}</div>${S.wide?ctl:''}</header>${S.wide?'':ctl}${cds}`;
 let b;if(none)b=`<div class="state">${ic('patient',44)}<b>No entries yet</b><span>Your figures appear here once you log patients.</span>${S.view?'':`<button type="button" class="pill fill" ${on(()=>go('patient'))}>Log a patient</button>`}</div>`;
 else if(r.err)b=errState();else if(!R)b=irisState();
 else if(nil)b=`<div class="state">${ic('cal',44)}<b>Nothing in this period</b><span>No entries for ${cu?rng(CD.f,CD.t):per.toLowerCase()}.</span><button type="button" class="pill tint" ${on(()=>{r[pk]='All time';loadR('change')})}>Show all time</button></div>`;
 else b=`<div class="col ${r.load?'fade':''}" ${r.load?'aria-busy="true"':''} style="gap:${S.wide?24:16}px">${w==='workload'?bodyW(R):w==='excellence'?bodyX(R):w==='opd'?bodyO(R):w==='money'?bodyM(R):w==='full'?bodyF(R):bodyT(R)}</div>`;
 return{body:hd+b}}
const two=(a,b,c='')=>`<div class="two ${c}">${a}${b}</div>`,cl=(...x)=>`<div class="col">${x.join('')}</div>`;
const yoyBox=(w,p)=>{const s=S.r,y=s.yoy?yoyT(w,p,l=>S.hide[w+l]):0;return box(li('<span class="b">Compare with last year</span>',sw(s.yoy,()=>up(s,{yoy:!s.yoy}),'Compare with last year'))+(s.yoy?(y?table(...y.t).replace('class="t"','class="t yo"')+`<p class="s mu" style="padding:4px 0 14px">${y.n}</p>`:`<p class="mu" style="padding:4px 0 16px">No data for last year. Logging began in ${monY(RU.first)}.</p>`):''))};
const tone=R=>R.s.ratio===null?'':R.s.ratio>1+R.s.ba/100?'Above fair share':R.s.ratio<1-R.s.ba/100?'Below fair share':'Within fair share';
function bodyW(R){const s=S.r,v=vis,mx=Math.max(R.exp,R.seenC,1),pe=(R.exp/mx*100).toFixed(1),ps=(R.seenC/mx*100).toFixed(1),has=R.s.ratio!==null,cT=R.cntT.replace(/\d+ without full totals\./,x=>`<b class="b amb">${x}</b>`);
 const hero=`<section class="card" style="border-radius:24px;padding:20px 20px 22px;gap:18px;justify-content:space-between"><div><div style="font-size:88px;line-height:.95;font-weight:500;letter-spacing:-.04em" class="ac">${r2(R.s.ratio)}${has?'<span style="font-size:56px">×</span>':''}</div><div style="margin-top:6px;font-size:20px;font-weight:600">fair share ${esc(R.lab)}</div></div>${has?`<div><div class="s mu" style="width:max(${pe}%,96px);margin-bottom:10px;text-align:right">${fmt(R.exp)} expected</div><div style="position:relative;height:12px;border-radius:6px;background:var(--seg)"><span style="position:absolute;left:0;top:0;height:12px;border-radius:6px;background:var(--a);width:${ps}%"></span><span style="position:absolute;box-sizing:content-box;left:${pe}%;top:-6px;width:3px;height:20px;margin-left:-3px;border:2px solid #fff;border-radius:4px;background:var(--ink)"></span></div><div class="s b" style="margin-top:10px;text-align:right;width:max(${ps}%,96px)">${fmt(R.seenC)} seen</div></div><div class="s mu">${cT}</div>`:`<div class="mu">Add the day’s total OPD in Today to see your share. ${cT}</div>`}</section>`;
 const tiles=`<div class="t2">${v('Patients seen')?tile(fmt(R.uniq),'Unique patients',R.chg):''}${v('Me vs others')?tile(R.vs,'Of other doctors’ average'):''}${tile(has?(R.sur>0?'+':'')+fmt(Math.abs(R.sur)):'–','Patients '+(R.sur<0?'below':'above')+' fair share')}${v('Surgeries')?tile(fmt(R.surg),'Surgeries',R.od+(R.od===1?' operating day':' operating days')):''}</div>`;
 const m=s.m,M=MO(R.p),{SH,FR,PT,BD}=six(R.p),nDays=n=>n+(n===1?' day':' days')+' not entered',f1=x=>x===null?'–':x.toFixed(1)+'%',al=i=>PT[i]===null?'nothing logged':PT[i]+' patients, '+f1(SH[i])+' share'+(BD[i]?', '+nDays(BD[i]):''),[lo,hi]=lims(SH,FR);
 const line=`<section class="card">${ttl('My share, '+MOt(R.p),SH[m]===null?mN(M[m])+': no totals':`${mN(M[m])}: ${f1(SH[m])} mine, ${f1(FR[m])} fair`)}${BD[m]?`<p class="s amb b">${mN(M[m])}: ${nDays(BD[m])}</p>`:''}<div class="plot">${months(al,R.p)}<div class="over gap" style="top:-4px">${BD.map(n=>`<i class="${n?'on':''}">${n||''}</i>`).join('')}</div><div class="over" style="top:14px;height:110px">${svgL(pl(pth(FR,lo,hi),'#7E8E94',2,'stroke-dasharray="4 5"')+pl(pth(SH,lo,hi)),M.map((q,i)=>mN(q)+': '+f1(SH[i])+' mine, '+f1(FR[i])+' fair').join('. '))}${dots(SH,lo,hi,S.wide?v=>v.toFixed(1)+'%':null)}</div></div><div class="row s mu" style="gap:4px 16px;flex-wrap:wrap"><span class="row g8"><i style="width:18px;height:3px;border-radius:2px;background:var(--a)"></i>Mine</span><span class="row g8"><i style="width:18px;border-top:2px dashed #7E8E94"></i>Fair share</span>${BD.some(n=>n)?'<span class="row g8" style="white-space:nowrap"><i style="width:14px;height:14px;border-radius:7px;background:#F1DDB4"></i>Days not entered</span>':''}</div></section>`;
 const mo=R.p==='This month'||R.p==='Last month',nd0=mo?dim(R.f.slice(0,7)):0,bd=new Set(R.bad.map(x=>x[0])),dl=Array.from({length:nd0},(_,i)=>{const d=R.f.slice(0,8)+pad(i+1);return[d,RU.dayStat(d).seen]}),dm0=Math.max(1,...dl.map(x=>x[1]));
 const daily=mo&&v('Patients seen')?`<section class="card">${ttl('Patients seen each day',monY(R.f))}<div><div class="dd" role="img" aria-label="Patients seen each day. ${R.bad.length?'Totals not entered on '+R.bad.map(([d])=>dm(d)).join(', '):'All days have their totals'}">${dl.map(([d,n])=>`<i class="${bd.has(d)?'on':''}" style="height:${n?(n/dm0*100).toFixed(1):0}%"></i>`).join('')}</div><div class="ddx" aria-hidden="true">${dl.map((x,i)=>`<span>${i===0||(i+1)%5===0?i+1:''}</span>`).join('')}</div></div>${R.bad.length?'<div class="row g8 s mu"><i style="width:14px;height:14px;border-radius:4px;background:#D9A441"></i>Totals not entered that day</div>':''}</section>`:'';
 const bl=[...R.bad.map(([d,y])=>[d,WHY[y]||WHY.total,1]),...R.est.map(d=>[d,'Fair share estimated from hours',0])].sort((a,b)=>b[0].localeCompare(a[0])),bn=s.all?bl.length:6;
 const gaps=bl.length?grp(lab('Days to check'),box(bl.slice(0,bn).map(([d,y,x])=>{const t=`<span class="f1"><span class="b">${wd(d)}</span><span class="s ${x?'amb b':'mu'}" style="display:block">${y}</span></span><span class="s mu" style="white-space:nowrap">${fmt(RU.dayStat(d).seen)} seen</span>`;return S.view?`<div class="li">${t}</div>`:`<button type="button" class="li" ${on(()=>{S.d=d;S.keepD=1;go('today')})}>${t}<span class="mu">${ic('right',18)}</span></button>`}).join('')+(bl.length>6?`<button type="button" class="li b ac" ${on(()=>up(s,{all:!s.all}))}>${s.all?'Show fewer':'Show all '+bl.length}</button>`:''))+(R.bad.length?pmu('Patients seen on these days are in your counts. Fair share needs the totals.'):'')):'';
 const bars=v('Patients seen')?`<section class="card">${ttl('Patients seen, '+MOt(R.p),mN(M[m])+': '+(PT[m]===null?'–':fmt(PT[m])))}<div class="plot" style="flex:1 0 168px">${months(al,R.p)}${barsH(PT,m)}</div></section>`:'';
 const also=grp(lab('Also '+esc(R.lab)),box([v('Exams and re-exams')&&['Total exams',fmt(R.ex),fmt(R.re)+' re-exams'],v('Exams and re-exams')&&['Time on re-exams',R.rt],v('ROP')&&['ROP babies seen',fmt(R.rb),R.rv+' visits'],v('ROP')&&['ROP treatments',fmt(R.rt2)],v('EMR count')&&['Hospital EMR count',R.s.emrDays?fmt(R.emr):'–',R.emrN]].filter(Boolean).map(([a,b,c])=>li(a,`<span class="b">${b}</span>`,c)).join('')+li('Money',sw(s.money,()=>up(s,{money:!s.money}),'Show money'),s.money?R.adv+' advised · '+R.conf+' confirmed':'Hidden')));
 const yo=yoyBox('Workload',s.per),cmp=R.cmp&&!(s.yoy&&yoyT('Workload',s.per,()=>0))?tcard('Compared with the month before',table(...R.cmp)+(R.cmpN?`<p class="s mu" style="padding:4px 0 14px">${R.cmpN}</p>`:'')):'',aw=v('Time away')&&R.away.length?tcard('Time away from OPD',table(['','Times','Time','Missed'],R.away,30)):'';
 return S.wide?two(hero,tiles,'str')+daily+gaps+yo+line+bars+two(also,cl(cmp,aw)):hero+daily+gaps+tiles+yo+line+bars+also+cmp+aw}
// results at 6 months: never one added-up rate, and lost to follow-up kept apart
const resBox=o=>{const c=(z,k)=>{const n=z.S+z.Q+z.F;return z[k]+(n?` <span class="mu" style="font-weight:400">${Math.round(z[k]/n*100)}%</span>`:'')},row=(l,z)=>[l+` <span class="mu">${z.S+z.Q+z.F}</span>`,c(z,'S'),c(z,'Q'),c(z,'F')],n=z=>z.S+z.Q+z.F,h=['Eyes','Success','Qualified','Failure'];
 const li2=[o.fin&&['Retina on after all surgeries',o.on+' of '+o.fin,pc1(o.on/o.fin*100)+' of eyes operated for detachment, at their last result'],o.late&&['Late redetachment after oil removal',o.late,'After 3 months. Counted in qualified'],(o.saved||o.gone)&&['Endophthalmitis failures',o.saved+' · '+o.gone,'Eye saved · eye removed'],['Lost to follow-up',o.lost,'Not in the figures above'],['Waiting for a result',o.wait],['Not yet 6 months',o.soon]].filter(Boolean);
 return `<section class="card" style="gap:6px">${ttl('Results at 6 months',n(o.all)?'':'No results entered yet')}${n(o.all)?table(h,[row('All',o.all),row('Routine',o.rou),row('Late or complex',o.cx)].filter((r,i)=>!i||n([o.all,o.rou,o.cx][i])),22).replace('class="t"','class="t tt"')+`<div class="b" style="margin-top:12px">By diagnosis</div>`+table(h,Object.entries(o.dx).sort((a,b)=>n(b[1])-n(a[1])).map(([k,z])=>row(esc(k),z)),22).replace('class="t"','class="t tt"'):''}${li2.map(([a,b,c])=>li(a,`<span class="b">${b}</span>`,c)).join('')}</section>`};
// complications during surgery and at the 6-month check, apart. Rates only for eyes where the question was answered
const CPH=['Eyes','Moderate or severe','Only mild','None'],cpRows=(p,c)=>[['All',p.all],['Routine',p.rou],['Late or complex',p.cx]].filter((q,i)=>!i||q[1].n).map(([l,z])=>[l,fmt(z.n),c(z.h,z.n),c(z.m,z.n),fmt(z.n-z.h-z.m)]);
const cpBox=k=>{const c=(a,n)=>a+(n?` <span class="mu" style="font-weight:400">${Math.round(a/n*100)}%</span>`:''),part=(t,p,un)=>`<div class="b" style="margin-top:12px">${t}</div>`+(p.all.n?table(['',...CPH],cpRows(p,c),24).replace('class="t"','class="t tt"')+(Object.keys(p.it).length?table(['','Mild','Moderate','Severe'],cpItems(p),46).replace('class="t"','class="t tt"'):''):'<p class="mu">None entered yet</p>')+(p.un?`<p class="s mu">${un}</p>`:''),q=k.cat,ph=q.N+q.Y+q.O;
 return `<section class="card" style="gap:6px">${ttl('Complications','An eye with several is counted once, by the worst')}${part('During surgery',k.dur,plu(k.dur.un,'eye')+' without an answer, not counted.')}${part('At the 6-month check',k.aft,'Not graded, from earlier checks: '+plu(k.aft.un,'eye')+'. Open the check to grade.')}${k.aft.all.n?table(['By diagnosis',...CPH.slice(0,2)],Object.entries(k.aft.dx).sort((a,b)=>b[1].n-a[1].n).map(([l,z])=>[esc(l),fmt(z.n),c(z.h,z.n)]),46).replace('class="t"','class="t tt"'):''}${ph?li('Cataract since surgery',`<span class="b">${q.Y+q.O} of ${ph}</span>`,'Of phakic eyes. '+q.O+' already operated. Not counted as a complication'):''}</section>`};
function bodyX(R){const x=R.x,v=vis,L=RU.LOW,pts=[x.vS.a,x.vS.b,x.vI.a,x.vI.b].filter(y=>y!==null),lo=Math.min(5,...pts),AX=L.slice(lo),px=i=>(4+(i-lo)*92/(AX.length-1)).toFixed(1);
 const hero=`<section class="card" style="border-radius:24px;padding:22px 20px;justify-content:center;gap:16px"><div><div style="font-size:80px;line-height:.95;font-weight:500;letter-spacing:-.04em" class="ac">${fmt(x.surg)}</div><div style="font-size:20px;font-weight:600">${x.surg===1?'surgery':'surgeries'}</div></div><div><div style="font-size:48px;line-height:1;font-weight:500;letter-spacing:-.03em" class="ac">${fmt(x.inj)}</div><div style="font-size:20px;font-weight:600">${x.inj===1?'injection':'injections'} advised</div></div></section>`;
 const tiles=`<div class="t2">${v('Complications')?tile(pc1(x.cp),'Moderate or severe complications',x.cn?x.c+' of '+x.cn+(x.cn===1?' eye':' eyes'):'No results added')+tile(pc1(x.rpp),'Repeat surgery',x.fu?x.rp+' of '+x.fu:'No results added'):''}${v('Opinions')?tile(fmt(x.op),'Opinions given to fellows'):''}${v('ROP')?tile(fmt(x.rb),'ROP babies seen',x.rv+' visits'):''}</div>`;
 const row=([l,q,n])=>`<div><div class="row" style="justify-content:space-between;font-size:15px"><span>${l}</span><span class="s mu">${n}</span></div>${q.n?`<div role="img" aria-label="${l}: ${L[q.a]} before, ${L[q.b]} after" style="position:relative;height:26px"><span style="position:absolute;top:12px;left:0;right:0;height:1px;background:var(--ln)"></span><span style="position:absolute;top:11px;left:${px(Math.min(q.a,q.b))}%;width:${(Math.abs(q.b-q.a)*92/(AX.length-1)).toFixed(1)}%;height:3px;background:var(--a)"></span><span style="position:absolute;top:6px;left:${px(q.a)}%;width:13px;height:13px;margin-left:-6px;border:2px solid var(--a);border-radius:50%;background:#fff"></span><span style="position:absolute;top:${q.a===q.b?9:5}px;left:${px(q.b)}%;width:${q.a===q.b?7:15}px;height:${q.a===q.b?7:15}px;margin-left:-${q.a===q.b?3:7}px;border-radius:50%;background:var(--a)"></span></div>`:'<div class="s mu" style="height:26px">Add results to see this</div>'}</div>`;
 const nz=l=>l.length?l.map(([a,b])=>[esc(a),b]):[['None','–']];
 const ty=v('Surgeries by type')?hbars('Surgeries by type',x.ty):'',dg=v('Surgeries by diagnosis')?hbars('Surgeries by diagnosis',x.dg):'',ij=v('Injections and lasers')?tcard('Injections',table(['','Advised'],nz(x.ia),62)):'',la=v('Injections and lasers')?tcard('Lasers',table(['','Advised'],nz(x.la),62)):'';
 const ro=v('ROP')&&x.rt2?tcard('ROP treatments',table(['','Done'],[...x.ro.map(([a,b])=>[esc(a),b]),['All',x.rt2]],70)):'',nc=v('Notable cases')&&x.nc.length?grp(lab('Notable cases'),box(x.nc.map(([d,a])=>li(esc(a),`<span class="s mu" style="white-space:nowrap">${MN[d.slice(5,7)-1]} ${d.slice(0,4)}</span>`)).join(''))):'';
 const rz=(v('Results')&&x.surg?resBox(R.o):'')+(v('Complications')&&x.surg?cpBox(x.k):'');
 const yo=yoyBox('Excellence',R.p);return S.wide?two(hero,tiles,'str')+rz+yo+two(cl(ty,ij,ro),cl(dg,la,nc)):hero+tiles+rz+yo+ty+dg+ij+la+ro+nc}
// ---- OPD cases: every count for the period ----
const rowsB=l=>box(l.filter(Boolean).map(([a,b,c])=>li(a,`<span class="b" style="text-align:right">${b}</span>`,c)).join('')||'<div class="li mu">None</div>');
const signR=x=>{const n=Math.round(+x.toFixed(6));return sg(n)+fmt(Math.abs(n))},miT=x=>x===null?'–':(x/60).toFixed(1)+' min',avT=a=>a[1]?a[0]/a[1]:null,plu=(n,w)=>fmt(n)+' '+w+(n===1?'':'s'),pcO=(a,b)=>b?pc1(a/b*100):'–';
const listBtn=()=>`<div class="t2">${[['Surgeries list',false],['ROP treatments list',true]].map(([l,rop])=>`<button type="button" class="pill" style="justify-content:center" ${on(()=>open({t:'cases',rop}))}>${l}</button>`).join('')}</div>`;
function bodyO(R){const q=R.s,inOrder=(o,k)=>[...LISTS[k],...Object.keys(o).filter(x=>!LISTS[k].includes(x))].filter(x=>o[x]).map(x=>[esc(x),fmt(o[x])]);
 const proc=k=>{const o={};for(const x in q.tr)if(x.startsWith(k+'|'))o[x.slice(k.length+1)]=q.tr[x];return rowsB([...LISTS[k],...Object.keys(o).filter(x=>!LISTS[k].includes(x))].filter(x=>o[x]).map(x=>[esc(x),fmt(o[x].adv),plu(o[x].eyes,'eye')+(k==='Lasers'?', '+plu(o[x].sit,'sitting'):'')+', '+fmt(o[x].done)+' marked done']))};
 const las=q.rop.filter(v=>/laser/i.test(v.drug)).length,ex=q.ex[0]+q.rt[0],tm=(l,a,w='timed')=>[l,miT(avT(a)),a[1]?fmt(a[1])+' '+w:''];
 const pat=grp(lab('Patients'),rowsB([['Unique patients',fmt(q.seen),plu(q.days,'working day')+(q.days?', '+(q.seen/q.days).toFixed(1)+' a day':'')],['Paying · Free',fmt(q.pay)+' · '+fmt(q.free)],['Post-op visits',fmt(q.post)],['Opinions to fellows',fmt(q.op)],['ROP telescreening',fmt(q.tele)]]));
 const fair=grp(lab('Against fair share'),q.cnt?rowsB([['Result',rat(q.ratio),tone(R)+'. Within '+q.ba+'% counts as fair'],['With opinions and telescreening',rat(q.ratioC)],['Above or below fair share',signR(q.seenC-q.exp),signR(q.cred-q.exp)+' with opinions'],['Present for',fmt(q.P)+' of '+fmt(q.T),q.T>q.P?'Away for '+plu(q.T-q.P,'patient'):''],['Days above · within · below',q.above+' · '+q.within+' · '+q.below],['Days counted',q.cnt,q.left+q.out?q.left+' without full totals, '+q.out+' away or left out':'']]):box('<div class="li mu">No day in this period has its OPD total.</div>'));
 const emr=grp(lab('EMR and this app'),q.emrDays?rowsB([['Hospital EMR',fmt(q.emr),plu(q.emrDays,'day')+' with an EMR count'],['This app, same days',fmt(q.emrMine)],['Missing from this app',signR(q.emr-q.emrMine)],['Captured',pcO(q.emrMine,q.emr)]]):box('<div class="li mu">No EMR count in this period.</div>'));
 const inv=grp(lab('Investigations'),rowsB(inOrder(q.inv,'Investigations'))),drg=grp(lab('Prescriptions'),rowsB([q.gp&&['Gp issued',fmt(q.gp)],...inOrder(q.drugs,'Drugs')])),ind=grp(lab('Indentations'),rowsB([['Indentations done',fmt(q.ind)]]));
 const ij=grp(lab('Injections advised'),proc('Injections')),la=grp(lab('Lasers advised'),proc('Lasers')),su=grp(lab('Surgeries advised in OPD'),proc('Surgeries'),pmu('Surgeries you operated are in Excellence and in the surgeries list.'));
 const rop=grp(lab('ROP'),rowsB([['Babies seen in OPD',fmt(q.ropB),plu(q.ropV,'visit')],['Babies treated',fmt(q.ropT)],['Injections given',fmt(q.rop.length-las)],['Lasers given',fmt(las)]]));
 const time=grp(lab('Time'),rowsB([tm('Average exam',q.ex),tm('With indentation',q.exI),tm('Without indentation',q.exN),tm('Between patients',q.bt,'gaps'),['Utilisation',q.util===null?'–':Math.round(q.util)+'%','Share of OPD time spent with patients']]));
 const per=grp(lab('Time per patient'),rowsB([tm('All patients',q.tp,'gaps'),tm('With indentation',q.tpI,'gaps'),tm('Without indentation',q.tpN,'gaps')]),pmu('From one saved entry to the next.'));
 const re=grp(lab('Re-exams'),rowsB([['Re-examined patients',fmt(q.reP),q.seen?pcO(q.reP,q.seen)+' of patients':''],['Re-exams',fmt(q.re),q.seen?pcO(q.re,q.seen)+' of patients':''],['Total exams',fmt(q.seen+q.re)],['Time on re-exams',q.rt[1]?dur(q.rt[0]/60):'–',q.rt[1]?fmt(q.rt[1])+' timed, average '+miT(q.rtA):''],['Share of exam time',q.rt[1]?pcO(q.rt[0],ex):'–']]));
 const sp=`<p class="s mu">${esc(R.span)}</p>`;
 return sp+(S.wide?two(cl(pat,fair,emr,rop,ind,time),cl(listBtn(),inv,drg,ij,la,su,per,re)):pat+fair+emr+inv+drg+ij+la+su+rop+ind+time+per+re+listBtn())}
// ---- periods of a table: day, week, month or financial year, newest first, kept inside the chosen dates ----
const AWL={Leave:'L',Permission:'P',OT:'O',Meeting:'M',Class:'C'},NTL={Free:'F','Paying new':'N','Paying review':'R'};
const buckets=(g,f0,t0)=>memo('b'+g+f0+t0+TODAY,()=>{const f=RU.first&&RU.first>f0?RU.first:f0,t=t0>TODAY?TODAY:t0,l=[];if(!RU.first||f>t)return l;
 const start=d=>g==='Day'?d:g==='Week'?wk(d):g==='Month'?d.slice(0,7)+'-01':fy(d)+'-04-01',next=d=>g==='Day'?addD(d,1):g==='Week'?addD(d,7):g==='Month'?addM(d.slice(0,7),1)+'-01':(+d.slice(0,4)+1)+'-04-01';
 for(let a=start(f);a<=t;a=next(a)){const e=addD(next(a),-1),x=a<f?f:a,y=e>t?t:e;l.push({f:x,t:y,part:x>a||y<e,n:g==='Day'?wd(a):g==='Week'?dm(a):g==='Month'?MN[a.slice(5,7)-1]+' '+a.slice(0,4):fy(a)+'–'+String(fy(a)+1).slice(2),marks:[],notes:[]})}
 let i=0;for(const d of Object.keys(DAYS).sort()){if(d<f||d>t)continue;while(i<l.length&&l[i].t<d)i++;if(!l[i])break;const b=l[i],D0=DAYS[d],mk=m=>b.marks.includes(m)||b.marks.push(m);
  (D0.notes||[]).forEach(n=>{if(NTL[n.t])mk(NTL[n.t]);b.notes.push([d,[n.t,n.x].filter(Boolean).join(': ')])});(D0.away||[]).forEach(a=>{mk(AWL[a.r]||'A');b.notes.push([d,(a.k==='Late'?'Late start, ':'')+[a.r,a.n].filter(Boolean).join(': ')])});if(D0.out){mk('X');b.notes.push([d,'Day left out'])}}
 return l});
// a long table shows 31 rows until asked for more. cells(b) gives one row's figures; all is the row for the whole period.
const longT=(k,h,B,cells,all,st)=>{const s=S.r,N=s[k]||31,w=(100-(h.length>4?26:34))/(h.length-1),row=(b,c)=>`<tr${b?'':' class="b"'}><th scope="row" style="${st||''}">${b?(b.notes.length&&k==='tn'?`<button type="button" style="text-align:left;color:var(--a);min-height:28px" aria-expanded="${s.to===b.f}" ${on(()=>up(s,{to:s.to===b.f?'':b.f}))}>${b.n}${b.marks.length?` <span class="s mu">${b.marks.join('')}</span>`:''}</button>`:b.n+(b.part&&k==='mn'?' *':'')):'All'}</th>${c.map(x=>`<td>${x}</td>`).join('')}</tr>${b&&k==='tn'&&s.to===b.f?`<tr><td colspan="${h.length}" style="text-align:left;font-weight:400" class="s">${b.notes.slice(0,40).map(([d,n])=>`<div style="padding:2px 0"><b class="b">${dm(d)}</b> ${esc(n)}</div>`).join('')}</td></tr>`:''}`;
 const L=[...B].reverse();return `<table class="t tt"><thead><tr>${h.map((x,i)=>`<th scope="col"${i?` style="width:${w.toFixed(1)}%"`:''}>${x||'<br>'}</th>`).join('')}</tr></thead><tbody>${all?row(null,all):''}${L.slice(0,N).map(b=>row(b,cells(b))).join('')}</tbody></table>${L.length>N?`<button type="button" class="li b ac" ${on(()=>up(s,{[k]:N+100}))}>Show more, ${L.length-N} left</button>`:''}`};
const GR=['Day','Week','Month','Year'];
// ---- Trends: figures only. Each item is [column names, sums => figures] ----
const D1=x=>x===null||x===undefined?'–':String(+x.toFixed(1)),mT=a=>a[1]?(a[0]/a[1]/60).toFixed(1):'–';
function trendT(){const o={General:{
  'Patients and exams':[['Patients','Re-exams','Total'],q=>[fmt(q.seen),fmt(q.re),fmt(q.seen+q.re)]],
  'My share and fair share':[['Mine','With opinions','Fair'],q=>[pc1(q.share),q.P?pc1(q.cred/q.P*100):'–',pc1(q.fair)]],
  'Workload ratio':[['Ratio','With opinions'],q=>[rat(q.ratio),rat(q.ratioC)]],
  'Me vs other doctors':[['Me','Others','Me, %','With opinions'],q=>q.vs===null?['–','–','–','–']:[D1(q.seenC/q.myW),D1(q.oP/q.oW),Math.round(q.vs)+'%',Math.round(q.vs*q.cred/(q.seenC||1))+'%'],'Patients a day for each full share.'],
  'Above or below fair share':[['Period','Running','Running, with opinions'],(q,r)=>[q.cnt?signR(q.seenC-q.exp):'–',signR(r[0]),signR(r[1])],'Running adds up from the first date shown.'],
  'EMR and this app':[['EMR','This app','Missing','Captured'],q=>q.emrDays?[fmt(q.emr),fmt(q.emrMine),signR(q.emr-q.emrMine),pcO(q.emrMine,q.emr)]:['–','–','–','–'],'Only days with an EMR count.'],
  'Opinions and telescreening':[['Opinions','Telescreening'],q=>[fmt(q.op),fmt(q.tele)]],'Post-op visits':[['Visits'],q=>[fmt(q.post)]],Indentations:[['Done'],q=>[fmt(q.ind)]]},
 'Surgery and ROP':{'Surgeries operated':[['Surgeries','Operating days'],q=>[fmt(q.surg.length),fmt(q.od)]],ROP:[['Babies','Visits','Injections','Lasers'],q=>{const l=q.rop.filter(v=>/laser/i.test(v.drug)).length;return[fmt(q.ropB),fmt(q.ropV),fmt(q.rop.length-l),fmt(l)]}]},
 'Time, in minutes':{'Exam time':[['All','With indent.','Without','Between'],q=>[mT(q.ex),mT(q.exI),mT(q.exN),mT(q.bt)]],'Time per patient':[['All','With indent.','Without'],q=>[mT(q.tp),mT(q.tpI),mT(q.tpN)],'From one saved entry to the next.'],Utilisation:[['Utilisation'],q=>[q.util===null?'–':Math.round(q.util)+'%']],
  'Re-exams':[['Patients','Of patients','Time','Average'],q=>[fmt(q.reP),pcO(q.reP,q.seen),q.rt[1]?dur(q.rt[0]/60):'–',mT(q.rt)]]}},add=(g,l,f)=>{o[g]={};l.forEach(k=>o[g][k]=f(k))},z={adv:0,eyes:0,sit:0,done:0};
 add('Investigations',LISTS.Investigations,k=>[['Done'],q=>[fmt(q.inv[k]||0)]]);add('Drugs and Gp',LISTS.Drugs,k=>[['Given'],q=>[fmt(q.drugs[k]||0)]]);o['Drugs and Gp']['Gp issued']=[['Issued'],q=>[fmt(q.gp)]];
 add('Injections',LISTS.Injections,k=>[['Advised','Eyes','Done'],q=>{const x=q.tr['Injections|'+k]||z;return[fmt(x.adv),fmt(x.eyes),fmt(x.done)]}]);add('Lasers',LISTS.Lasers,k=>[['Advised','Eyes','Sittings','Done'],q=>{const x=q.tr['Lasers|'+k]||z;return[fmt(x.adv),fmt(x.eyes),fmt(x.sit),fmt(x.done)]}]);
 add('Surgeries',LISTS.Surgeries,k=>[['Advised in OPD','Operated'],q=>[fmt((q.tr['Surgeries|'+k]||z).adv),fmt(q.surg.filter(v=>v.type===k).length)]]);return o}
function bodyT(R){const s=S.r,T=trendT();let g=Object.keys(T).find(k=>T[k][s.item]&&(!s.itemG||s.itemG===k));if(!g){g='General';s.item='Patients and exams';s.itemG=g}
 const[h,fn,note]=T[g][s.item],B=buckets(s.tg,R.f,R.t);let a=0,b=0;const run=new Map(B.map(x=>{const q=RU.sum(x.f,x.t);a=+(a+q.seenC-q.exp).toFixed(6);b=+(b+q.cred-q.exp).toFixed(6);return[x,[a,b]]})),val=g+'|'+s.item;
 const pick=`<span class="sel"><select aria-label="Item" ${inp(e=>{const i=e.value.indexOf('|');up(s,{itemG:e.value.slice(0,i),item:e.value.slice(i+1),to:''})})}>${Object.keys(T).map(k=>`<optgroup label="${esc(k)}">${Object.keys(T[k]).map(n=>`<option value="${esc(k+'|'+n)}" ${k+'|'+n===val?'selected':''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')}</select>${ic('down',16)}</span>`;
 return grp(pick,seg(GR,s.tg,x=>up(s,{tg:x,tn:0,to:''}),'','Rows by'))+`<section class="card" style="gap:6px"><div>${ttl(esc(s.item),esc(R.span))}</div>${longT('tn',[s.tg==='Week'?'Week from':s.tg==='Year'?'April to March':s.tg,...h],B,x=>fn(RU.sum(x.f,x.t),run.get(x)),fn(R.s,[a,b]))}${note?`<p class="s mu">${note}</p>`:''}<p class="s mu">Tap a coloured row to read its notes. F free, N paying new, R paying review, L leave, P permission, O OT, M meeting, C class, A other away, X day left out.</p></section>`}
// ---- Money: hidden until tapped, and hidden again on leaving the screen or the app ----
function bodyM(R){const s=S.r;
 if(!s.mon)return `<div class="state">${ic('money',44)}<b>Figures are hidden</b><span>They hide again when you leave this screen.</span><button type="button" class="pill fill" ${on(()=>up(s,{mon:true}))}>Show figures</button></div>`;
 const I=x=>inr(x).replace('₹',''),{adv,con}=R.m,rw=(l,a,b)=>`<tr${b?' class="b"':''}><th scope="row"${b?' style="font-weight:600"':''}>${l}</th>${[a[0],a[1],a[0]+a[1]].map(x=>`<td>${I(x)}</td>`).join('')}</tr>`,T0=a=>[0,1].map(i=>a[0][i]+a[1][i]+a[2][i]);
 const t1=`<section class="card" style="gap:6px">${ttl('Advised and confirmed',esc(R.span))}<table class="t tt"><thead><tr><th scope="col">₹</th>${['Paying','Free','Both'].map(x=>`<th scope="col" style="width:21%">${x}</th>`).join('')}</tr></thead><tbody>${rw('OPD advised',adv[0])+rw('OPD confirmed',con[0])+rw('OT advised',adv[1])+rw('OT confirmed',con[1])+rw('ROP advised',adv[2])+rw('ROP confirmed',con[2])+rw('Total advised',T0(adv),1)+rw('Total confirmed',T0(con),1)}</tbody></table><p class="s mu">Anything advised in OPD stays under OPD advised, on the day of the advice. OT and ROP advised show only cases with no earlier OPD advice. Confirmed money is added on the day it was done.</p></section>`;
 const a0=R.f<RU.first?RU.first:R.f,t=R.t>TODAY?TODAY:R.t,sl=S.c.sal.length?RU.salary(a0,t):0,p=(x,y)=>x&&y?pc1(x/y*100):'–',go2=lk(S.c.sal.length?'Change salary':'Add salary',()=>go('configure/salary'));
 const t2=grp(lab('Salary',S.view?'':go2),sl?rowsB([['Salary earned in this period',inr(sl),'Part months are counted by days'],['As a share of advised money',p(sl,R.m.advT)],['As a share of confirmed money',p(sl,R.m.conT)]]):box('<div class="li mu">No salary entered for this period.</div>'));
 const i=['Paying','Free'].indexOf(s.mc),of=x=>i<0?x[0]+x[1]:x[i],sm=m=>[of(T0(m.adv)),of(T0(m.con))],pay=i<0&&S.c.sal.length,B=buckets(s.mg,R.f,R.t),cells=(m,x)=>{const[A,C]=sm(m);return[I(A),I(C),...(pay?[p(x,A),p(x,C)]:[])]};
 const t3=grp(lab('Over time'),seg(GR,s.mg,x=>up(s,{mg:x,mn:0}),'','Rows by'),seg(['Both','Paying','Free'],s.mc,x=>up(s,{mc:x}),'','Patients'),`<section class="card" style="gap:6px">${longT('mn',[s.mg==='Week'?'Week from':s.mg==='Year'?'April to March':s.mg,'Advised','Confirmed',...(pay?['% of advised','% of confirmed']:[])],B,b=>cells(RU.money(b.f,b.t),pay?RU.salary(b.f,b.t):0),cells(R.m,sl))}<p class="s mu">In rupees. ${pay?'The last two columns are your salary as a share of the advised and confirmed money. ':''}* part of the ${s.mg==='Year'?'year':s.mg.toLowerCase()} only.</p></section>`);
 return S.wide?two(cl(t1,t2),cl(t3)):t1+t2+t3}
// ---- the lists of surgeries and ROP treatments ----
POP.cases=s=>{if(!s.cd)Object.assign(s,{cd:{f:TODAY.slice(0,7)+'-01',t:TODAY},per:'All time',flt:'',q:'',n:40});const rop=s.rop,all=[...(rop?DB.rop:DB.surg)],[f,t]=span(s.per,TODAY,RU.first,s.cd),key=x=>rop?x.drug:dxN(x.dx),opts=[...new Set([...LISTS[rop?'ROP treatments':'Surgery diagnoses'].map(dxN),...all.map(key)].filter(Boolean))],none=rop?'All treatments':'All diagnoses';
 const q=s.q.trim().toLowerCase(),l=all.filter(x=>x.date>=f&&x.date<=t&&(!s.flt||key(x)===s.flt)&&(!q||[x.uhid,x.type||x.drug,x.oth,dxT(x),dm(x.date),x.note].join(' ').toLowerCase().includes(q))).sort((a,b)=>b.date.localeCompare(a.date)||(b.ts||0)-(a.ts||0)),cnt=k=>{const m={};l.forEach(x=>{const n=k(x);if(n)m[n]=(m[n]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<span style="white-space:nowrap">${esc(k)} <b class="b">${n}</b></span>`).join(' · ')},las=l.filter(x=>/laser/i.test(x.drug||'')).length,set=o=>up(s,{...o,n:40});
 const dt=(k,n)=>`<div class="row g8 f1"><span class="s mu">${n}</span>${date(s.cd[k],x=>{s.cd[k]=x;if(s.cd.f>s.cd.t)s.cd[k==='f'?'t':'f']=x;set({})},n+' date').replace(/class="dt[^"]*"/,'style="flex:1;background:var(--w);padding:0 12px" class="dt"')}</div>`,big=(v,n)=>`<div class="f1"><b style="display:block;font-size:24px;line-height:1.2;font-weight:500;color:var(--ink)">${fmt(v)}</b><span class="s mu">${n}</span></div>`;
 return top(rop?'ROP treatments':'Surgeries',S.view?'Newest first':'Newest first. Tap one to edit it.')+`<div class="t2">${sel(s.per,PER,p=>set({per:p}),'Period')}${sel(s.flt||none,[none,...opts],x=>set({flt:x===none?'':x}),rop?'Treatment':'Diagnosis')}</div>${s.per==='Custom dates'?`<div class="row g8">${dt('f','From')}${dt('t','To')}</div>`:''}`
 +`<label class="box row g8 mu" for="csq" style="padding:0 16px">${ic('search',20)}<input id="csq" class="f1" style="height:50px;color:var(--ink)" autocomplete="off" aria-label="Search" placeholder="UHID, ${rop?'treatment':'surgery'} or note" value="${esc(s.q)}" ${inp(e=>set({q:e.value}))}></label>`
 +`<div class="card"><div class="row g8" aria-live="polite">${rop?big(l.length,'Treatments')+big(l.length-las,'Injections')+big(las,'Lasers')+big(new Set(l.map(x=>x.uhid)).size,'Babies'):big(l.length,'Surgeries')+big(new Set(l.map(x=>x.date)).size,'Operating days')}</div>${l.length?`<div class="s mu">${cnt(x=>rop?x.drug:x.type)}</div>${rop?'':`<div class="s mu">${cnt(x=>dxN(x.dx))}</div>`}`:''}</div>`
 +(l.length?box(l.slice(0,s.n).map(x=>{const a=`<span class="b num">${x.uhid}</span>`,b=esc(recT({k:rop?'r':'s',x}))+(x.oth?' · '+esc(x.oth):''),r=`<span class="s" style="white-space:nowrap">${dm(x.date)}</span>`;return S.view?li(a,r,b):lib(a,r,b,()=>edit(rop?'r':'s',x))}).join('')+(l.length>s.n?`<button type="button" class="li b ac" ${on(()=>up(s,{n:s.n+100}))}>Show more, ${l.length-s.n} left</button>`:'')):'<p class="mu">None found.</p>')};
// ---- Full report: choose the period and sections, look at it, then save the PDF ----
const SECS=[['monthly','Month by month'],['compare','Compared with earlier periods'],['casemix','Treatments and surgery'],['time','Time and re-exams'],['away','Other duties and time away'],['emr','EMR count'],['weekly','Week by week']];
function bodyF(R){const s=S.r,ch=o=>{Object.assign(s,o);s.pv=null;render()},busy=(f)=>{s.pvb=true;render();setTimeout(()=>{s.pvb=false;try{f()}catch(e){s.pv=null;say('saved','The report could not be made: '+(e&&e.message||e))}render()},30)};
 const opts=`<label class="box" for="fpn" style="display:block"><span class="li"><span>Name</span><input id="fpn" class="f1 b" style="height:44px;text-align:right" autocomplete="off" placeholder="Add your name" value="${esc(S.c.n1)}" ${inp(e=>{S.c.n1=e.value;ch({})})}></span></label>`
  +grp(lab('Include'),box(SECS.map(([k,l])=>li(l,sw(s.sec[k],()=>{s.sec={...s.sec,[k]:!s.sec[k]};ch({})},l))).join('')+li('Money',sw(s.money,()=>ch({money:!s.money}),'Money'),'Turns off again when you leave')+li('My daily notes',sw(s.fnotes,()=>ch({fnotes:!s.fnotes}),'My daily notes'),'Check they name no patient')),pmu('The summary, days to note and method are always included. Patient numbers never are.'))
  +`<div class="t2"><button type="button" class="sec" ${s.pvb?'disabled':''} ${on(()=>busy(()=>{pdf('Full',s.fper,s.fnotes,s.sec,true);s.pv=S.svg;s.pvz=false}))}>${s.pvb?'Working':'Preview'}</button><button type="button" class="pri" ${s.pvb?'disabled':''} ${on(()=>busy(()=>{pdf('Full',s.fper,s.fnotes,s.sec);if(!S.view)quiet()}))}>Save PDF</button></div>`;
 const pv=s.pv?grp(lab('Preview, '+s.pv.length+(s.pv.length===1?' page':' pages'),S.wide?'':lk(s.pvz?'Fit to screen':'Larger',()=>up(s,{pvz:!s.pvz}))),s.pv.map((g,i)=>`<div style="overflow-x:auto;background:#fff;border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.12)"><svg role="img" aria-label="Page ${i+1}" viewBox="0 0 595.28 841.89" style="display:block;width:${s.pvz&&!S.wide?'860px':'100%'};font-family:Helvetica,Arial,sans-serif">${g}</svg></div>`).join('')):`<div class="state" style="min-height:160px">${ic('full',40)}<span>Tap Preview to read the report here first.</span></div>`;
 return `<p class="s mu">${esc(R.span)}</p>`+(S.wide?`<div style="display:grid;grid-template-columns:340px minmax(0,1fr);gap:32px;align-items:start"><div class="col">${opts}</div><div class="col">${pv}</div></div>`:opts+pv)}
POP.share=q=>{const w=S.route==='excellence'?'Excellence':'Workload',r=S.r,p=S.route==='excellence'?r.xper:r.per;return top('Share as PDF',w+' · '+(p==='Custom dates'?rng(CD.f,CD.t):p))+box(`<label class="li" for="pn"><span>Name</span><input id="pn" class="f1 b" style="height:44px;text-align:right" autocomplete="off" placeholder="Add your name" value="${esc(S.c.n1)}" ${inp(e=>up(S.c,{n1:e.value}))}></label>`+(w==='Workload'?li('Money',sw(r.money,()=>up(r,{money:!r.money}),'Include money'),r.money?'Included':'Left out'):'')+(li('Last year',`<span class="b">${r.yoy&&yoyT(w,p,()=>0)?'Included':'Left out'}</span>`))+li('Patient details','<span class="b">Never included</span>'))+`<button type="button" class="pri" ${on(()=>{pdf(w,p);S.r.money=false;close();if(!S.view)quiet()})}>Download PDF</button>`+(`<button type="button" class="sec" ${on(()=>go('full'))}>Full report instead</button>`)};
// the longer report: month and week tables, counts, times, last year and the days to explain
function fullData(p,withNotes){const[f0,t]=spanOf(p),f=RU.first&&RU.first>f0?RU.first:f0,s=RU.sum(f,t);
 const days=(a,b)=>RU.dates.filter(d=>d>=a&&d<=b&&RU.dayStat(d).seen).length,clean=x=>String(x).replace(/\d{6,}/g,'...').replace(/[^\x20-\xff]/g,'?'); // long numbers could be a UHID
 const parts=(start,next,cmp)=>{const l=[];for(let a=start(f);a<=t;a=next(a)){const e=addD(next(a),-1),x=a<f?f:a,y=e>t?t:e,q=RU.sum(x,y);if(q.entries||q.surg.length||q.rop.length||q.tele)l.push({a,q,n:days(x,y),...(cmp?cmp(x,y):{})})}return l};
 // the same dates of an earlier month, only where that month was being logged from those dates on
 const back=(x,y,n)=>{const m=addM(x.slice(0,7),-n),a=m+x.slice(7),e=+y.slice(8)===dim(y.slice(0,7))?m+'-'+pad(dim(m)):moveM(y,-n);if(+a.slice(8)>dim(m)||!RU.first||RU.first>a)return null;const q=RU.sum(a,e);return q.entries||q.surg.length?{q,n:days(a,e)}:null};
 const months=parts(d=>d.slice(0,7)+'-01',d=>addM(d.slice(0,7),1)+'-01',(x,y)=>({pm:back(x,y,1),py:back(x,y,12),part:x.slice(8)!=='01'||+y.slice(8)!==dim(y.slice(0,7))})),weeks=parts(wk,d=>addD(d,7));
 let ly=null;if(RU.first){const ny=nextY(RU.first),a=f<ny?ny:f;if(a<=t){const c=RU.sum(a,t),b=RU.sum(lastY(a),lastY(t));if(b.entries||b.surg.length)ly={f:a,t,a:c,b,am:RU.money(a,t),bm:RU.money(lastY(a),lastY(t)),an:days(a,t),bn:days(lastY(a),lastY(t))}}}
 const low=[];RU.dates.forEach(d=>{if(d<f||d>t||d>=TODAY)return;const n=RU.dayStat(d).seen;if(!n)return;const y=RU.dayShare(d,n);let why='';
  if(y.ok){if(n/y.exp<1-y.ba/100)why='Below fair share ('+(n/y.exp).toFixed(2)+'×)'}else if(y.why!=='away')why=WHY[y.why]||WHY.total;
  if(why){const D0=DAYS[d]||{};low.push({d,n,exp:y.ok?Math.round(y.exp):'–',why,note:withNotes?clean([...(D0.notes||[]).map(x=>[x.t,x.x].filter(Boolean).join(': ')),...(D0.away||[]).map(x=>[x.r,x.n].filter(Boolean).join(': '))].join('; ')):''})}});
 return{f,t,s,n:days(f,t),months,weeks,ly,low:low.reverse(),money:months.map(m=>{const e=addD(addM(m.a.slice(0,7),1)+'-01',-1),x=RU.money(m.a<f?f:m.a,e>t?t:e);return[m.a,x.advT,x.conT]}),aw:RU.awaySum(f,t,Date.now()),m:RU.money(f,t),st:S.c}}
// sec: which parts of the full report to put in, all if not given. look: only draw the pages for the preview.
function pdf(w,p,withNotes,sec,look){const h=S.hide,v=l=>!h[w+l],show=w==='Full'?{}:w==='Workload'?{seen:v('Patients seen'),vs:v('Me vs others'),surg:v('Surgeries'),exams:v('Exams and re-exams'),rop:v('ROP'),away:v('Time away'),emr:v('EMR count')}:{type:v('Surgeries by type'),diag:v('Surgeries by diagnosis'),inj:v('Injections and lasers'),rop:v('ROP'),comp:v('Complications'),res:v('Results'),note:v('Notable cases'),op:v('Opinions')},R=rep(p);
 const made=makePDF(w,{svg:look,name:S.c.n1,role:S.c.n2,money:S.r.money,show,R,X:R.x,LOW:RU.LOW,six:{...six(p),M:MO(p).map(mN),N:MOt(p)},Y:S.r.yoy&&w!=='Full'?yoyT(w,p,l=>h[w+l]):null,F:w==='Full'?{...fullData(p,withNotes!==false),sec}:null});
 if(look){S.svg=made;return}S.lastPdf=made;
 host.download((w==='Full'?'Full report':w)+' '+(p==='Custom dates'?rng(CD.f,CD.t):p==='All time'?'to '+rng(R.t,R.t):rng(R.f,R.t))+'.pdf',S.lastPdf,'application/pdf')}

// ============ PART 6: configure, first use, app updates, moving between screens ============
const MODS=[['lists','Lists','Treatments, investigations, drugs'],['prices','Prices','Paying, Free, sittings'],['presets','Quick presets',''],['fair','Fair share','How each doctor counts'],['dash','Dashboard and PDF','Name, what to show'],['salary','Salary','Private'],['backup','Backup',''],['hours','Advanced','Hours, timings, reminders'],['app','App updates','']];
const PRICED=['Injections','Lasers','Surgeries','Investigations','ROP treatments'],rs=n=>n==null?'not offered':'₹'+fmt(n);
const SHOWS={Workload:['Patients seen','Me vs others','Surgeries','Exams and re-exams','ROP','Time away','EMR count'],Excellence:['Surgeries by type','Surgeries by diagnosis','Injections and lasers','ROP','Results','Complications','Notable cases','Opinions']};
const priceRows=(o,put,laser)=>lin('pp','Paying, ₹',nin('pp',o.pay,x=>put({pay:x}),'–',120,7))+`<div class="li"><label for="pf">Free, ₹</label>${o.nof?'<span class="mu">Not offered</span>':nin('pf',o.free,x=>put({free:x}),'–',120,7)}</div><div class="li"><span class="f1"><span>Offered to Free patients</span></span>${sw(!o.nof,()=>put({nof:!o.nof}),'Offered to Free patients')}</div>${laser?`<div class="li"><span>Usual sittings</span>${step(o.sit,n=>put({sit:n}),1,1,'','Sittings')}</div>`:''}`;
const pickPrice=n=>{const o=at(D.kv.prices[n],S.c.start);Object.assign(S.c,{item:n,pay:String(o.p),free:o.f==null?'':String(o.f),nof:o.f==null,sit:o.s||1,saved:false})};
const starts=()=>`<div class="li"><span>Starts</span>${date(S.c.start,x=>up(S.c,{start:x,saved:false}),'Start date','').replace('dt past','dt')}</div>`;
const conf=(t,can,f,l='Confirm')=>`<div class="card" style="background:var(--t);gap:14px"><p class="b ac" style="font-size:17px" aria-live="polite">${t}</p>${can?`<button type="button" class="pri" ${on(f)}>${l}</button>`:''}</div>`;
const pmu=t=>`<p class="s mu">${t}</p>`;
// ---- backup: one file with everything. It carries the app code too when that has been changed, so a laptop shows the same figures ----
const backupText=()=>{sync();return JSON.stringify({app:'Retina Tracker',schema:SCHEMA,version:VERSION,made:rng(TODAY,TODAY)+', '+clock(),data:JSON.parse(strip({visits:DB.visits,surg:DB.surg,rop:DB.rop,days:DAYS,kv:Object.fromEntries(KVK.map(k=>[k,D.kv[k]]))})),...(host.code&&host.code.custom?{code:host.code.text}:{})})};
const makeBackup=()=>{S.c.bkd=TODAY;const n=new Date();host.download(`Retina Tracker backup ${rng(TODAY,TODAY)} ${pad(n.getHours())}-${pad(n.getMinutes())}.json`,backupText(),'application/json')};
const useData=d=>{D=DB=fill(d);DAYS=D.days;LISTS=D.kv.lists;S.off=D.kv.off;S.hide=D.kv.hide;S.mode=D.kv.set.mode;pullSet();Object.assign(S.c,at(D.kv.fair,TODAY),{item:''});RU=Rules(D);S.v=blankV();S.g=blankG();S.draft={};S.r.ready={}};
const restoreAll=d=>{const old=JSON.parse(strip(D)),swap=(x,m,undo)=>{useData(x);S.last={done:m,undo};say('saving','Saving');return host.replaceAll(JSON.parse(strip(D))).then(()=>{snapAll();say('saved',m,undo)},()=>{useData(JSON.parse(JSON.stringify(old)));snapAll();say('saved','Could not restore. Nothing was changed.')})};return swap(d,'Backup restored',()=>swap(old,'Changed back'))};
const BAD='That is not a Retina Tracker backup. Nothing was changed.';
const okRec=(l,...k)=>Array.isArray(l)&&l.every(x=>x&&typeof x.id==='string'&&typeof x.uhid==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&k.every(n=>x[n]!==undefined));
const parseBk=t=>{let d;try{d=JSON.parse(t)}catch(e){return{err:BAD}}const x=d&&d.data;if(!d||d.app!=='Retina Tracker'||!x)return{err:BAD};if(d.schema>SCHEMA)return{err:'This backup is from a newer version of the app. Update the app first.'};
 return okRec(x.visits,'inv','tr','drugs')&&x.visits.every(v=>Array.isArray(v.tr)&&Array.isArray(v.inv)&&Array.isArray(v.drugs))&&okRec(x.surg,'type')&&okRec(x.rop,'drug')&&x.days&&x.kv&&Object.values(x.days).every(q=>Array.isArray(q.away)&&Array.isArray(q.notes))?{d}:{err:'This backup file is damaged. Nothing was changed.'}};
// m: 0 restore over what is here, 1 first use on a new phone, 2 look at it on a laptop
const readBk=(t,m)=>{const{d,err}=parseBk(t);if(err){up(S.c,{bkErr:err});return}S.c.bkErr='';if(m===2){if(host.openWith&&host.openWith(d))return;viewBk(d)}else if(m){S.gate=null;restoreAll(d.data);go('patient')}else open({t:'restore',d})};
const MOD={
 lists(){const c=S.c,L=LISTS[c.kind],pr=c.nw!==null&&PRICED.includes(c.kind),n=c.nw,known=n&&D.kv.prices[n.name.trim()],las=c.kind==='Lasers'||(c.kind==='ROP treatments'&&/laser/i.test(n?n.name:'')),ready=n&&n.name.trim()&&(!pr||known||(n.pay!==''&&(n.nof||n.free!=='')));
  return `<div>${sel(c.kind,Object.keys(LISTS).filter(k=>k!=='Complications'),k=>up(c,{kind:k,nw:null}),'List','','width:100%')}</div>`+box(L.map((x,i)=>`<div class="li" style="gap:4px"><span class="f1 ${S.off[c.kind+x]?'mu':''}">${esc(c.kind==='Surgery diagnoses'?dxN(x):x)}</span><button type="button" class="ib mu" aria-label="Move ${esc(x)} up" ${on(()=>{if(i){[L[i-1],L[i]]=[L[i],L[i-1]];quiet()}})}>${ic('up',18)}</button>${sw(!S.off[c.kind+x],()=>{S.off[c.kind+x]=!S.off[c.kind+x];quiet()},x+' shown on the form')}</div>`).join(''))
  +(n?`<section class="card"><label class="fld" for="nn"><span>New item</span><input id="nn" autocomplete="off" placeholder="Name" value="${esc(n.name)}" ${inp(e=>up(n,{name:e.value}))}></label>${pr&&!known?`<div>${priceRows(n,o=>up(n,o),las)}</div>`:known&&pr?pmu('Uses the price already set.'):''}<div class="row g8"><button type="button" class="sec f1" ${on(()=>up(c,{nw:null}))}>Cancel</button><button type="button" class="pri f1" ${ready?'':'disabled'} ${on(()=>{const x=n.name.trim();if(!L.includes(x)){L.push(x);if(pr&&!known)D.kv.prices[x]=[{from:DAY0,p:+n.pay,f:n.nof?null:+n.free,s:las?n.sit:1}];job(esc(x)+' added')}c.nw=null;render()})}>Add</button></div></section>`:`<button type="button" class="pill act" style="align-self:flex-start" ${on(()=>up(c,{nw:{name:'',pay:'',free:'',nof:false,sit:1}}))}>${ic('plus',18)}Add an item</button>`)+pmu('Hidden items stay in past figures.')},
 prices(){const c=S.c,P=D.kv.prices,names=Object.keys(P);if(!P[c.item])pickPrice(names[0]);const l=P[c.item],o=at(l,c.start),ls=[...LISTS.Lasers,'PRP laser'].includes(c.item),f=c.nof?null:+c.free,ch=[+c.pay!==o.p&&rs(o.p)+' to '+rs(+c.pay),f!==o.f&&'Free '+rs(o.f)+' to '+rs(f),ls&&c.sit!==(o.s||1)&&'sittings '+(o.s||1)+' to '+c.sit].filter(Boolean).join(', '),can=ch&&!c.saved&&c.pay!==''&&(c.nof||c.free!=='');
  return sel(c.item,names,x=>{pickPrice(x);render()},'Item','','width:100%')+box(priceRows(c,x=>up(c,{...x,saved:false}),ls)+starts())+conf(c.saved||(ch?`${esc(c.item)}: ${ch} from ${dm(c.start)}`:'No change yet'),can,()=>{const n=c.item,old=l,s=c.start;P[n]=[...l.filter(x=>x.from!==s),{from:s,p:+c.pay,f,s:c.sit}].sort((a,b)=>a.from.localeCompare(b.from));c.saved=`Saved. ${esc(n)} changes on ${dm(s)}.`;job('Price saved',()=>{P[n]=old;c.saved=false})})+pmu('Entries before this date keep the old price.')
  +(l.length>1?grp(lab('Price history'),box([...l].reverse().map((x,i)=>`<div class="li"><div class="f1"><div class="b num">${rs(x.p)}</div><div>Free ${rs(x.f)}${ls?' · '+x.s+(x.s>1?' sittings':' sitting'):''}</div></div><span class="s mu">${x.from===DAY0?'From the start':'From '+dm(x.from)}</span>${x.from===DAY0?'':lk('Remove',()=>{const n=c.item,old=P[n];P[n]=old.filter(y=>y!==x);c.saved=false;job('Price removed',()=>{P[n]=old})})}</div>`).join(''))):'')},
 presets(){const c=S.c,d=p=>[...p.inv,...p.tr.map(t=>t.name+(t.k==='Lasers'&&t.n>1?' x'+t.n:'')),...p.drugs,p.gp&&'Gp'].filter(Boolean).join(' · ');return box(c.pres.length?c.pres.map(p=>`<div class="li"><div class="f1"><div class="b">${esc(p.n)}</div><div>${esc(d(p))}</div></div>${lk('Remove',()=>{const o=c.pres;c.pres=o.filter(x=>x!==p);job('Preset removed',()=>{c.pres=o})})}</div>`).join(''):'<div class="li mu">None</div>')+`<button type="button" class="pri" ${on(()=>open({t:'newpre',n:'',inv:[],tr:[]}))}>Make a preset</button>`+pmu('Presets show on the New patient screen. Treatments are added as advised.')},
 fair(){const c=S.c,was=at(D.kv.fair,c.start),u=k=>x=>up(c,{[k]:x,saved:false}),r=(l,s,k,by,m=0)=>li(l,step(c[k],u(k),by,m,'',l),s),ch=[['Medical officer',was.mo,c.mo],['Fellow',was.fe,c.fe],['Me',was.me,c.me],['Credit',was.cr,c.cr],['Band',was.ba,c.ba]].filter(x=>x[1]!==x[2]).map(x=>x[0]+': '+x[1]+' to '+x[2]).join(', ');
  return box(r('Medical officer','Sees a full share','mo',.5)+r('Fellow','Expected to see half','fe',.25)+r('Me','I count as a medical officer','me',.5)+r('Opinion or ROP telescreening','Credit for each one','cr',.25)+r('Within band, %','Either side still counts as fair','ba',1)+starts())+conf(c.saved||(ch?ch+' from '+dm(c.start):'No change yet'),ch&&!c.saved,()=>{const old=D.kv.fair,s=c.start;D.kv.fair=[...old.filter(x=>x.from!==s),{from:s,mo:c.mo,fe:c.fe,me:c.me,cr:c.cr,ba:c.ba}].sort((a,b)=>a.from.localeCompare(b.from));c.saved='Saved. Starts '+dm(s)+'.';job('Fair share saved',()=>{D.kv.fair=old;c.saved=false})})+pmu('Days before this date keep the old rule.')},
 dash(){const c=S.c,t=(id,l,k)=>`<label class="li" for="${id}"><span>${l}</span><input id="${id}" class="in f1" style="max-width:230px" autocomplete="off" value="${esc(c[k])}" ${inp(e=>{c[k]=e.value;auto()})}></label>`;return box(t('n1','Name','n1')+t('n2','Designation','n2'))+seg(['Workload','Excellence'],c.scr,x=>up(c,{scr:x}),'','Screen')+box(SHOWS[c.scr].map(l=>`<div class="li"><span>${l}</span>${sw(!S.hide[c.scr+l],()=>{S.hide[c.scr+l]=!S.hide[c.scr+l];quiet()},'Show '+l)}</div>`).join(''))+pmu('Hidden items leave the PDF too.')},
 salary(){const c=S.c,mn=m=>MN[m.slice(5)-1]+' '+m.slice(0,4),l=[...c.sal].sort((a,b)=>b.m.localeCompare(a.m)),e=c.sed,rep=c.sal.find(x=>x.m===c.sm&&x!==e);
  return `<section class="card">${e?`<b class="b">Edit ${mn(e.m)}</b>`:''}<label class="li" for="s1" style="padding:0"><span>Monthly salary, ₹</span><input id="s1" type="${c.salS?'text':'password'}" class="in" style="width:150px" inputmode="numeric" autocomplete="off" value="${esc(c.s1)}" ${inp(x=>up(c,{s1:digits(x.value,8)}))}></label><label class="li" for="sm" style="padding:0"><span>From</span><input id="sm" type="month" class="in" value="${c.sm}" ${inp(x=>x.value&&up(c,{sm:x.value}))}></label>${rep&&c.s1?`<p class="amb s b">This replaces the amount saved for ${mn(c.sm)}.</p>`:''}<div class="row g8">${e?`<button type="button" class="sec f1" ${on(()=>up(c,{sed:null,s1:''}))}>Cancel</button>`:''}<button type="button" class="pri f1" ${c.s1?'':'disabled'} ${on(()=>{const o=c.sal;c.sal=[...o.filter(x=>x!==e&&x!==rep),{m:c.sm,a:+c.s1}];c.sed=null;c.s1='';job('Salary saved',()=>{c.sal=o})})}>Save</button></div></section>`
  +(l.length?grp(lab('Saved amounts',lk(c.salS?'Hide':'Show',()=>up(c,{salS:!c.salS}))),box(l.map((x,i)=>`<div class="li" style="gap:4px"><div class="f1"><div class="b num">${c.salS?'₹'+fmt(x.a):'••••••'}</div><div>From ${mn(x.m)}${i?', until '+mn(l[i-1].m):''}</div></div>${lk('Edit',()=>{up(c,{sed:x,s1:String(x.a),sm:x.m});toTop()})}<button type="button" class="ib mu" style="margin-right:-12px" aria-label="Delete ${mn(x.m)}" ${on(()=>{const o=c.sal;c.sal=o.filter(y=>y!==x);if(c.sed===x){c.sed=null;c.s1=''}job('Deleted',()=>{c.sal=o})})}>${ic('trash',18)}</button></div>`).join(''))):'')+`<div class="row g8 s mu">${ic('detail',18)}<span>Only in Money. Never on Workload, Excellence or a PDF.</span></div>`},
 backup(){const c=S.c;return box(li('Last backup',`<span class="b ${bkDue()?'amb':''}">${c.bkd?wd(c.bkd):'Never'}</span>`,c.bkd?bkText().replace(/^t/,'T'):'')+(host.safe===undefined?'':li('Protected storage',host.safe?'<span class="b">On</span>':`<span class="b amb">Off</span>`,host.safe?'The browser will not clear your entries by itself':'The browser could clear your entries if space runs low')))+(host.safe===false?`<div class="note"><span class="f1">You will be reminded to back up every day until this is on. If your browser asks to store data, tap Allow.</span></div><button type="button" class="sec" ${on(()=>{host.protect().then(v=>{S.c.sfNo=!v;render()})})}>Turn on protection</button>${S.c.sfNo?'<p role="status" class="s amb">Your browser did not agree. Keep backing up every day.</p>':''}`:'')+`<button type="button" class="pri" ${on(()=>{makeBackup();job('Backup saved to Downloads')})}>Back up now</button><button type="button" class="sec" ${on(()=>pickFile('.json,application/json',t=>readBk(t)))}>Restore from a backup</button>`+(c.bkErr?`<p role="alert" style="color:var(--red)">${c.bkErr}</p>`:'')+pmu('Everything is kept only on this phone. A backup makes one file in Downloads, with your entries and settings. Copy it to your laptop and open it there. The file holds patient UHIDs, so keep it safe.')},
 hours(){const c=S.c,t=(id,l,k)=>`<label class="li" for="${id}"><span>${l}</span><input id="${id}" type="time" class="in num" value="${c[k]}" ${inp(e=>{c[k]=e.value;auto()})}></label>`,r=(l,s,k,by,m)=>li(l,step(c[k],x=>{c[k]=x;auto()},by,m,'',l),s);return grp(lab('Work hours'),box(t('h1','Work starts','h1')+t('h2','Work ends','h2')+t('h3','Ask if I started late after','h3')))+grp(lab('Exam times to ignore'),box(r('Exams shorter than','Seconds','mi',10,0)+r('Re-exams shorter than','Seconds','mr',10,0)+r('Gaps between patients shorter than','Seconds','mg',10,0)+r('Exams longer than','Minutes','ig',5,5)))+grp(lab('Backup'),box(r('Remind me after',c.rd?'Days without a backup':'Reminder is off','rd',1,0)))}
};
function viewConfig(){const c=S.c,m=MODS.find(x=>x[0]===(c.mod||(S.wide?'lists':''))),sub=(k,s)=>k==='presets'?S.c.pres.length+(S.c.pres.length===1?' preset':' presets'):k==='backup'?(S.c.bkd?'Last: '+bkText():'Never backed up'):k==='app'?'Version '+VERSION:s;
 const menu=box(MODS.map(([k,l,s])=>`<button type="button" class="li" ${S.wide&&m[0]===k?'aria-current="true" style="color:var(--a)"':''} ${on(()=>S.wide?up(c,{mod:k,saved:false,nw:null}):go('configure/'+k))}><div class="f1"><div class="b">${l}</div><div>${sub(k,s)}</div></div><span class="mu">${ic('right',18)}</span></button>`).join(''));
 if(S.wide)return{body:`<header class="hd"><h1>Configure</h1></header><div class="two"><div>${menu}</div><section class="col"><h2 style="font-size:20px;font-weight:600;color:var(--ink)">${m[1]}</h2>${MOD[m[0]]()}</section></div>`};
 return{body:m?`<header class="hd"><button type="button" class="ib" aria-label="Back to Configure" ${on(()=>history.length>1&&S.deep?history.back():go('configure'))}>${ic('back',24)}</button><h1>${m[1]}</h1></header>`+MOD[m[0]]():`<header class="hd">${kebab()}<h1>Configure</h1></header>`+menu}}
// ---- first use, and opening a backup on a laptop ----
const pickFile=(acc,cb)=>{const i=document.createElement('input');i.type='file';i.accept=acc;i.onchange=()=>i.files[0]&&i.files[0].text().then(cb);i.click()};
const viewBar=()=>S.view?`<div class="note i" style="align-items:center;padding:6px 8px 6px 16px"><span class="f1"><b class="b">Viewing backup from ${esc(S.view.made)}</b><br><span class="s">View only</span></span><button type="button" class="pill act" ${on(()=>{S.view=null;useData(emptyData());S.gate='open';render();toTop()})}>Close</button></div>`:'';
const viewBk=d=>{useData(d.data);S.view={made:d.made};S.gate=null;go('workload')};
const gp=(t,s,x)=>`<div class="gate">${iris(84)}<div><h1>${t}</h1>${s?`<p class="mu">${s}</p>`:''}</div>${x}</div>`;
const GATE={
 install:()=>/Firefox/.test(navigator.userAgent)?gp('Retina Tracker','Put the app on this phone. You need internet once, for this step only.',`<div class="card" style="text-align:left"><b class="b">In Firefox</b><ol><li>Tap the three dots in the Firefox toolbar.</li><li>Tap <b class="b">Add app to Home screen</b>. It may be under <b class="b">More</b>, or be called <b class="b">Install</b>.</li><li>Open Retina Tracker from your home screen.</li></ol></div>${lk('Continue in the browser instead',()=>{S.gate='choose';render()})}<p class="s mu">Your entries stay on this phone. Nothing is sent anywhere.</p>`):gp('Retina Tracker','Put the app on this phone. You need internet once, for this step only.',`<button type="button" class="pri" ${on(()=>{host.install().then(ok=>{if(ok){S.inst=1;render()}})})}>Install</button>${S.inst?'<p class="b ac" role="status">Installing. Open Retina Tracker from your home screen in a moment.</p>':''}<div class="card" style="text-align:left"><b class="b">Nothing happens when you tap Install?</b><ol><li>Tap the three dots at the top right of Chrome.</li><li>Tap <b class="b">Add to Home screen</b>.</li><li>Open Retina Tracker from your home screen.</li></ol></div>${lk('Continue in the browser instead',()=>{S.gate='choose';render()})}<p class="s mu">Your entries stay on this phone. Nothing is sent anywhere.</p>`),
 choose:()=>gp('No entries were found on this phone','That is normal the first time. If you have logged patients here before, try again or restore your backup.',`<button type="button" class="pri" ${on(()=>location.reload())}>Try again</button><button type="button" class="sec" ${on(()=>pickFile('.json,application/json',t=>readBk(t,1)))}>Restore a backup</button><button type="button" class="sec" ${on(()=>{S.gate='name';render()})}>I’m new, start fresh</button>${S.c.bkErr?`<p role="alert" class="s" style="color:var(--red)">${S.c.bkErr}</p>`:''}`),
 name:()=>gp('Your name','It goes on the PDFs you share. You can change it later.',`<div class="card" style="text-align:left"><label class="fld" for="gn1"><span>Name</span><input id="gn1" autocomplete="off" placeholder="Dr." value="${esc(S.gn||'')}" ${inp(e=>up(S,{gn:e.value}))}></label><label class="fld" for="gn2"><span>Designation</span><input id="gn2" autocomplete="off" placeholder="Optional" value="${esc(S.gd||'')}" ${inp(e=>up(S,{gd:e.value}))}></label></div><button type="button" class="pri" ${on(()=>{if(S.gn)S.c.n1=S.gn.trim();if(S.gd)S.c.n2=S.gd.trim();S.gate=null;go('patient');job(S.gn?'Welcome':'Ready to log')})}>${S.gn&&S.gn.trim()?'Start':'Skip for now'}</button>`),
 open:()=>gp('Open a backup','See your reports on this laptop. You log patients on your phone.',`<button type="button" class="pri" ${on(()=>pickFile('.json,application/json',t=>readBk(t,2)))}>Choose the backup file</button>${S.c.bkErr?`<p role="alert" class="s" style="color:var(--red)">${S.c.bkErr}</p>`:''}<p class="s mu">To make one: on the phone, open Configure, then Backup. The file is only read here. Nothing is saved on this laptop.</p>`)};
// ---- app updates: Sync gets the newest code, tries it on a copy of the entries, then switches ----
const doSync=()=>{const s={t:'code',k:'get'},on1=()=>S.sheet===s,bad=(k,e)=>{if(on1()){s.k=k;s.err=String(e&&e.message||e);render()}};open(s);
 host.latest().then(t=>{if(!on1())return;if(!t){s.k='same';render();return}
  s.k='check';makeBackup();relink();render();return flush().then(()=>host.check(t)).then(r=>{if(!on1())return;if(!r.ok){bad('bad',r.err);return}return CHAIN.then(()=>host.useCode(t,r.version))})}).catch(e=>bad('off',e))};
POP.code=s=>{const cv=esc((host.code&&host.code.version)||VERSION),shut=`<button type="button" class="pri" ${on(close)}>Close</button>`;
 if(s.k==='get'||s.k==='check')return top('Syncing')+`<div class="state" style="min-height:220px" role="status">${iris(76)}<span>${s.k==='get'?'Looking for a newer version':'Backup made. Trying the new version on a copy of your entries'}</span></div>`;
 if(s.k==='same')return top('You have the latest version')+`<p>Version ${cv}. A change can take a few minutes to arrive here after it is made.</p>`+shut;
 if(s.k==='off')return top('Sync didn’t finish')+`<p role="alert">${esc(s.err)}</p><p>You are still on version ${cv}.</p><button type="button" class="pri" ${on(doSync)}>Try again</button>`;
 if(s.k==='bad')return top('The new version didn’t pass')+`<p role="alert">It was not loaded. <b class="b">Nothing changed.</b> You are still on version ${cv}.</p><div class="card"><div class="s mu">Tell the assistant this, ask it to fix it, then sync again:</div><div class="s" style="overflow-wrap:anywhere">${esc(s.err)}</div></div>`+shut;
 return top(`Go back to version ${esc(host.code.previous)}?`)+`<p>Your entries stay as they are. Sync brings the latest version back.</p><div class="foot"><button type="button" class="sec" ${on(close)}>Cancel</button><button type="button" class="pri" ${on(()=>{CHAIN.then(()=>host.goBack())})}>Go back</button></div>`};
MOD.app=()=>{const c=host.code||{version:VERSION};return box(li('This version',`<span class="b">${esc(c.version)}</span>`,esc(NEWS)))+`<button type="button" class="pri" ${on(doSync)}>Sync</button>${c.previous?`<button type="button" class="sec" ${on(()=>open({t:'code',k:'back'}))}>Go back to version ${esc(c.previous)}</button>`:''}`+pmu('Sync gets the latest version of the app. It needs internet, makes a backup first, and only brings in app code. Your entries never leave this phone.')};
const LOGN=[['patient','Patient'],['surgery','Surgery'],['today','Today']],REPN=[['workload','Workload'],['excellence','Excellence'],['opd','OPD cases'],['money','Money'],['trends','Trends'],['full','Report']];
const sec=r=>LOGN.some(x=>x[0]===r)?'log':REPN.some(x=>x[0]===r)?'report':'configure';
POP.menu=()=>'';
const drawer=()=>`<div class="scrim" data-scrim><div class="drawer" role="dialog" aria-modal="true" aria-label="Menu"><div class="row" style="margin-bottom:8px"><span class="f1 b" style="font-size:18px;padding-left:12px">Retina Tracker</span><button type="button" class="ib" aria-label="Close" ${on(close)}>${ic('close',20)}</button></div>${[['log','Log','Patients, surgery, today','patient'],['report','Dashboard','Workload, OPD, money, report','workload'],['configure','Configure',bkDue()?'Last backup '+bkText():'Lists, prices, backup','configure']].map(([k,l,s,r])=>`<button type="button" class="nav" ${sec(S.route)===k?'aria-current="page"':''} ${on(()=>go(S.lastIn&&S.lastIn[k]||r))}>${ic(k==='report'?'workload':k,24)}<span>${l}<small>${s}</small></span></button>`).join('')}</div></div>`;
const V={patient:viewPatient,surgery:viewSurgery,today:viewToday,workload:viewReport,excellence:viewReport,opd:viewReport,money:viewReport,trends:viewReport,full:viewReport,configure:viewConfig};
function html(){H=[];if(S.gate)return`<main id="m-gate"><div class="page">${GATE[S.gate]()}</div></main>`+statbar()+(S.sheet?sheet(POP[S.sheet.t](S.sheet)):'');const v=V[S.route](),s=sec(S.route);
 const tabs=s==='log'?LOGN:s==='report'?REPN:null;
 const main=`<main id="m-${S.route}-${S.c.mod}"><div class="page">${v.body}</div></main>`;
 const ov=S.sheet?(S.sheet.t==='menu'?drawer():sheet(POP[S.sheet.t](S.sheet))):'';
 if(!S.wide)return main+statbar()+(v.foot||'')+(tabs?`<nav class="tabs" aria-label="${s==='log'?'Log':'Dashboard'}">${tabs.map(([k,l])=>`<a href="#${k}" ${k===S.route?'aria-current="page"':''}>${ic(k,23)}<span>${l}</span></a>`).join('')}</nav>`:'')+ov;
 const nav=([k,l])=>`<a class="nav" href="#${k}" ${k===S.route?'aria-current="page"':''}>${ic(k,22)}<span class="f1">${l}</span></a>`;
 return `<nav class="rail" aria-label="Main"><div class="nm">Retina Tracker</div>${S.view?'':`<h2 style="padding-top:0">Log</h2>${LOGN.map(nav).join('')}`}<h2${S.view?' style="padding-top:0"':''}>Dashboard</h2>${REPN.map(nav).join('')}${S.view?'':`<div style="height:14px"></div>${nav(['configure','Configure'])}`}</nav>`+main+statbar()+ov}

const app=el;let opener=null,had=false,busy=false;
const morph=(a,b)=>{if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName||a.id!==b.id){a.replaceWith(b);return}
 if(a.nodeType===3){if(a.data!==b.data)a.data=b.data;return}if(a.nodeType!==1)return;
 for(const x of[...a.attributes])if(!b.hasAttribute(x.name))a.removeAttribute(x.name);
 for(const x of b.attributes)if(a.getAttribute(x.name)!==x.value)a.setAttribute(x.name,x.value);
 kids(a,[...b.childNodes]);if((a.nodeName==='INPUT'||a.nodeName==='SELECT')&&a.value!==b.value)a.value=b.value};
const kids=(a,n)=>{const o=[...a.childNodes];n.forEach((x,i)=>o[i]?morph(o[i],x):a.append(x));o.slice(n.length).forEach(x=>x.remove())};
function render(){const t=document.createElement('template');t.innerHTML=html();if(app.className!=='app '+(S.wide?'wide':'narrow'))app.className='app '+(S.wide?'wide':'narrow');
 kids(app,[...t.content.childNodes]);
 const d=app.querySelector('[role=dialog]');if(d&&!had){d.tabIndex=-1;d.focus()}if(!d&&had&&opener&&opener.isConnected)opener.focus({preventScroll:true});had=!!d}
function open(s){opener=document.activeElement;const was=S.sheet;S.sheet=s;if(!was&&!host.trial)try{history.pushState({sh:1},'')}catch(e){}render()}
function close(){if(!S.sheet)return;S.sheet=null;render();if(!host.trial&&history.state&&history.state.sh){pend=1;history.back()}}
function setRoute(r){const[a,b='']=r.split('/');let k=a==='day'?'today':a==='detail'?'opd':V[a]?a:'patient';if(S.view&&sec(k)!=='report')k='workload';if(k==='configure')S.c.mod=MOD[b]?b:'';const ch=k!==S.route;S.route=k;S.lastIn=S.lastIn||{};S.lastIn[sec(k)]=k;if(ch){hideM();S.r.pv=null;if(k==='today'&&!S.keepD)S.d=TODAY}S.keepD=0;if(sec(k)==='report'&&(ch||!S.r.ready[k])&&!S.r.load)enterR()}
let pend=0,queued=null;
function go(r,sh){if(pend){queued=[r,sh];return}const was=S.sheet;S.sheet=null;had=false;opener=null;try{host.trial?0:(was&&history.state&&history.state.sh)?history.replaceState(null,'','#'+r):location.hash.slice(1)!==r&&history.pushState(null,'','#'+r)}catch(e){}S.deep=1;setRoute(r);if(sh)open(sh);else{render();toTop()}}
function toTop(){const m=app.querySelector('main');if(m)m.scrollTop=0;scrollTo(0,0)}
listen(window,'popstate',()=>{if(pend){pend=0;if(queued){const q=queued;queued=null;go(...q);return}render();return}S.sheet=null;setRoute(decodeURIComponent(location.hash.slice(1)));render()});
listen(document,'click',e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();go(a.getAttribute('href').slice(1));return}
 const h=e.target.closest('[data-h]');if(h){if(!h.disabled)H[h.dataset.h](h);return}if(e.target.hasAttribute&&e.target.hasAttribute('data-scrim'))close()});
listen(document,'input',e=>{const i=e.target.dataset&&e.target.dataset.i;if(i!==undefined)H[i](e.target)});
listen(document,'keydown',e=>{if(!S.sheet)return;if(e.key==='Escape')close();if(e.key==='Tab'){const f=[...app.querySelectorAll('[role=dialog] button,[role=dialog] input,[role=dialog] select')].filter(x=>!x.disabled);if(!f.length)return;const a=f[0],z=f[f.length-1];if(e.shiftKey&&(document.activeElement===a||document.activeElement.getAttribute('role')==='dialog')){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
let hid=0;listen(document,'visibilitychange',()=>{if(document.hidden){hid=Date.now();hideM();render();saveDraft();flush().catch(()=>{})}else{tick(); if(Date.now()-hid>6e4&&sec(S.route)==='report'&&!S.r.load)loadR('change')}});
listen(window,'beforeunload',e=>{if(S.q&&!S.view){e.preventDefault();e.returnValue=''}});
const fit=()=>{const w=innerWidth>=960&&!phone;if(w!==S.wide){S.wide=w;render()}};listen(window,'resize',fit);
// ---- the date moves on if the app is left open overnight; a half-filled form is kept if the phone closes the app ----
function tick(){const n=ymdOf(Date.now());if(n===TODAY)return;const old=TODAY;TODAY=n;[S.v,S.g,S.draft.v,S.draft.g,S.draft.other].forEach(f=>{if(f&&!f.id&&f.date===old)f.date=n});if(S.d===old)S.d=n;if(CD.t===old)CD.t=n;S.asked='';relink();render()}
const hideM=()=>{if(S.r.money)S.r.pv=null;S.r.money=S.r.mon=S.r.sal=false};
const saveDraft=()=>{if(!S.view&&!S.gate&&!host.trial)host.draft({day:TODAY,v:fresh(S.v)?S.v:null,g:fresh(S.g)?S.g:null})};
let DT;for(const k of['input','click'])listen(document,k,()=>{clearTimeout(DT);DT=setTimeout(saveDraft,400)});
if(opt.draft&&opt.draft.day===TODAY){if(opt.draft.v)S.v={...blankV(),...opt.draft.v};if(opt.draft.g)S.g={...blankG(),...opt.draft.g}}
const TICK=setInterval(tick,30000);sig.addEventListener('abort',()=>{clearInterval(TICK);[T0,T1,T2,T4,T5].forEach(clearTimeout)});

S.wide=innerWidth>=960&&!phone;
const first=!data;
if(opt.view){S.view={made:opt.view.made};S.route='workload'}
else if(!host.trial&&host.mode==='laptop')S.gate='open';
else if(first)S.gate=host.installed?'choose':'install';
setRoute(host.trial||S.gate?'patient':decodeURIComponent(location.hash.slice(1)));render();
if(opt.flash)say('saved',opt.flash);
// used by the version check: draw every screen once, on a copy of the entries
const drawAll=()=>{const n=[];S.gate=null;for(const w of[false,true]){S.wide=w;for(const r of Object.keys(V)){S.route=r;S.sheet=null;S.r.ready={workload:1,excellence:1,opd:1,money:1,trends:1,full:1};S.r.load=null;S.r.err=false;
   if(r==='configure')for(const[k]of MODS){S.c.mod=k;render();n.push(app.innerHTML.length)}else if(sec(r)==='report'){for(const p of PER){S.r.per=S.r.xper=S.r.tper=S.r.fper=p;S.r.yoy=S.r.money=S.r.mon=S.r.sal=true;render();if(S.r.err)throw Error(r+' could not be drawn for '+p);n.push(app.innerHTML.length)}}else{render();n.push(app.innerHTML.length)}}}
  for(const w of['Workload','Excellence','Full'])for(const p of PER)pdf(w,p);
  S.r.pv=null;pdf('Full','All time',true,null,true);if(!S.svg.length||!S.svg[0])throw Error('The report preview is empty');
  const v=DB.visits[DB.visits.length-1],g=DB.surg[DB.surg.length-1];S.wide=false;if(v){edit('v',v);render()}if(g){edit('s',g);render()}
  return n.length};
return{stop(){ac.abort();app.textContent=''},drawAll,counts:()=>[DB.visits.length,DB.surg.length,DB.rop.length,Object.keys(DAYS).length],S,data:()=>D,rules:()=>RU,backupText,job,touch}}

// ============ PART 7: tests. Made-up entries with known answers. Returns a list of problems (empty = fine). ============
function selfTest(){const bad=[],near=(a,b)=>Math.abs(a-b)<.005,is=(n,a,b)=>{if(!(a===b||(typeof b==='number'&&typeof a==='number'&&near(a,b))))bad.push(`${n}: expected ${b}, got ${a}`)};
 const d='2026-03-10',n='2026-03-11',at0=(day,hm)=>msAt(day,hm),V=(id,uhid,date,o)=>({id,uhid,date,time:'09:00',ts:at0(date,'09:00')+(+id.slice(1))*1000,pay:'Paying',pin:'',inv:[],tr:[],drugs:[],ind:false,rop:false,gp:false,vaR:'Not taken',vaL:'Not taken',note:'',star:false,...o});
 const D=fill(emptyData());D.kv.set.sal=[{m:'2026-01',a:31000}];
 D.kv.prices.Avastin=[{from:'2026-01-01',p:1000,f:null,s:1},{from:n,p:2000,f:500,s:1}];D.kv.prices.OCT=[{from:'2026-01-01',p:100,f:40,s:1}];D.kv.prices.PRP=[{from:'2026-01-01',p:300,f:100,s:2}];D.kv.prices.Vitrectomy=[{from:'2026-01-01',p:5000,f:900,s:1}];
 D.visits=[V('v1','1111111111',d,{inv:['OCT'],startAt:at0(d,'09:00'),sec:300,reLog:[{t:at0(d,'11:00'),x:120}]}),V('v2','2222222222',d,{startAt:at0(d,'09:07'),sec:240,tr:[tr('Injections','Avastin','B',false)]}),
  V('v3','1111111111',d,{startAt:at0(d,'12:00'),sec:180}),V('v4','3333333333',d,{pay:'Free',inv:['OCT'],tr:[tr('Injections','Avastin','R',true)],startAt:at0(d,'09:15'),sec:20}),
  V('v5','4444444444',d,{tr:[{...tr('Lasers','PRP','L',true,2),dd:n}],vaL:'6/60'}),V('v6','5555555555',d,{tr:[tr('Surgeries','Vitrectomy','R',false)],vaR:'6/36'})];
 D.surg=[{id:'s1',uhid:'5555555555',date:n,ts:1,pay:'Paying',type:'Vitrectomy',eye:'R',dx:'RRD',star:true,res:{va:'6/12',c:'None',re:'No'},fu:{on:n,c:'None',re:'No',cp:{R:[]},cat:{R:'Y'}},ic:{R:[{n:'Iatrogenic retinal break',g:1}]}},{id:'s2',uhid:'6666666666',date:n,ts:2,pay:'Free',type:'Vitrectomy',eye:'L',dx:'VH',star:false,res:{va:'6/18',c:'Raised IOP',re:'Yes'},fu:{on:n,c:'Raised IOP',re:'Yes',cp:{L:[{n:'Raised IOP, on drops',g:1},{n:'Raised IOP, needed surgery',g:2}]},cat:{L:'X'}}}];
 D.days[d]={op:4,rop:'2',tot:'100',mo:4,fe:4,emr:'9',notes:[],away:[{k:'Left',r:'OT',f:'10:00',to:'10:30',a:'40',b:'60'}]};
 D.days[n]={op:0,rop:'',tot:'50',mo:4,fe:4,emr:'',notes:[],away:[{k:'Left',r:'OT',f:'10:00',to:'11:00',a:'',b:''}]};
 const R=Rules(D),s=R.sum(d,n),m=R.money(d,n),x=R.record(d,n);
 is('patients seen',s.seen,5);is('re-exams',s.re,2);is('days counted',s.cnt,1);is('days left out',s.left,1);
 is('fair share',R.dayShare(d,5).exp,80/6);is('workload ratio',s.ratio,5/(80/6));is('with opinions',s.ratioC,8/(80/6));is('me against others',s.vs,5/(75/5)*100);
 is('exam time',s.exA,270);is('re-exam time',s.rtA,150);is('time between patients',s.btA,(120+240)/2);
 is('OPD advised, paying',m.adv[0][0],100+2000+600+5000);is('OPD advised, free',m.adv[0][1],40);is('surgery advised once',m.adv[1][0],0);is('surgery, free',m.adv[1][1],900);
 is('confirmed',m.conT,100+40+600+5000+900);is('laser confirmed on its day',R.money(n,n).con[0][0],600);is('salary for two days',R.salary(d,n),2000);
 is('complications',x.cp,50);is('worst counts once',[x.k.aft.all.n,x.k.aft.all.h,x.k.aft.all.m].join(),'2,1,0');is('during surgery',[x.k.dur.all.n,x.k.dur.all.h,x.k.dur.all.m,x.k.dur.un].join(),'1,0,1,1');is('cataract apart',x.k.cat.Y+','+x.k.cat.X,'1,1');is('repeat surgery',x.rpp,50);is('vision before',R.LOW[x.vS.a],'6/36');is('vision after',R.LOW[x.vS.b],'6/12');is('notable cases',x.nc.length,1);is('injections advised',x.inj,2);
 is('time away',R.awaySum(d,n,at0(n,'20:00')).OT.min,90);is('missed',R.awaySum(d,n,at0(n,'20:00')).OT.miss,20);
 // leaving for the day: the total at leaving is enough; with only the day's total, the work hours decide (07:30 to 18:00)
 const L=(a,tot,f='12:45')=>{const X=fill(emptyData());X.visits=[V('v1','1111111111',d,{})];X.days[d]={op:0,rop:'',tot,mo:4,fe:4,emr:'',notes:[],away:[{k:'Left',r:'OT',f,to:'',a,b:'',rest:true}]};return Rules(X)};
 is('left midday, both totals',L('60','120').dayShare(d,1).exp,10);is('left midday, no day total',L('60','').dayShare(d,1).exp,10);is('left midday, by hours',L('','120').dayShare(d,1).exp,10);
 is('by hours is an estimate',L('','120').dayShare(d,1).est,'hours');is('known total is not an estimate',L('60','120').dayShare(d,1).est,'');is('estimated days',L('','120').sum(d,d).est.length,1);
 is('left midday, no totals',L('','').dayShare(d,1).ok,false);is('day without totals is listed',L('','').sum(d,d).miss.join(),d+',total');is('its patients still count',L('','').sum(d,d).seen,1);is('day with missing away totals',s.miss.join(),n+',missing');
 // ROP advice still counts as advised after the treatment is logged, and its money is advised once and confirmed once
 const Y=fill(emptyData());Y.visits=[V('v1','1111111111',d,{rop:true,tr:[tr('Injections','Avastin','B',false)]})];Y.rop=[{id:'r1',uhid:'1111111111',date:n,ts:1,pay:'Paying',drug:'Avastin',eye:'B',n:1}];const YR=Rules(Y),ym=YR.money(d,n);
 is('linked advice still counts',YR.record(d,n).inj,1);is('linked advice, money advised once',ym.advT,10000);is('linked advice, money confirmed once',ym.conT,10000);is('confirmed on the treatment day',YR.money(d,d).conT,0);Y.visits[0].tr.push(tr('Lasers','PRP','R',false,1));Y.rop.unshift({id:'r0',uhid:'1111111111',date:d,ts:0,pay:'Paying',drug:'PRP laser',eye:'R',n:1});const Z=Rules(Y).money(d,n),zp=Rules(Y).amt('PRP','Paying',d,'R',1);is('injection and laser advice link to their own kind',Z.advT,10000+zp);is('eyes advised',Rules(Y).sum(d,n).tr['Injections|Avastin'].eyes,2);is('babies treated',Rules(Y).sum(d,n).ropT,1);is('days below fair share',s.below,1);is('days seen',s.days,1);is('present for',s.P+' of '+s.T,'80 of 100');is('last 3 months',span('Last 3 months','2026-12-30','2025-09-01').join(),'2026-09-01,2026-11-30');is('total for the day',R.dayShare(d,5).T,100);

 const G=fill(emptyData()),g=(id,dx,date,eye,fu,o)=>({id,uhid:'1111111111',date,ts:+id.slice(1),pay:'Paying',type:'Vitrectomy',eye,dx,fu,...o});
 G.surg=[g('s1','RRD','2026-01-05','B',{on:'2026-07-06',e:{R:{r:'S'},L:{r:'F'}}},{cx:true}),g('s2','re RD','2026-02-05','L',{on:'2026-08-06',e:{L:{r:'Q'}}}),g('s3','SOR','2026-03-05','L',{on:'2026-09-06',e:{L:{r:'Q',w:'late'}}}),g('s4','Vit lavage','2026-03-05','R',{on:'2026-09-06',lost:true}),g('s5','VH','2026-03-05','R',{on:'2026-06-06',c:'None',re:'No'}),g('s6','VH','2026-12-05','R')];
 const go=Rules(G).outcomes('2026-01-01','2026-12-31','2026-12-30');is('results by eye',[go.all.S,go.all.Q,go.all.F].join(),'1,2,1');is('complex apart',[go.cx.S,go.cx.F,go.rou.Q].join(),'1,1,2');is('lost, waiting, not due',[go.lost,go.wait,go.soon].join(),'1,1,1');is('retina on after all surgeries',go.on+' of '+go.fin,'1 of 2');is('late redetachment',go.late,1);{const q=Rules(G).comps('2026-01-01','2026-12-31');is('earlier answers are not graded',q.aft.un+','+q.aft.all.n,'1,0')}is('lavage shown as rebleed',Rules(G).record('2026-01-01','2026-12-31').dg.some(q=>q[0]==='Rebleed'),true);is('new surgeries once each',fill(fill(G)).kv.lists.Surgeries.filter(q=>q==='SOR + reSOI').length,1);
 is('last financial year',span('Last financial year','2026-12-27','2025-09-01').join(),'2025-04-01,2026-03-31');is('a month before 31 March',moveM('2026-03-31',-1),'2026-02-28');
 return bad}

window.RetinaApp={version:VERSION,schema:SCHEMA,selfTest,start,Rules,fill,span,emptyData,PER};
})();

