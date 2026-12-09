import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

const J = (o, s = 200, c = "no-store") => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": c } });
const sign = e => crypto.createHmac("sha256", process.env.ADMIN_PASSWORD || "x").update(String(e)).digest("hex");
const mk = () => { const e = Date.now() + 7 * 864e5; return e + "." + sign(e); };
const adminOK = req => { const t=(req.headers.get("authorization")||"").replace("Bearer ",""); const [e,s]=t.split("."); if(!e||!s||Date.now()>+e)return false; const a=Buffer.from(sign(e)),b=Buffer.from(s); return a.length===b.length&&crypto.timingSafeEqual(a,b); };
const secret=()=>process.env.SESSION_SECRET||process.env.ADMIN_PASSWORD||"demo-change-this-secret";
const customerToken=id=>{const exp=Date.now()+30*864e5, payload=Buffer.from(JSON.stringify({id,exp})).toString("base64url"), sig=crypto.createHmac("sha256",secret()).update(payload).digest("hex");return payload+"."+sig};
const customerId=req=>{try{const t=(req.headers.get("authorization")||"").replace("Bearer ","");const [p,s]=t.split("."),sig=crypto.createHmac("sha256",secret()).update(p).digest("hex");if(!p||!s||!crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(s)))return null;const v=JSON.parse(Buffer.from(p,"base64url").toString());return v.exp>Date.now()?v.id:null}catch{return null}};
const hashPin=(pin,salt)=>crypto.scryptSync(pin, salt, 32).toString("hex");
const defaults={users:[],deposits:[],orders:[],transactions:[]};
const store=()=>getStore("udith-demo-wallet");
async function readState(){return (await (await store()).get("state",{type:"json"}))||structuredClone(defaults)}
async function writeState(s){await (await store()).setJSON("state",s)}
const publicUser=u=>({id:u.id,customerId:u.customerId,name:u.name,phone:u.phone,balance:u.balance,blocked:u.blocked,created:u.created});
const bearer=req=>!!customerId(req);

