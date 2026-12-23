const tg=window.Telegram?.WebApp;if(tg){tg.ready();tg.expand()}
const API=window.AJOI_API_URL||"";
const $=id=>document.getElementById(id);
const initData=tg?.initData||"";
const tgUser=tg?.initDataUnsafe?.user;
let s={points:0,energy:1000,capacity:1000,tap_power:1,total_taps:0,level:1,streak:0,referrals:0,referral_points:0,daily_claimed:false,demo:!initData};
$("player").textContent=(tgUser?.username||tgUser?.first_name||"DEMO PLAYER").toUpperCase();
function fmt(n){return Math.floor(Number(n)||0).toLocaleString("en-US")}
function toast(t){$("toast").textContent=t;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),1700)}
function render(){ $("points").textContent=fmt(s.points);$("boostpoints").textContent=fmt(s.points);$("energy").textContent=fmt(s.energy);$("capacity").textContent=fmt(s.capacity);$("power").textContent=`+${s.tap_power} / TAP`;$("taps").textContent=fmt(s.total_taps);$("level").textContent=`LEVEL ${s.level}`;$("streak").textContent=s.streak;$("powerstat").textContent=s.tap_power;$("energybar").style.width=Math.max(0,s.energy/s.capacity*100)+"%";$("powerdesc").textContent=`Current: +${s.tap_power} per tap`;$("capdesc").textContent=`Current: ${fmt(s.capacity)} energy`;$("powercost").textContent=fmt(100*s.tap_power);$("capcost").textContent=fmt(250*Math.max(1,s.capacity/1000));$("buyPower").disabled=s.points<100*s.tap_power;$("buyCapacity").disabled=s.points<250*Math.max(1,s.capacity/1000);$("daily").textContent=s.daily_claimed?"CLAIMED":"CLAIM +50";$("daily").disabled=s.daily_claimed;$("referrals").textContent=fmt(s.referrals);$("refpoints").textContent=fmt(s.referral_points)}
async function api(path,body={}){if(s.demo)return null;const r=await fetch(API+path,{method:"POST",headers:{"Content-Type":"application/json","X-Telegram-Init-Data":initData},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Error(d.detail||"Request failed");return d}
async function load(){if(s.demo){render();toast("Preview mode: open from Telegram after setup");return}try{Object.assign(s,await api("/api/state"));render();loadRank()}catch(e){toast(e.message)}}
let tapping=false;
$("coin").addEventListener("pointerdown",async()=>{if(tapping||s.energy<1){toast("Energy is recharging");return}if(s.demo){s.energy--;s.points+=s.tap_power;s.total_taps++;render();return}tapping=true;try{Object.assign(s,await api("/api/tap",{count:1}));render()}catch(e){toast(e.message)}finally{tapping=false}});
async function upgrade(kind){try{const d=await api("/api/upgrade",{kind});if(d){Object.assign(s,d);render();toast("Upgrade unlocked!")}else toast("Demo preview only")}catch(e){toast(e.message)}}
$("buyPower").onclick=()=>upgrade("power");$("buyCapacity").onclick=()=>upgrade("capacity");
$("daily").onclick=async()=>{try{const d=await api("/api/daily");if(d){Object.assign(s,d);render();toast("Daily reward claimed!")}else toast("Demo preview only")}catch(e){toast(e.message)}};
$("copy").onclick=async()=>{try{await navigator.clipboard.writeText($("invite").textContent);toast("Invite link copied")}catch{toast("Open in Telegram to get invite link")}};
$("community").href=window.AJOI_COMMUNITY_URL||"https://t.me/";
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>{document.querySelectorAll("nav button").forEach(x=>x.classList.remove("chosen"));b.classList.add("chosen");document.querySelectorAll(".page").forEach(x=>x.classList.remove("active"));$(b.dataset.page).classList.add("active")});
async function loadRank(){try{const d=await api("/api/leaderboard");$("leaders").innerHTML=d.items.map((p,i)=>`<div class="leaderrow"><b>${i+1}. ${safe(p.name)}</b><b>${fmt(p.points)}</b></div>`).join("")||'<p class="empty">No players yet.</p>'}catch{}}
function safe(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
load();