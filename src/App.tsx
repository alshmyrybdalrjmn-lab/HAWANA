import { useState } from "react";
import { supabase } from "./supabase";
import { Crown, Globe2, Headphones, MessageCircle, Settings, ShieldCheck, Users, Mic, Image, LogIn } from "lucide-react";

const countries = ["اليمن","السعودية","العراق","الأردن","عُمان","الكويت","الإمارات","مصر","الجزائر"];
type Room = { name:string; country:string; people:number; topic:string };
const demoRooms: Room[] = [
 {name:"ديوانية هوانا",country:"اليمن",people:12,topic:"سوالف وأصدقاء"},
 {name:"ملتقى الأحبة",country:"السعودية",people:8,topic:"تعارف محترم"},
 {name:"ليالي الرافدين",country:"العراق",people:5,topic:"جلسة مفتوحة"}
];
export default function App(){
 const [page,setPage]=useState<"home"|"rooms"|"login"|"admin">("home");
 const [country,setCountry]=useState("اليمن");
 const [username,setUsername]=useState("");
 const [notice,setNotice]=useState("مرحباً بك في هوانا");
 async function signIn(){
   if(!username.trim()){setNotice("اكتب الاسم أولاً");return;}
   if(!supabase){setNotice("أضف إعدادات Supabase في Secrets أولاً");return;}
   const {error}=await supabase.auth.signInAnonymously();
   setNotice(error ? "تعذر تسجيل الدخول: "+error.message : "تم تسجيل الدخول التجريبي");
 }
 return <main>
  <header><div className="brand"><span className="logo">هـ</span><div><b>هــوانــا</b><small>مساحة تجمع القلوب</small></div></div><button className="outline" onClick={()=>setPage("login")}><LogIn size={17}/> دخول</button></header>
  <section className="hero"><div className="tag"><Headphones size={16}/> دردشة صوتية عربية</div><h1>هنا تبدأ <em>حكايتك</em></h1><p>ادخل غرفتك، شارك أصدقاءك الحديث، واصنع لحظات جميلة.</p><div className="actions"><button onClick={()=>setPage("rooms")}>استكشف الغرف <MessageCircle size={18}/></button><button className="ghost" onClick={()=>setPage("login")}>تسجيل الدخول</button></div><div className="notice">{notice}</div></section>
  <nav><button onClick={()=>setPage("home")}><Globe2/> الرئيسية</button><button onClick={()=>setPage("rooms")}><Users/> الغرف</button><button onClick={()=>setPage("login")}><LogIn/> الدخول</button><button onClick={()=>setPage("admin")}><Settings/> الإدارة</button></nav>
  {page==="home" && <section className="section"><h2>اختر بلدك</h2><div className="countries">{countries.map(c=><button className={country===c?"selected":""} key={c} onClick={()=>{setCountry(c);setPage("rooms")}}>{c}<span>دخول</span></button>)}</div></section>}
  {page==="rooms" && <section className="section"><div className="sectionHead"><h2>غرف {country}</h2><span className="live">غرف تجريبية</span></div><div className="rooms">{demoRooms.filter(r=>r.country===country || country==="اليمن").map((r,i)=><article className="room" key={r.name}><div className="roomIcon"><Headphones/></div><div className="roomInfo"><b>{r.name}</b><small>{r.topic}</small><small>👥 {r.people} متواجدون</small></div><button onClick={()=>setNotice("واجهة الغرفة جاهزة مبدئياً؛ نربط الصوت الحقيقي في المرحلة التالية.")}>دخول الغرفة</button></article>)}</div><p className="hint">هذه بيانات عرض أولية. ستظهر الغرف الفعلية بعد ربط جداول Supabase.</p></section>}
  {page==="login" && <section className="section form"><h2>الدخول إلى هوانا</h2><label>اسمك في هوانا</label><input value={username} onChange={e=>setUsername(e.target.value)} placeholder="اكتب اسمك"/><button onClick={signIn}>متابعة</button><p className="hint">التسجيل الفعلي يحتاج إعداد Supabase وسياسة دخول مناسبة.</p></section>}
  {page==="admin" && <section className="section"><h2>لوحة الإدارة</h2><div className="adminGrid"><div><ShieldCheck/> إدارة المشرفين والحظر العام</div><div><Crown/> الملفات الملكية</div><div><Image/> الصور والرسائل</div><div><Mic/> صلاحيات الميكروفون</div></div><p className="hint">هذه واجهة أولية فقط؛ صلاحيات الإدارة لا تُفعّل قبل إعداد سياسات قاعدة البيانات.</p></section>}
  <footer>هوانا © 2026 <span>صداقة • احترام • أمان</span></footer>
 </main>
}
