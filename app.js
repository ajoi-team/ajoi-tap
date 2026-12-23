const tg=window.Telegram?.WebApp;if(tg){tg.ready();tg.expand()}
const $=id=>document.getElementById(id);
const today=()=>new Date().toISOString().slice(0,10);
const defaults={points:0,energy:1000,capacity:1000,tapPower:1,taps:0,tapLevel:1,energyLevel:1,rechargeLevel:1,vaultLevel:1,rechargeRate:1,lastTick:Date.now(),lastDaily:"",dailyTaps:0,streak:0};
let state={...defaults};
try{const saved=JSON.parse(localStorage.getItem("ajoi_tap_v2")||"null");if(saved)state={...defaults,...saved}}catch{}
const user=tg?.initDataUnsafe?.user;
$("username").textContent=(user?.username||user?.first_name||"PLAYER").toString().slice(0,18).toUpperCase();
const fmt=n=>Math.floor(n).toLocaleString("en-US");
function save(){localStorage.setItem("ajoi_tap_v2",JSON.stringify(state))}
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>$("toast").classList.remove("show"),1700)}
function costs(){return{tap:100*state.tapLevel,energy:250*state.energyLevel,recharge:300*state.rechargeLevel,vault:400*state.vaultLevel}}
function render(){
 const c=costs(),available=state.points;
 $("points").textContent=fmt(state.points);$("boost-points").textContent=fmt(state.points);
 $("energy").textContent=fmt(state.energy);$("capacity").textContent=fmt(state.capacity);
 $("energy-fill").style.width=Math.max(0,state.energy/state.capacity*100)+"%";
 $("level").textContent=1+Math.floor(state.points/10000);$("rank").textContent=state.points>=50000?"ELITE":state.points>=10000?"VETERAN":"ROOKIE";
 $("tap-count").textContent=fmt(state.taps);$("tap-power").textContent=fmt(state.tapPower);$("streak").textContent=state.streak;
 $("recharge-label").textContent="+"+state.rechargeRate+" / SEC";
 $("tap-level").textContent=state.tapLevel;$("energy-level").textContent=state.energyLevel;$("recharge-level").textContent=state.rechargeLevel;$("vault-level").textContent=state.vaultLevel;
 $("tap-next").textContent="+"+(state.tapPower+1)+" / TAP";$("energy-next").textContent="+250 CAP";$("recharge-next").textContent="+"+(state.rechargeRate+1)+" / SEC";$("vault-next").textContent="+"+(25*state.vaultLevel+25)+" BONUS";
 $("tap-cost").textContent=fmt(c.tap);$("energy-cost").textContent=fmt(c.energy);$("recharge-cost").textContent=fmt(c.recharge);$("vault-cost").textContent=fmt(c.vault);
 $("buy-tap").disabled=available<c.tap;$("buy-energy").disabled=available<c.energy;$("buy-recharge").disabled=available<c.recharge;$("buy-vault").disabled=available<c.vault;
 const claimed=state.lastDaily===today();$("claim-daily").disabled=claimed;$("claim-daily").textContent=claimed?"CLAIMED":"CLAIM";$("daily-status").textContent=claimed?"COMPLETED TODAY":"AVAILABLE NOW";
 $("mission-fill").style.width=Math.min(100,state.dailyTaps)+"%";$("mission-status").textContent=Math.min(100,state.dailyTaps)+" / 100 TAPS";
}
function tick(){const now=Date.now(),elapsed=Math.max(0,Math.floor((now-state.lastTick)/1000));if(elapsed){state.energy=Math.min(state.capacity,state.energy+elapsed*state.rechargeRate);state.lastTick=now;save();render()}}
setInterval(tick,1000);
function popPoints(x,y,n){const el=document.createElement("span");el.className="float-points";el.textContent="+"+n;el.style.left=x+"px";el.style.top=y+"px";$("home").appendChild(el);setTimeout(()=>el.remove(),700)}
$("tap-button").addEventListener("pointerdown",e=>{tick();if(state.energy<1){toast("Not enough energy — wait for recharge");return}state.energy--;state.points+=state.tapPower;state.taps++;state.dailyTaps=Math.min(100,state.dailyTaps+1);save();render();const r=$("home").getBoundingClientRect();popPoints(e.clientX-r.left,e.clientY-r.top,state.tapPower);if(tg?.HapticFeedback)tg.HapticFeedback.impactOccurred("light")});
function buy(type){const c=costs(),price=c[type];if(state.points<price){toast("Not enough points");return}state.points-=price;if(type==="tap"){state.tapLevel++;state.tapPower++}if(type==="energy"){state.energyLevel++;state.capacity+=250;state.energy=Math.min(state.capacity,state.energy+250)}if(type==="recharge"){state.rechargeLevel++;state.rechargeRate++}if(type==="vault")state.vaultLevel++;save();render();toast("Upgrade purchased successfully")}
$("buy-tap").onclick=()=>buy("tap");$("buy-energy").onclick=()=>buy("energy");$("buy-recharge").onclick=()=>buy("recharge");$("buy-vault").onclick=()=>buy("vault");
$("claim-daily").onclick=()=>{if(state.lastDaily===today()){toast("Daily reward already claimed");return}state.points+=100+25*(state.vaultLevel-1);state.streak=state.lastDaily?state.streak+1:1;state.lastDaily=today();save();render();toast("Daily reward claimed!")};
document.querySelectorAll(".nav-item").forEach(btn=>btn.addEventListener("click",()=>{document.querySelectorAll(".nav-item").forEach(x=>x.classList.remove("active"));btn.classList.add("active");document.querySelectorAll(".page").forEach(x=>x.classList.remove("active"));$(btn.dataset.page).classList.add("active");window.scrollTo({top:0,behavior:"smooth"})}));
$("community-link").href=window.AJOI_COMMUNITY_URL||"https://t.me/";
render();