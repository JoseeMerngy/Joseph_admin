const ADMIN_PASSWORD="1234";
const WHATSAPP_NUMBER="254140658039";
const API="https://tvbnvvcpxwvmxjxrpjqx.supabase.co/rest/v1/items";
const KEY="sb_publishable_p3k2XcIGdVzWw-zEacyXlw_GiHSzpPF";
const HEAD={"apikey":KEY,"Content-Type":"application/json","Prefer":"return=representation"};
const DEFAULT_CATS=["Phones","Shoes","Clothes","Electronics","Other"];
let items=[],photoData="",isAdmin=false,activeFilter="All",selectedCategory="Phones";
let customCats=[];
try{customCats=JSON.parse(localStorage.getItem("jr_categories")||"[]")}catch(e){}
const $=id=>document.getElementById(id);
const esc=t=>String(t||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
const money=n=>"KSh "+Number(n||0).toLocaleString();
function allCategories(){return [...new Set([...DEFAULT_CATS,...customCats,...items.map(x=>x.category).filter(Boolean)])]}
function createCategory(){
 let name=$("newCategory").value.trim().replace(/\s+/g," ");
 if(!name)return alert("Type category name first");
 name=name.charAt(0).toUpperCase()+name.slice(1);
 if(!allCategories().some(c=>c.toLowerCase()===name.toLowerCase())){customCats.push(name);localStorage.setItem("jr_categories",JSON.stringify(customCats))}
 selectedCategory=name;$("newCategory").value="";renderCategories();alert("Category ready: "+name);
}
function selectCategory(n){selectedCategory=n;renderCategories()}
function setFilter(n){activeFilter=n;render()}
function renderCategories(){
 const cats=allCategories();
 $("filterChips").innerHTML=["All",...cats].map(c=>'<button class="chip '+(activeFilter===c?"active":"")+'" onclick="setFilter(this.dataset.c)" data-c="'+esc(c)+'">'+(c==="All"?"All":esc(c))+"</button>").join("");
 $("adminChips").innerHTML=cats.map(c=>'<button class="adminChip '+(selectedCategory===c?"active":"")+'" onclick="selectCategory(this.dataset.c)" data-c="'+esc(c)+'">'+esc(c)+"</button>").join("");
 $("selectedCatText").textContent=selectedCategory;$("statCats").textContent=cats.length;
}
function openDrawer(){$("drawer").classList.add("open");$("overlay").style.display="block"}
function closeDrawer(){$("drawer").classList.remove("open");$("overlay").style.display="none"}
let taps=0,tapTime=0;
function secretAdmin(){const n=Date.now();if(n-tapTime>2000)taps=0;tapTime=n;taps++;if(taps>=5){taps=0;showPage("admin")}}
function chatJoseph(){location.href="https://api.whatsapp.com/send?phone="+WHATSAPP_NUMBER+"&text="+encodeURIComponent("Hi Joseph, I saw your shop Joseph Resells")}
function orderWhatsApp(n,p){location.href="https://api.whatsapp.com/send?phone="+WHATSAPP_NUMBER+"&text="+encodeURIComponent("Hi Joseph, I want to order: "+n+" - "+money(p)+". Is it available?")}
async function copyNumber(){await navigator.clipboard.writeText("0140658039");alert("Number copied")}
async function shareShop(){const u="https://joseemerngy.github.io/Joseph_resellz/";if(navigator.share)navigator.share({title:"Joseph Resells",text:"Joseph Resells: "+u,url:u});else{await navigator.clipboard.writeText(u);alert("Link copied")}}
function showPage(p){$("allPage").style.display=p==="all"?"block":"none";$("adminPage").style.display=p==="admin"?"block":"none";closeDrawer();if(p==="admin"){isAdmin=false;$("pass").value="";updateAdmin();renderCategories()}window.scrollTo(0,0)}
function updateAdmin(){$("loginBox").style.display=isAdmin?"none":"block";$("panel").style.display=isAdmin?"block":"none"}
function login(){if($("pass").value===ADMIN_PASSWORD){isAdmin=true;updateAdmin();render();alert("Welcome Joseph")}else alert("Wrong password")}
function logout(){isAdmin=false;updateAdmin();showPage("all")}
function compress(file){return new Promise(res=>{const img=new Image();img.onload=()=>{const c=document.createElement("canvas"),s=Math.min(1,900/img.width);c.width=img.width*s;c.height=img.height*s;c.getContext("2d").drawImage(img,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",0.72))};img.src=URL.createObjectURL(file)})}
async function load(){
 try{
  const r=await fetch(API+"?select=*&order=created_at.desc",{headers:HEAD});
  if(!r.ok)throw new Error(await r.text());
  const data=await r.json();
  items=data.map(i=>{const m=(i.description||"").match(/^\[(.*?)\]\s*(.*)$/s);return {...i,category:m?m[1]:"Other",desc:m?m[2]:(i.description||""),img:i.image}});
  render();
 }catch(e){$("grid").innerHTML='<div class="empty">Error: '+esc(e.message)+"</div>"}
}
async function addItem(){
 const n=$("itemName").value.trim(),pr=$("itemPrice").value.trim();
 if(!photoData||!n||!pr)return alert("Add photo, name and price");
 $("addBtn").disabled=true;$("addBtn").textContent="Posting... wait";
 try{
  const r=await fetch(API,{method:"POST",headers:HEAD,body:JSON.stringify({name:n,price:Number(pr),image:photoData,description:"["+selectedCategory+"] "+$("itemDesc").value.trim()})});
  if(!r.ok)throw new Error(await r.text());
  $("msg").textContent="Posted online in "+selectedCategory+"!";
  $("photo").value=$("itemName").value=$("itemPrice").value=$("itemDesc").value="";photoData="";$("preview").style.display="none";
  await load();
 }catch(e){$("msg").textContent="Error: "+e.message}
 $("addBtn").disabled=false;$("addBtn").textContent="Post Item Online";
}
async function toggleSold(id,sold){await fetch(API+"?id=eq."+id,{method:"PATCH",headers:HEAD,body:JSON.stringify({sold:!sold})});load()}
async function deleteItem(id){if(confirm("Delete this item forever?")){await fetch(API+"?id=eq."+id,{method:"DELETE",headers:HEAD});load()}}
function render(){
 renderCategories();
 const q=($("search").value||"").toLowerCase();
 const shown=items.filter(x=>(activeFilter==="All"||x.category===activeFilter)&&(x.name+" "+x.desc+" "+x.category).toLowerCase().includes(q));
 $("statTotal").textContent=items.length;
 $("statAvailable").textContent=items.filter(x=>!x.sold).length;
 $("resultCount").textContent=shown.length+" items";
 $("aTotal").textContent=items.length;
 $("aAvailable").textContent=items.filter(x=>!x.sold).length;
 $("aSold").textContent=items.filter(x=>x.sold).length;
 $("aValue").textContent=money(items.filter(x=>!x.sold).reduce((s,x)=>s+Number(x.price||0),0));
 $("grid").innerHTML=shown.length?shown.map(x=>'<article class="card"><div class="cardImg"><img src="'+(x.img||"")+'" loading="lazy"><span class="badge '+(x.sold?"sold":"available")+'">'+(x.sold?"SOLD":"AVAILABLE")+'</span><span class="catTag">'+esc(x.category)+'</span></div><div class="info"><h3>'+esc(x.name)+'</h3><div class="price">'+money(x.price)+'</div><p class="desc">'+esc(x.desc||"Clean item. Chat Joseph for details.")+"</p>"+(x.sold?'<button class="soldBtn">Sold Out</button>':'<button class="wa" data-n="'+esc(x.name)+'" data-p="'+x.price+'" onclick="orderWhatsApp(this.dataset.n,this.dataset.p)">Order on WhatsApp</button>')+"</div></article>").join(""):'<div class="empty">No items here yet.</div>';
 $("adminList").innerHTML=items.length?items.map(x=>'<div class="manageCard"><img src="'+(x.img||"")+'"><div style="flex:1"><h4>'+esc(x.name)+"</h4><p>"+money(x.price)+" - "+esc(x.category)+" - "+(x.sold?"SOLD":"Available")+'</p><div class="manageBtns"><button class="'+(x.sold?"green":"grey")+'" onclick="toggleSold(\''+x.id+"',"+x.sold+')">'+(x.sold?"Unsold":"Mark Sold")+'</button><button class="red" onclick="deleteItem(\''+x.id+'\')">Delete</button></div></div></div>').join(""):"<p>No items yet.</p>";
}
let installPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("installBtn").style.display="block"});
async function installApp(){if(!installPrompt)return alert("Tap Chrome menu then Install app");installPrompt.prompt();await installPrompt.userChoice}
document.addEventListener("DOMContentLoaded",()=>{
 $("photo").onchange=async()=>{if($("photo").files[0]){photoData=await compress($("photo").files[0]);$("preview").src=photoData;$("preview").style.display="block"}};
 renderCategories();load();setInterval(load,30000);
 if(location.search.includes("jr8472x9"))showPage("admin");
 if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js");
});