export default async req => {
 const url=new URL(req.url), p=url.pathname.replace(/^\/api\//,""), st=store();
 if(p==="login"&&req.method==="POST"){const {password}=await req.json();if(!process.env.ADMIN_PASSWORD||password!==process.env.ADMIN_PASSWORD)return J({error:"Invalid login"},401);return J({token:mk()});}
 if(p==="data"){
  const def={config:{name:"UDITH STORE",tagline:"Premium FF Services"},contacts:[],categories:["FF Likes","FF Glory","FF Panel","FF Rare ID"],products:[]};
  if(req.method==="GET")return J((await st.get("data",{type:"json"}))||def,200,"public, max-age=10, stale-while-revalidate=60");
  if(req.method==="PUT"){if(!adminOK(req))return J({error:1},401);const b=await req.json();if(!b||!Array.isArray(b.products)||!Array.isArray(b.categories))return J({error:1},400);await st.setJSON("data",b);return J({ok:1});}
 }
 if(p==="customer/register"&&req.method==="POST"){
  const {name,phone,pin}=await req.json();const n=String(name||"").trim(),ph=String(phone||"").replace(/\s/g,"");if(n.length<2||ph.length<9||ph.length>20||!/^[0-9]{4}$/.test(String(pin||"")))return J({error:"Enter a name, valid phone and 4-digit PIN."},400);
  const s=await readState();if(s.users.some(u=>u.phone===ph))return J({error:"This WhatsApp number is already registered."},409);
  const id="CUS"+crypto.randomBytes(5).toString("hex").toUpperCase();const u={id,customerId:"UD"+crypto.randomBytes(4).toString("hex").toUpperCase(),name:n,phone:ph,pinSalt:crypto.randomBytes(16).toString("hex"),pinHash:"",balance:0,blocked:false,created:new Date().toISOString()};u.pinHash=hashPin(String(pin),u.pinSalt);s.users.push(u);await writeState(s);return J({token:customerToken(id),user:publicUser(u)});
 }
 if(p==="customer/login"&&req.method==="POST"){
  const {phone,pin}=await req.json();const ph=String(phone||"").replace(/\s/g,"");const s=await readState(),u=s.users.find(x=>x.phone===ph);if(!u||u.pinHash!==hashPin(String(pin||""),u.pinSalt||"legacy-demo-salt"))return J({error:"Login details are incorrect."},401);if(u.blocked)return J({error:"Account is blocked. Contact admin."},403);return J({token:customerToken(u.id),user:publicUser(u)});
 }
 if(p==="customer/me"&&req.method==="GET"){
  const id=customerId(req);if(!id)return J({error:"Please login again."},401);const s=await readState(),u=s.users.find(x=>x.id===id);if(!u||u.blocked)return J({error:"Account unavailable."},403);return J({user:publicUser(u),deposits:s.deposits.filter(x=>x.userId===id),orders:s.orders.filter(x=>x.userId===id),transactions:s.transactions.filter(x=>x.userId===id)});
 }
 if(p==="customer/deposit"&&req.method==="POST"){
  const id=customerId(req);if(!id)return J({error:"Please login again."},401);const {amount,method}=await req.json(),a=Number(amount);if(!Number.isFinite(a)||a<1||a>100000)return J({error:"Invalid demo amount."},400);const s=await readState(),u=s.users.find(x=>x.id===id);if(!u||u.blocked)return J({error:"Account unavailable."},403);const d={id:"DEP"+crypto.randomBytes(5).toString("hex").toUpperCase(),userId:id,amount:a,method:String(method||"Demo Method").slice(0,40),status:"Pending",created:new Date().toISOString()};s.deposits.push(d);await writeState(s);return J({ok:true,deposit:d});
 }
 if(p==="customer/buy"&&req.method==="POST"){
  const id=customerId(req);if(!id)return J({error:"Please login again."},401);const {title,label,amount}=await req.json(),a=Number(amount);if(!Number.isFinite(a)||a<=0)return J({error:"Invalid item price."},400);const s=await readState(),u=s.users.find(x=>x.id===id);if(!u||u.blocked)return J({error:"Account unavailable."},403);if(u.balance<a)return J({error:"Insufficient demo wallet balance."},400);u.balance-=a;const oid="ORD"+crypto.randomBytes(5).toString("hex").toUpperCase();s.orders.push({id:oid,userId:id,item:String(title||"").slice(0,100)+" - "+String(label||"").slice(0,100),amount:a,status:"Pending",created:new Date().toISOString()});s.transactions.push({id:"TX"+crypto.randomBytes(5).toString("hex").toUpperCase(),userId:id,type:"Demo Purchase",amount:-a,note:oid,created:new Date().toISOString()});await writeState(s);return J({ok:true,orderId:oid,balance:u.balance});
 }
 if(p==="admin/demo"&&req.method==="GET"){
  if(!adminOK(req))return J({error:"Unauthorized"},401);const s=await readState();return J({users:s.users.map(publicUser),deposits:s.deposits,orders:s.orders,transactions:s.transactions});
 }
 if(p==="admin/demo/action"&&req.method==="POST"){
  if(!adminOK(req))return J({error:"Unauthorized"},401);const {action,id,amount,reason}=await req.json(),s=await readState();
  if(action==="approve"||action==="reject"){const d=s.deposits.find(x=>x.id===id);if(!d||d.status!=="Pending")return J({error:"Request not pending."},409);d.status=action==="approve"?"Approved":"Rejected";d.reviewedAt=new Date().toISOString();if(action==="approve"){const u=s.users.find(x=>x.id===d.userId);if(!u)return J({error:"Customer not found."},404);u.balance+=d.amount;s.transactions.push({id:"TX"+crypto.randomBytes(5).toString("hex").toUpperCase(),userId:u.id,type:"Demo Deposit Approved",amount:d.amount,note:d.id,created:new Date().toISOString()});}}
  else if(action==="block"||action==="unblock"){const u=s.users.find(x=>x.id===id);if(!u)return J({error:"Customer not found."},404);u.blocked=action==="block";}
  else if(action==="adjust"){const u=s.users.find(x=>x.id===id),a=Number(amount);if(!u||!Number.isFinite(a)||!a||u.balance+a<0||!String(reason||"").trim())return J({error:"Invalid adjustment."},400);u.balance+=a;s.transactions.push({id:"TX"+crypto.randomBytes(5).toString("hex").toUpperCase(),userId:u.id,type:"Admin Demo Adjustment",amount:a,note:String(reason).slice(0,150),created:new Date().toISOString()});}
  else return J({error:"Unknown action."},400);await writeState(s);return J({ok:true});
 }
 return J({error:"not found"},404);
};
export const config={path:"/api/*"};
