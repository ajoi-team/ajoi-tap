(() => {
  const tg = window.Telegram?.WebApp;
  if (tg) { tg.ready(); tg.expand(); }
  const $ = id => document.getElementById(id);
  const fmt = n => Math.floor(n).toLocaleString("en-US");
  const dayKey = () => new Date().toLocaleDateString("en-CA");
  const tiers = [
    {name:"ROOKIE", next:"BRONZE", at:2500, cls:"tier-rookie", symbol:"A", image:"assets/coin-rookie.jpg"},
    {name:"BRONZE", next:"SILVER", at:15000, cls:"tier-bronze", symbol:"B", image:"assets/coin-bronze.jpg"},
    {name:"SILVER", next:"GOLD", at:75000, cls:"tier-silver", symbol:"S", image:"assets/coin-silver.jpg"},
    {name:"GOLD", next:"DIAMOND", at:300000, cls:"tier-gold", symbol:"G", image:"assets/coin-gold.jpg"},
    {name:"DIAMOND", next:"LEGEND", at:1000000, cls:"tier-diamond", symbol:"D", image:"assets/coin-diamond.jpg"},
    {name:"LEGEND", next:"MAX", at:1000000, cls:"tier-legend", symbol:"✦", image:"assets/coin-legend.jpg"}
  ];
  const cards = {
    lab:{base:500,profit:120,mult:1.55},
    bank:{base:1200,profit:300,mult:1.62},
    network:{base:3500,profit:750,mult:1.7},
    reactor:{base:8000,profit:1500,mult:1.78},
    tapEngine:{base:2000,profit:0,mult:1.8},
    energyMatrix:{base:2500,profit:0,mult:1.75}
  };
  const defaults = {
    points:0, energy:1000, capacity:1000, tapPower:1, taps:0, rechargeRate:1,
    lastTick:Date.now(), passiveRemainder:0, lastDaily:"", missionDate:"", dailyTaps:0, missionClaimed:false, streak:0, lastOffline:0,
    cards:{lab:0,bank:0,network:0,reactor:0,tapEngine:0,energyMatrix:0}, incomeMissionClaimed:false
  };
  let state = {...defaults, cards:{...defaults.cards}};
  try {
    const old = JSON.parse(localStorage.getItem("ajoi_tap_v3") || localStorage.getItem("ajoi_tap_v2") || "null");
    if (old) state = {...defaults,...old,cards:{...defaults.cards,...(old.cards||{})}};
  state.tapPower = Math.max(1, Number(state.tapPower)||1);
  } catch {}
  const user = tg?.initDataUnsafe?.user;
  $("avatar").textContent = (user?.first_name || "A").slice(0,1).toUpperCase();
  const username = (user?.username || user?.first_name || "PLAYER").toString().slice(0,18).toUpperCase();
  function save(){ localStorage.setItem("ajoi_tap_v3",JSON.stringify(state)); }
  function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),1900);}
  function profitPerHour(){return Object.keys(cards).reduce((sum,k)=>sum+state.cards[k]*cards[k].profit,0);}
  function cost(k){return Math.ceil(cards[k].base*Math.pow(cards[k].mult,state.cards[k]));}
  function leagueIndex(){if(state.points>=1000000)return 5;if(state.points>=300000)return 4;if(state.points>=75000)return 3;if(state.points>=15000)return 2;if(state.points>=2500)return 1;return 0;}
  function render(){
    const idx=leagueIndex(), tier=tiers[idx], next=tiers[Math.min(idx+1,5)];
    $("points").textContent=fmt(state.points);
    $("boost-points").textContent=fmt(state.points);
    $("profit-hour").textContent=fmt(profitPerHour());
    $("boost-profit").textContent=fmt(profitPerHour());
    $("energy").textContent=fmt(state.energy);$("capacity").textContent=fmt(state.capacity);
    $("energy-fill").style.width=Math.max(0,Math.min(100,state.energy/state.capacity*100))+"%";
    $("recharge-rate").textContent="+"+state.rechargeRate+" / SEC";
    $("energy-status").textContent=state.energy>0?"READY TO TAP":"RECHARGING";
    $("tap-power").textContent=fmt(state.tapPower);$("tap-count").textContent=fmt(state.taps);
    $("streak").textContent=state.streak;$("offline-earned").textContent=fmt(state.lastOffline);
    $("league-name").textContent=tier.name;$("rank-name").textContent=tier.name;$("rank-points").textContent=fmt(state.points);
    $("league-next").textContent=idx===5?"TOP LEAGUE UNLOCKED":`Next: ${next.name} · ${fmt(next.at)} pts`;
    const prev=idx===0?0:tier.at, progress=idx===5?100:Math.max(0,Math.min(100,(state.points-prev)/(next.at-prev)*100));
    $("level-progress").style.width=progress+"%";
    $("level-coin").className="level-coin "+tier.cls;
    $("level-coin-image").src=tier.image;
    $("level-coin-image").alt=tier.name+" AJOI coin";
    $("tap-button").className="coin-button "+tier.cls;
    $("coin-image").src=tier.image;
    $("coin-image").alt=tier.name+" AJOI coin";
    $("coin-name").textContent=tier.name+" EDITION";
    for(const k of Object.keys(cards)){
      const lvl=state.cards[k], price=cost(k);
      $(k+"-level").textContent=lvl;
      $(k+"-cost").textContent=fmt(price);
      $("buy-"+k).disabled=state.points<price;
    }
    $("tapEngine-profit").textContent="1";
    $("energyMatrix-profit").textContent="250";
    $("mission-fill").style.width=Math.min(100,state.dailyTaps)+"%";
    $("mission-status").textContent=Math.min(100,state.dailyTaps)+" / 100 TAPS";
    const claimed=state.lastDaily===dayKey();
    $("claim-daily").disabled=claimed;$("claim-daily").innerHTML=claimed?"CLAIMED":"CLAIM <b>+150</b>";
    $("home-daily").disabled=claimed;$("home-daily").textContent=claimed?"CLAIMED":"CLAIM";
    $("daily-status").textContent=claimed?"COMPLETED TODAY":"AVAILABLE NOW";
    $("income-mission-status").textContent=Object.values(state.cards).some(v=>v>0)?"COMPLETED":"NOT COMPLETED";
  }
  function tick(){
    if(state.missionDate!==dayKey()){state.dailyTaps=0;state.missionClaimed=false;state.missionDate=dayKey();}
    const now=Date.now(), elapsed=Math.max(0,Math.floor((now-state.lastTick)/1000));
    if(elapsed>0){
      const raw=profitPerHour()*Math.min(elapsed,10800)/3600+(state.passiveRemainder||0);
      const passive=Math.floor(raw);state.passiveRemainder=raw-passive;
      if(passive>0){state.points+=passive;state.lastOffline=passive;}
      state.energy=Math.min(state.capacity,state.energy+elapsed*state.rechargeRate);
      state.lastTick=now;save();render();
    }
  }
  // Apply capped offline profit once when the app is opened.
  const elapsedOnOpen=Math.max(0,Math.floor((Date.now()-state.lastTick)/1000));
  const offlineRaw=profitPerHour()*Math.min(elapsedOnOpen,10800)/3600+(state.passiveRemainder||0);
  const offline=Math.floor(offlineRaw);state.passiveRemainder=offlineRaw-offline;
  if(offline>0){state.points+=offline;state.lastOffline=offline;}
  state.energy=Math.min(state.capacity,state.energy+elapsedOnOpen*state.rechargeRate);
  state.lastTick=Date.now();save();
  setInterval(tick,1000);
  function floatPoints(x,y,n){
    const el=document.createElement("span");el.className="float-points";el.textContent="+"+n;
    const rect=$("home").getBoundingClientRect();el.style.left=(x-rect.left)+"px";el.style.top=(y-rect.top)+"px";
    $("home").appendChild(el);setTimeout(()=>el.remove(),750);
  }
  $("tap-button").addEventListener("pointerdown",e=>{
    tick();
    if(state.energy<1){toast("Energy is recharging");return;}
    state.energy--;state.points+=state.tapPower;state.taps++;state.dailyTaps=Math.min(100,state.dailyTaps+1);
    if(state.dailyTaps===100&&!state.missionClaimed){state.points+=100;state.missionClaimed=true;toast("Tap mission complete! +100 points");}
    save();render();floatPoints(e.clientX,e.clientY,state.tapPower);
    if(tg?.HapticFeedback)tg.HapticFeedback.impactOccurred("light");
  });
  function buy(k){
    const price=cost(k);if(state.points<price){toast("Not enough AJOI points");return;}
    state.points-=price;state.cards[k]++;
    if(k==="tapEngine"){state.tapPower+=1;toast("Tap power increased!");}
    else if(k==="energyMatrix"){state.capacity+=250;state.energy=Math.min(state.capacity,state.energy+250);state.rechargeRate+=1;toast("Energy capacity and recharge increased!");}
    else toast(cards[k].profit.toLocaleString("en-US")+" profit per hour added!");
    save();render();
    if(tg?.HapticFeedback)tg.HapticFeedback.notificationOccurred("success");
  }
  Object.keys(cards).forEach(k=>$("buy-"+k).addEventListener("click",()=>buy(k)));
  function claimDaily(){
    if(state.lastDaily===dayKey()){toast("Daily reward already claimed");return;}
    state.points+=150;state.streak=state.lastDaily?state.streak+1:1;state.lastDaily=dayKey();save();render();toast("+150 daily points collected!");
  }
  $("claim-daily").onclick=claimDaily;$("home-daily").onclick=claimDaily;
  document.querySelectorAll(".nav-item").forEach(btn=>btn.addEventListener("click",()=>{
    document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("active",x===btn));
    document.querySelectorAll(".page").forEach(x=>x.classList.toggle("active",x.id===btn.dataset.page));
    window.scrollTo({top:0,behavior:"smooth"});
  }));
  const community=window.AJOI_COMMUNITY_URL||"https://t.me/";
  $("community-link").href=community;
  const bot=window.AJOI_BOT_USERNAME||"";
  if(bot){
    const link=`https://t.me/${bot.replace(/^@/,"")}?start=ref_${user?.id||"guest"}`;
    $("referral-box").textContent=link;$("copy-referral").disabled=false;
    $("copy-referral").onclick=async()=>{try{await navigator.clipboard.writeText(link);toast("Invite link copied");}catch{toast("Copy is unavailable in this browser");}};
  }
  render();
})();