const WHATSAPP_NUMBER="254140658039";
const API="https://tvbnvvcpxwvmxjxrpjqx.supabase.co/rest/v1/items";
const KEY="sb_publishable_p3k2XcIGdVzWw-zEacyXlw_GiHSzpPF";
const HEAD={"apikey":KEY,"Content-Type":"application/json","Prefer":"return=representation"};
const DEFAULT_CATS=["Phones","Shoes","Clothes","Electronics","Other"];
let items=[],activeFilter="All",current=null,qty=1;
const $=id=>document.getElementById(id);
const esc=t=>String(t||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
const money=n=>"KSh "+Number(n||0).toLocaleString();
function parseItem(i){
 let raw=i.description||"",meta={stock:1,rq:0,ru:0};
 const mm=raw.match(/\[\[JR:(\{.*?\})\]\]/s);
 if(mm){try{meta={...meta,...JSON.parse(mm[1])}}catch(e){} raw=raw.replace(mm[0],"").trim()}
 const m=raw.match(/^\[(.*?)\]\s*(.*)$/s);
 return {...i,category:m?m[1]:"Other",desc:m?m[2]:raw,img:i.image,meta,rawDesc:raw};
}
function reservedQty(x){return Date.now()<Number(x.meta.ru||0)?Number(x.meta.rq||0):0}
function availableQty(x){return Math.max(0,Number(x.meta.stock??1)-reservedQty(x))}
function minsLeft(x){return Math.max(0,Math.ceil((Number(x.meta.ru||0)-Date.now())/60000))}
function statusOf(x){
 if(x.sold||Number(x.meta.stock??1)<=0)return{t:"SOLD",c:"sold"};
 if(availableQty(x)<=0)return{t:"RESERVED "+minsLeft(x)+"m",c:"reserved"};
 return{t:availableQty(x)+" REMAINING",c:"available"};
}
function allCategories(){return [...new Set([...DEFAULT_CATS,...items.map(x=>x.category).filter(Boolean)])]}
function setFilter(n){activeFilter=n;render();closeDrawer()}
function showAll(){activeFilter="All";render();closeDrawer();window.scrollTo(0,0)}
function renderCategories(){
 const cats=allCategories();
 $("filterChips").innerHTML=["All",...cats].map(c=>'<button class="chip '+(activeFilter===c?"active":"")+'" onclick="setFilter(this.dataset.c)" data-c="'+esc(c)+'">'+esc(c)+"</button>").join("");
 $("drawerCats").innerHTML=cats.map(c=>'<button class="drawerBtn" onclick="setFilter(this.dataset.c)" data-c="'+esc(c)+'"><span>📦</span><div>'+esc(c)+"</div></button>").join("");
 $("statCats").textContent=cats.length;
}
function openDrawer(){$("drawer").classList.add("open");$("overlay").style.display="block"}
function closeDrawer(){$("drawer").classList.remove("open");$("overlay").style.display="none"}
function chatJoseph(){location.href="https://api.whatsapp.com/send?phone="+WHATSAPP_NUMBER+"&text="+encodeURIComponent("Hi Joseph, I saw your shop Joseph Resells")}
async function shareShop(){const u="https://joseemerngy.github.io/Joseph_resellz/";if(navigator.share)navigator.share({title:"Joseph Resells",text:"Joseph Resells: "+u,url:u});else{await navigator.clipboard.writeText(u);alert("Link copied")}}
async function load(){
 try{
  const r=await fetch(API+"?select=*&order=created_at.desc",{headers:HEAD});
  if(!r.ok)throw new Error(await r.text());
  items=(await r.json()).map(parseItem);render();
  if(current){const fresh=items.find(x=>x.id==current.id);if(fresh){current=fresh;updateModal()}}
 }catch(e){$("grid").innerHTML='<div class="empty">Error loading items. Refresh.</div>'}
}
function render(){
 renderCategories();
 const q=($("search").value||"").toLowerCase();
 const shown=items.filter(x=>(activeFilter==="All"||x.category===activeFilter)&&(x.name+" "+x.desc+" "+x.category).toLowerCase().includes(q));
 $("statTotal").textContent=items.length;
 $("statAvailable").textContent=items.filter(x=>availableQty(x)>0&&!x.sold).length;
 $("resultCount").textContent=shown.length+" items";
 $("grid").innerHTML=shown.length?shown.map(x=>{const s=statusOf(x);return '<article class="card" onclick="openItem(\''+x.id+'\')"><div class="cardImg"><img src="'+(x.img||"")+'" loading="lazy"><span class="badge '+s.c+'">'+s.t+'</span><span class="catTag">'+esc(x.category)+'</span></div><div class="info"><h3>'+esc(x.name)+'</h3><div class="price">'+money(x.price)+'</div><p class="desc">'+esc(x.desc||"Tap to see full photo and reserve.")+'</p><button class="'+(availableQty(x)>0&&!x.sold?"wa":"soldBtn")+'">'+(x.sold?"Sold Out":availableQty(x)>0?"Tap to Reserve":"Reserved")+'</button></div></article>'}).join(""):'<div class="empty">No items here yet.</div>';
}
function openItem(id){current=items.find(x=>x.id==id);qty=1;$("modal").style.display="block";document.body.style.overflow="hidden";updateModal()}
function closeModal(){$("modal").style.display="none";document.body.style.overflow="";current=null}
function changeQty(d){if(!current)return;qty=Math.min(Math.max(1,qty+d),Math.max(1,availableQty(current)));updateModal()}
function updateModal(){
 if(!current)return;const x=current,avail=availableQty(x),s=statusOf(x);
 if(qty>avail)qty=Math.max(1,avail);
 $("mImg").src=x.img||"";$("mCat").textContent=x.category;$("mName").textContent=x.name;
 $("mPrice").textContent=money(x.price)+" each";$("mDesc").textContent=x.desc||"Clean item. Chat Joseph for details.";
 $("mStock").innerHTML=x.sold?"❌ SOLD":avail>0?"✅ <b>"+avail+" pieces remaining</b>"+(reservedQty(x)?"<br>⏳ "+reservedQty(x)+" reserved for "+minsLeft(x)+" more minutes":""):"⏳ <b>RESERVED</b> — back in "+minsLeft(x)+" minutes if not paid";
 $("mQty").textContent=qty;
 const total=Number(x.price)*qty,deposit=Math.ceil(total/2),balance=total-deposit;
 $("mPay").innerHTML="Total: <b>"+money(total)+"</b><br>Pay deposit now (50%): <b style='color:#25D366'>"+money(deposit)+"</b><br>Balance on delivery: <b>"+money(balance)+"</b>";
 const btn=$("reserveBtn");
 btn.disabled=!(avail>0&&!x.sold);
 btn.textContent=x.sold?"Sold Out":avail>0?"Reserve "+qty+" Piece"+(qty>1?"s":"")+" for 30 Minutes":"Reserved — Try Later";
 btn.className=btn.disabled?"soldBtn":"wa";
}
async function reserveItem(){
 if(!current)return;
 const btn=$("reserveBtn");btn.disabled=true;btn.textContent="Reserving...";
 try{
  const r=await fetch(API+"?id=eq."+current.id+"&select=*",{headers:HEAD});
  const fresh=parseItem((await r.json())[0]);
  if(fresh.sold||availableQty(fresh)<qty){alert("Sorry, someone just reserved/sold it.");await load();return}
  const meta={stock:Number(fresh.meta.stock??1),rq:reservedQty(fresh)+qty,ru:Date.now()+30*60000};
  const description=fresh.rawDesc+"\n[[JR:"+JSON.stringify(meta)+"]]";
  const p=await fetch(API+"?id=eq."+fresh.id,{method:"PATCH",headers:HEAD,body:JSON.stringify({description})});
  if(!p.ok)throw new Error(await p.text());
  const total=Number(fresh.price)*qty,deposit=Math.ceil(total/2),balance=total-deposit;
  const msg="Hi Joseph, I reserved: "+fresh.name+"\nPieces: "+qty+"\nPrice each: "+money(fresh.price)+"\nTotal: "+money(total)+"\nDeposit to pay now (50%): "+money(deposit)+"\nBalance on delivery: "+money(balance)+"\nReserved for 30 minutes. Please confirm payment details.";
  await load();
  location.href="https://api.whatsapp.com/send?phone="+WHATSAPP_NUMBER+"&text="+encodeURIComponent(msg);
 }catch(e){alert("Reserve failed, try again.");btn.disabled=false;updateModal()}
}
let installPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("installBtn").style.display="block"});
async function installApp(){if(!installPrompt)return alert("Tap Chrome menu then Install app");installPrompt.prompt();await installPrompt.userChoice}
document.addEventListener("DOMContentLoaded",()=>{load();setInterval(load,20000);if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js")});
