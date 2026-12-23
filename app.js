(() => {
  const tg = window.Telegram?.WebApp;
  if (tg) { tg.ready(); tg.expand(); }
  const $ = id => document.getElementById(id);
  const fmt = n => Math.floor(Number(n) || 0).toLocaleString('en-US');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const tiers = [
    {name:'ROOKIE', at:0, image:'assets/coin-rookie.jpg', cls:'tier-rookie'},
    {name:'BRONZE', at:2500, image:'assets/coin-bronze.jpg', cls:'tier-bronze'},
    {name:'SILVER', at:15000, image:'assets/coin-silver.jpg', cls:'tier-silver'},
    {name:'GOLD', at:75000, image:'assets/coin-gold.jpg', cls:'tier-gold'},
    {name:'PLATINUM', at:300000, image:'assets/coin-diamond.jpg', cls:'tier-diamond'},
    {name:'DIAMOND', at:1000000, image:'assets/coin-legend.jpg', cls:'tier-legend'}
  ];
  const cards = {
    lab:{base:500, profit:120, mult:1.55, unlock:0},
    bank:{base:1200, profit:300, mult:1.62, unlock:2500},
    network:{base:3500, profit:750, mult:1.70, unlock:15000},
    reactor:{base:8000, profit:1500, mult:1.78, unlock:75000},
    tapEngine:{base:2000, profit:0, mult:1.80, unlock:0},
    energyMatrix:{base:2500, profit:0, mult:1.75, unlock:2500}
  };
  const defaults = {
    points:0, lifetimePoints:0, energy:1000, capacity:1000, tapPower:1, taps:0, rechargeRate:1,
    lastTick:Date.now(), passiveRemainder:0, lastDaily:'', missionDate:dayKey(), dailyTaps:0,
    missionClaimed:false, incomeMissionClaimed:false, streak:0, lastOffline:0,
    cards:{lab:0,bank:0,network:0,reactor:0,tapEngine:0,energyMatrix:0}
  };
  let state = {...defaults, cards:{...defaults.cards}};
  try {
    const old = JSON.parse(localStorage.getItem('ajoi_tap_v5') || localStorage.getItem('ajoi_tap_v4') || localStorage.getItem('ajoi_tap_v3') || localStorage.getItem('ajoi_tap_v2') || 'null');
    if (old) {
      state = {...defaults, ...old, cards:{...defaults.cards, ...(old.cards || {})}};
      if (!Number.isFinite(Number(old.lifetimePoints))) state.lifetimePoints = Number(old.points) || 0;
    }
  } catch {}
  state.points = Math.max(0, Number(state.points)||0);
  state.lifetimePoints = Math.max(state.points, Number(state.lifetimePoints)||0);
  state.energy = Math.max(0, Math.min(Number(state.energy)||0, Number(state.capacity)||1000));
  state.capacity = Math.max(1000, Number(state.capacity)||1000);
  state.tapPower = Math.max(1, Number(state.tapPower)||1);
  state.rechargeRate = Math.max(1, Number(state.rechargeRate)||1);
  const user = tg?.initDataUnsafe?.user;
  if ($('avatar')) $('avatar').textContent = (user?.first_name || 'A').slice(0,1).toUpperCase();
  const save = () => { try { localStorage.setItem('ajoi_tap_v5', JSON.stringify(state)); } catch { toast('Could not save on this device'); } };
  function toast(msg){const el=$('toast');if(!el)return;el.textContent=msg;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),1900);}
  const addPoints = n => { const v=Math.max(0,Math.floor(n)); state.points+=v; state.lifetimePoints+=v; };
  const profitPerHour = () => Object.keys(cards).reduce((sum,k)=>sum+state.cards[k]*cards[k].profit,0);
  const cost = k => Math.ceil(cards[k].base*Math.pow(cards[k].mult,state.cards[k]));
  const leagueIndex = () => { let i=0; for(let x=0;x<tiers.length;x++) if(state.lifetimePoints>=tiers[x].at)i=x; return i; };
  function render(){
    const idx=leagueIndex(), tier=tiers[idx], next=tiers[Math.min(idx+1,tiers.length-1)];
    $('points').textContent=fmt(state.points); $('boost-points').textContent=fmt(state.points);
    $('profit-hour').textContent=fmt(profitPerHour()); $('boost-profit').textContent=fmt(profitPerHour());
    $('energy').textContent=fmt(state.energy); $('capacity').textContent=fmt(state.capacity);
    $('energy-fill').style.width=Math.max(0,Math.min(100,state.energy/state.capacity*100))+'%';
    $('recharge-rate').textContent='+'+fmt(state.rechargeRate)+' / SEC';
    $('energy-status').textContent=state.energy>0?'READY TO TAP':'RECHARGING';
    $('tap-power').textContent=fmt(state.tapPower); $('tap-count').textContent=fmt(state.taps);
    $('streak').textContent=fmt(state.streak); $('offline-earned').textContent=fmt(state.lastOffline);
    $('league-name').textContent=tier.name; $('rank-name').textContent=tier.name;
    $('rank-points').textContent=fmt(state.lifetimePoints);
    $('league-next').textContent=idx===5?'TOP LEAGUE UNLOCKED':`Next: ${next.name} · ${fmt(next.at)} lifetime pts`;
    const progress=idx===5?100:Math.max(0,Math.min(100,(state.lifetimePoints-tier.at)/(next.at-tier.at)*100));
    $('level-progress').style.width=progress+'%';
    $('level-coin').className='level-coin '+tier.cls;
    $('level-coin-image').src=tier.image; $('level-coin-image').alt=tier.name+' AJOI coin';
    $('tap-button').className='coin-button '+tier.cls;
    $('coin-image').src=tier.image; $('coin-image').alt=tier.name+' AJOI coin';
    $('coin-name').textContent=tier.name+' EDITION';
    document.querySelectorAll('.league-step').forEach((el,i)=>{
      el.classList.toggle('reached',i<=idx); el.classList.toggle('current',i===idx);
      const img=el.querySelector('img'); if(img) img.alt=tiers[i].name+' coin';
    });
    for(const k of Object.keys(cards)){
      const lvl=state.cards[k], price=cost(k), locked=state.lifetimePoints<cards[k].unlock;
      $(k+'-level').textContent=lvl; $(k+'-cost').textContent=fmt(price);
      const btn=$('buy-'+k); btn.disabled=locked || state.points<price;
      btn.classList.toggle('is-locked',locked);
      const small=btn.querySelector('small');
      if(small) small.textContent=locked?'LOCKED':(state.points<price?'NEED POINTS':'UPGRADE');
      const lockNote=$('unlock-'+k); if(lockNote) lockNote.textContent=locked?`UNLOCK AT ${tiers.find(t=>t.at===cards[k].unlock)?.name || 'NEXT LEAGUE'}`:'';
    }
    $('tapEngine-profit').textContent='1';
    $('energyMatrix-profit').textContent='250';
    $('mission-fill').style.width=Math.min(100,state.dailyTaps)+'%';
    $('mission-status').textContent=Math.min(100,state.dailyTaps)+' / 100 TAPS';
    const dailyClaimed=state.lastDaily===dayKey();
    $('claim-daily').disabled=dailyClaimed; $('claim-daily').innerHTML=dailyClaimed?'CLAIMED':'CLAIM <b>+150</b>';
    $('home-daily').disabled=dailyClaimed; $('home-daily').textContent=dailyClaimed?'CLAIMED':'CLAIM';
    $('daily-status').textContent=dailyClaimed?'COMPLETED TODAY':'AVAILABLE NOW';
    const hasGenerator=Object.keys(cards).some(k=>state.cards[k]>0 && cards[k].profit>0);
    $('income-mission-status').textContent=state.incomeMissionClaimed?'REWARD CLAIMED':(hasGenerator?'READY TO CLAIM':'BUY AN INCOME CARD');
    $('claim-income').disabled=!hasGenerator || state.incomeMissionClaimed;
    $('claim-income').textContent=state.incomeMissionClaimed?'CLAIMED':'+250 CLAIM';
    $('verified-friends').textContent='0';
  }
  function applyElapsed(){
    if(state.missionDate!==dayKey()){
      state.dailyTaps=0; state.missionClaimed=false; state.incomeMissionClaimed=false; state.missionDate=dayKey();
    }
    const now=Date.now(), elapsed=Math.max(0,Math.floor((now-(Number(state.lastTick)||now))/1000));
    if(elapsed>0){
      const bounded=Math.min(elapsed,10800);
      const raw=profitPerHour()*bounded/3600+(state.passiveRemainder||0);
      const passive=Math.floor(raw); state.passiveRemainder=raw-passive;
      if(passive>0){addPoints(passive);state.lastOffline=passive;}
      state.energy=Math.min(state.capacity,state.energy+elapsed*state.rechargeRate);
      state.lastTick=now; save();
    }
    return elapsed;
  }
  const elapsedOnOpen=applyElapsed();
  if(elapsedOnOpen>0) render();
  setInterval(()=>{if(applyElapsed()>0)render();},1000);
  function floatPoints(x,y,n){const el=document.createElement('span');el.className='float-points';el.textContent='+'+fmt(n);const rect=$('home').getBoundingClientRect();el.style.left=(x-rect.left)+'px';el.style.top=(y-rect.top)+'px';$('home').appendChild(el);setTimeout(()=>el.remove(),750);}
  $('tap-button').addEventListener('pointerdown',e=>{
    applyElapsed();
    if(state.energy<1){toast('Energy is recharging');return;}
    state.energy--; addPoints(state.tapPower); state.taps++; state.dailyTaps=Math.min(100,state.dailyTaps+1);
    if(state.dailyTaps===100&&!state.missionClaimed){addPoints(100);state.missionClaimed=true;toast('Tap mission complete! +100 points');}
    save();render();floatPoints(e.clientX,e.clientY,state.tapPower);
    if(tg?.HapticFeedback)tg.HapticFeedback.impactOccurred('light');
  });
  function buy(k){
    const price=cost(k);
    if(state.lifetimePoints<cards[k].unlock){toast('Reach the required league first');return;}
    if(state.points<price){toast('Not enough AJOI points');return;}
    state.points-=price; state.cards[k]++;
    if(k==='tapEngine'){state.tapPower+=1;toast('Tap power increased!');}
    else if(k==='energyMatrix'){state.capacity+=250;state.energy=Math.min(state.capacity,state.energy+250);state.rechargeRate+=1;toast('Energy capacity and recharge increased!');}
    else toast('+'+fmt(cards[k].profit)+' profit per hour added!');
    save();render(); if(tg?.HapticFeedback)tg.HapticFeedback.notificationOccurred('success');
  }
  Object.keys(cards).forEach(k=>$('buy-'+k).addEventListener('click',()=>buy(k)));
  function claimDaily(){
    if(state.lastDaily===dayKey()){toast('Daily reward already claimed');return;}
    const yesterday=new Date(); yesterday.setDate(yesterday.getDate()-1);
    state.streak=state.lastDaily===dayKey(yesterday)?state.streak+1:1;
    addPoints(150);state.lastDaily=dayKey();save();render();toast('+150 daily points collected!');
  }
  $('claim-daily').onclick=claimDaily; $('home-daily').onclick=claimDaily;
  $('claim-income').onclick=()=>{
    const hasGenerator=Object.keys(cards).some(k=>state.cards[k]>0 && cards[k].profit>0);
    if(!hasGenerator||state.incomeMissionClaimed)return;
    addPoints(250);state.incomeMissionClaimed=true;save();render();toast('Income mission complete! +250');
  };
  document.querySelectorAll('.nav-item').forEach(btn=>btn.addEventListener('click',()=>{
    document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x===btn));
    document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id===btn.dataset.page));
    window.scrollTo({top:0,behavior:'smooth'});
  }));
  const community=window.AJOI_COMMUNITY_URL||'https://t.me/';
  $('community-link').href=community;
  const bot=(window.AJOI_BOT_USERNAME||'').replace(/^@/,'');
  const referralLink=bot?`https://t.me/${bot}?start=ref_${user?.id||'guest'}`:'';
  $('referral-box').textContent=referralLink||'Set your Telegram bot username in config.js';
  $('copy-referral').disabled=!referralLink;
  $('copy-referral').onclick=async()=>{if(!referralLink)return;try{await navigator.clipboard.writeText(referralLink);toast('Invite link copied');}catch{toast('Copy unavailable — copy the link above');}};
  $('export-save').onclick=()=>{
    const blob=new Blob([JSON.stringify({app:'AJOI TAP',version:5,exportedAt:new Date().toISOString(),state},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='ajoi-tap-save.json';a.click();URL.revokeObjectURL(url);toast('Progress backup downloaded');
  };
  render();
})();
