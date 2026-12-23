const ADMIN_PASSWORD="1234";
const API="https://tvbnvvcpxwvmxjxrpjqx.supabase.co/rest/v1/items";
const KEY="sb_publishable_p3k2XcIGdVzWw-zEacyXlw_GiHSzpPF";
const HEAD={"apikey":KEY,"Content-Type":"application/json","Prefer":"return=representation"};
const DEFAULT_CATS=["Phones","Shoes","Clothes","Electronics","Other"];
let items=[],photoData="",isAdmin=false,selectedCategory="Phones",customCats=[];
try{customCats=JSON.parse(localStorage.getItem("jr_categories")||"[]")}catch(e){}
let priv={costs:{},stock:{},sales:[],expenses:[]};
try{priv={...priv,...JSON.parse(localStorage.getItem("jr_private")||"{}")}}catch(e){}
const savePriv=()=>localStorage.setItem("jr_private",JSON.stringify(priv));
const $=id=>document.getElementById(id);
const esc=t=>String(t||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
const money=n=>"KSh "+Number(n||0).toLocaleString();
const costOf=x=>Number(priv.costs[x.id]||0);
const stockOf=x=>Number(priv.stock[x.id]??1);
const profitOf=x=>Number(x.price||0)-costOf(x);
function allCategories(){return [...new Set([...DEFAULT_CATS,...customCats,...items.map(x=>x.category).filter(Boolean)])]}
function showTab(t){document.querySelectorAll(".tabPage").forEach(p=>p.style.display="none");$("tab-"+t).style.display="block";document.querySelectorAll(".adminNav button").forEach(b=>b.classList.toggle("active",b.dataset.tab===t));localStorage.setItem("jr_tab",t);window.scrollTo(0,0)}
function createCategory(){let name=$("newCategory").value.trim();if(!name)return alert("Type category name");name=name[0].toUpperCase()+name.slice(1);if(!allCategories().some(c=>c.toLowerCase()===name.toLowerCase())){customCats.push(name);localStorage.setItem("jr_categories",JSON.stringify(customCats))}selectedCategory=name;$("newCategory").value="";renderCategories();alert("Category ready: "+name)}
function selectCategory(n){selectedCategory=n;renderCategories()}
function renderCategories(){const cats=allCategories();$("adminChips").innerHTML=cats.map(c=>'<button class="adminChip '+(selectedCategory===c?"active":"")+'" onclick="selectCategory(this.dataset.c)" data-c="'+esc(c)+'">'+esc(c)+"</button>").join("");$("selectedCatText").textContent=selectedCategory}
function unlock(){isAdmin=true;$("loginBox").style.display="none";$("panel").style.display="block";showTab(localStorage.getItem("jr_tab")||"dashboard");render()}
function login(){if($("pass").value===ADMIN_PASSWORD){localStorage.setItem("jr_logged_in","1");unlock()}else alert("Wrong password")}
function lockAdmin(){localStorage.removeItem("jr_logged_in");location.reload()}
function compress(file){return new Promise(res=>{const img=new Image();img.onload=()=>{const c=document.createElement("canvas"),s=Math.min(1,900/img.width);c.width=img.width*s;c.height=img.height*s;c.getContext("2d").drawImage(img,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",0.72))};img.src=URL.createObjectURL(file)})}
async function load(){try{const r=await fetch(API+"?select=*&order=created_at.desc",{headers:HEAD});if(!r.ok)throw new Error(await r.text());const data=await r.json();items=data.map(i=>{const m=(i.description||"").match(/^\[(.*?)\]\s*(.*)$/s);return{...i,category:m?m[1]:"Other",desc:m?m[2]:(i.description||""),img:i.image}});render()}catch(e){console.log(e)}}
async function addItem(){const n=$("itemName").value.trim(),pr=$("itemPrice").value.trim();if(!photoData||!n||!pr)return alert("Add photo, name and selling price");$("addBtn").disabled=true;$("addBtn").textContent="Posting...";try{const r=await fetch(API,{method:"POST",headers:HEAD,body:JSON.stringify({name:n,price:Number(pr),image:photoData,description:"["+selectedCategory+"] "+$("itemDesc").value.trim()})});if(!r.ok)throw new Error(await r.text());const created=await r.json();const id=created[0]&&created[0].id;if(id){priv.costs[id]=Number($("itemCost").value||0);priv.stock[id]=Number($("itemStock").value||1);savePriv()}$("msg").textContent="Posted! Profit per item: "+money(pr-Number($("itemCost").value||0));$("photo").value=$("itemName").value=$("itemPrice").value=$("itemCost").value=$("itemDesc").value="";$("itemStock").value=1;photoData="";$("preview").style.display="none";await load();showTab("items")}catch(e){$("msg").textContent="Error: "+e.message}$("addBtn").disabled=false;$("addBtn").textContent="Post Item Online"}
async function toggleSold(id,sold){const x=items.find(i=>i.id==id);if(!sold){const buyer=prompt("Buyer name? (optional)","")||"";const soldPrice=Number(prompt("Sold for how much?",x.price)||x.price);priv.sales.unshift({id:Date.now(),itemId:id,name:x.name,category:x.category,buyer,soldPrice,cost:costOf(x),profit:soldPrice-costOf(x),date:new Date().toISOString()});if(stockOf(x)>0)priv.stock[id]=stockOf(x)-1;savePriv()}else{priv.sales=priv.sales.filter(s=>s.itemId!=id);savePriv()}await fetch(API+"?id=eq."+id,{method:"PATCH",headers:HEAD,body:JSON.stringify({sold:!sold})});load()}
async function deleteItem(id){if(confirm("Delete this item forever?")){await fetch(API+"?id=eq."+id,{method:"DELETE",headers:HEAD});load()}}
function editCost(id){const x=items.find(i=>i.id==id);const v=prompt("Cost price for "+x.name+" (what you paid)",costOf(x));if(v===null)return;priv.costs[id]=Number(v||0);savePriv();render()}
function editStock(id){const x=items.find(i=>i.id==id);const v=prompt("Stock quantity for "+x.name,stockOf(x));if(v===null)return;priv.stock[id]=Number(v||0);savePriv();render()}
function addExpense(){const n=$("expName").value.trim(),a=Number($("expAmount").value||0);if(!n||!a)return alert("Add expense name and amount");priv.expenses.unshift({id:Date.now(),name:n,amount:a,date:new Date().toISOString()});savePriv();$("expName").value=$("expAmount").value="";render()}
function deleteExpense(id){priv.expenses=priv.expenses.filter(e=>e.id!=id);savePriv();render()}
function deleteSale(id){if(confirm("Delete this sale record?")){priv.sales=priv.sales.filter(s=>s.id!=id);savePriv();render()}}
function download(name,text,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}
function exportBackup(){download("joseph-admin-backup.json",JSON.stringify(priv,null,2),"application/json")}
function exportCSV(){const rows=[["Date","Item","Buyer","Sold Price","Cost","Profit"],...priv.sales.map(s=>[s.date.slice(0,10),s.name,s.buyer,s.soldPrice,s.cost,s.profit])];download("joseph-sales.csv",rows.map(r=>r.join(",")).join("\n"),"text/csv")}
function render(){
 renderCategories();
 const made=priv.sales.reduce((s,x)=>s+Number(x.profit||0),0);
 const expected=items.filter(x=>!x.sold).reduce((s,x)=>s+profitOf(x)*stockOf(x),0);
 const exp=priv.expenses.reduce((s,x)=>s+Number(x.amount||0),0);
 $("dMade").textContent=money(made);$("dExpected").textContent=money(expected);
 $("dExpenses").textContent=money(exp);$("dNet").textContent=money(made-exp);
 $("aTotal").textContent=items.length;$("aAvailable").textContent=items.filter(x=>!x.sold).length;
 $("aSold").textContent=items.filter(x=>x.sold).length;
 $("aValue").textContent=money(items.filter(x=>!x.sold).reduce((s,x)=>s+Number(x.price||0)*stockOf(x),0));
 const low=items.filter(x=>!x.sold&&stockOf(x)<=1);
 $("lowStock").innerHTML=low.length?low.map(x=>"<p>⚠️ "+esc(x.name)+" — stock "+stockOf(x)+"</p>").join(""):"<p>No low stock.</p>";
 const best=[...items].sort((a,b)=>profitOf(b)-profitOf(a)).slice(0,5);
 $("bestSellers").innerHTML=best.length?best.map(x=>"<p>"+esc(x.name)+" — <b style='color:#25D366'>"+money(profitOf(x))+"</b> profit</p>").join(""):"<p>No items yet.</p>";
 const q=($("adminSearch").value||"").toLowerCase(),f=$("adminFilter").value;
 let shown=items.filter(x=>(x.name+" "+x.category).toLowerCase().includes(q));
 if(f==="Available")shown=shown.filter(x=>!x.sold);if(f==="Sold")shown=shown.filter(x=>x.sold);
 if(f==="Low")shown=shown.filter(x=>!x.sold&&stockOf(x)<=1);
 if(f==="Profit")shown=[...shown].sort((a,b)=>profitOf(b)-profitOf(a));
 $("adminList").innerHTML=shown.length?shown.map(x=>'<div class="manageCard"><img src="'+(x.img||"")+'"><div style="flex:1"><h4>'+esc(x.name)+"</h4><p>Sell "+money(x.price)+" • Cost "+money(costOf(x))+'<br><b style="color:#25D366">Profit '+money(profitOf(x))+"</b> • Stock "+stockOf(x)+" • "+(x.sold?"SOLD":"Available")+'</p><div class="manageBtns"><button class="'+(x.sold?"green":"grey")+'" onclick="toggleSold(\''+x.id+"',"+x.sold+')">'+(x.sold?"Unsold":"Mark Sold")+'</button><button class="grey" onclick="editCost(\''+x.id+'\')">Cost</button><button class="grey" onclick="editStock(\''+x.id+'\')">Stock</button><button class="red" onclick="deleteItem(\''+x.id+'\')">Delete</button></div></div></div>').join(""):"<p>No items found.</p>";
 $("salesSummary").textContent=priv.sales.length+" sales • Profit made: "+money(made);
 $("salesList").innerHTML=priv.sales.length?priv.sales.map(s=>'<div class="manageCard"><div style="flex:1"><h4>'+esc(s.name)+"</h4><p>"+s.date.slice(0,10)+(s.buyer?" • "+esc(s.buyer):"")+"<br>Sold "+money(s.soldPrice)+" • Cost "+money(s.cost)+'<br><b style="color:#25D366">Profit '+money(s.profit)+'</b></p><div class="manageBtns"><button class="red" onclick="deleteSale('+s.id+')">Delete Record</button></div></div></div>').join(""):"<p>No sales yet. Mark an item Sold and it appears here.</p>";
 $("expList").innerHTML=priv.expenses.length?priv.expenses.map(e=>'<div class="manageCard"><div style="flex:1"><h4>'+esc(e.name)+"</h4><p>"+e.date.slice(0,10)+" • "+money(e.amount)+'</p><div class="manageBtns"><button class="red" onclick="deleteExpense('+e.id+')">Delete</button></div></div></div>').join(""):"<p>No expenses yet.</p>";
}
document.addEventListener("DOMContentLoaded",()=>{
 $("photo").onchange=async()=>{if($("photo").files[0]){photoData=await compress($("photo").files[0]);$("preview").src=photoData;$("preview").style.display="block"}};
 const upd=()=>$("profitPreview").textContent="Profit per item: "+money(Number($("itemPrice").value||0)-Number($("itemCost").value||0));
 $("itemPrice").oninput=upd;$("itemCost").oninput=upd;
 $("restoreFile").onchange=async()=>{const f=$("restoreFile").files[0];if(!f)return;priv={...priv,...JSON.parse(await f.text())};savePriv();render();alert("Backup restored")};
 renderCategories();load();
 if(localStorage.getItem("jr_logged_in")==="1")unlock();
 if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js");
});
