import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import {
  Home, Heart, Search, MoreHorizontal, Users, MessageCircle,
  Star, Headphones, ShieldCheck, Crown, Plus, ArrowRight,
  Settings, LogIn, LogOut, UserPlus, Mic, X
} from "lucide-react";
import "./style.css";

type Page = "home" | "rooms" | "support" | "login" | "more";

type Country = {
  name: string;
  flag: string;
  users: number;
  rooms: number;
  color: string;
};

const countries: Country[] = [
  { name: "العراق", flag: "🇮🇶", users: 368, rooms: 35, color: "#159b62" },
  { name: "مصر", flag: "🇪🇬", users: 335, rooms: 55, color: "#d83232" },
  { name: "السعودية", flag: "🇸🇦", users: 261, rooms: 42, color: "#168d51" },
  { name: "الأردن", flag: "🇯🇴", users: 245, rooms: 30, color: "#51416f" },
  { name: "سوريا", flag: "🇸🇾", users: 188, rooms: 22, color: "#d63b48" },
  { name: "اليمن", flag: "🇾🇪", users: 46, rooms: 11, color: "#c83b3b" },
  { name: "سلطنة عمان", flag: "🇴🇲", users: 35, rooms: 5, color: "#188d58" },
  { name: "الجزائر", flag: "🇩🇿", users: 0, rooms: 1, color: "#168e58" },
  { name: "الإمارات", flag: "🇦🇪", users: 0, rooms: 1, color: "#d83b45" },
  { name: "الكويت", flag: "🇰🇼", users: 0, rooms: 1, color: "#287b54" },
];

const rooms = [
  { name: "ديوانية الأصدقاء", country: "اليمن", users: 12, topic: "سوالف وأصدقاء", color: "#d9a64d" },
  { name: "مجلس الأحبة", country: "اليمن", users: 8, topic: "تعارف واحترام", color: "#40a78c" },
  { name: "ليالي الرافدين", country: "العراق", users: 25, topic: "جلسة مفتوحة", color: "#6386d8" },
  { name: "ملتقى النخبة", country: "السعودية", users: 18, topic: "مجلس عام", color: "#3b9b65" },
  { name: "أهل مصر", country: "مصر", users: 20, topic: "دردشة الأصدقاء", color: "#d66a56" },
];

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [country, setCountry] = useState("اليمن");
  const [username, setUsername] = useState("");
  const [user, setUser] = useState<any>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  // بيانات توضيحية لإدارة الدعم الفني
  const [staffName, setStaffName] = useState("");
  const [staff, setStaff] = useState<string[]>([]);
  const [canCreateRooms, setCanCreateRooms] = useState(false);
  const [canGrantRanks, setCanGrantRanks] = useState(false);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      const savedName = data.session?.user?.user_metadata?.username;
      if (savedName) setUsername(savedName);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  async function signIn() {
    if (!username.trim()) {
      setNotice("اكتب اسمك أولاً");
      return;
    }

    if (!supabase) {
      setNotice("إعدادات الاتصال بقاعدة البيانات غير مكتملة");
      return;
    }

    setBusy(true);
    const { data, error } = await supabase.auth.signInAnonymously();

    if (error) {
      setNotice("تعذر الدخول: " + error.message);
    } else if (data.user) {
      await supabase.auth.updateUser({
        data: { username: username.trim() }
      });
      setNotice("أهلاً بك في هوانا");
    }

    setBusy(false);
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUsername("");
    setNotice("تم تسجيل الخروج");
    setPage("home");
  }

  function openCountry(name: string) {
    setCountry(name);
    setPage("rooms");
    setNotice("");
  }

  function addStaff() {
    if (!staffName.trim()) {
      setNotice("اكتب اسم الشخص أولاً");
      return;
    }
    setStaff(old => [...old, staffName.trim()]);
    setStaffName("");
    setNotice("أضيف الاسم إلى قائمة العرض التجريبية");
  }

  const selectedRooms = rooms.filter(r => r.country === country);

  return (
    <main className="app">

      <header className="topbar">
        <div className="top-logo">
          <span className="logo-symbol">هـ</span>
          <div>
            <b>هــوانــا</b>
            <small>مساحة تجمع القلوب</small>
          </div>
        </div>
        <button className="top-login" onClick={() => setPage("login")}>
          <LogIn size={17} />
          {user ? "حسابي" : "دخول"}
        </button>
      </header>

      <div className="welcome-strip">
        <div>
          <b>أهلاً وسهلاً بك في هوانا</b>
          <small>تواصل • صداقة • احترام</small>
        </div>
        <div className="welcome-icon"><Headphones /></div>
      </div>

      {page === "home" && (
        <>
          <div className="section-title">
            <h2>قائمة الدول</h2>
            <span>اختر دولتك للدخول</span>
          </div>

          <div className="country-list">

            <button className="country-row featured" onClick={() => setPage("rooms")}>
              <div className="country-flag special-star"><Star fill="white" /></div>
              <div className="country-details">
                <b>الغرف المميزة</b>
                <div className="country-stats">
                  <span><Users /> 565 مستخدم</span>
                  <span><MessageCircle /> 35 غرفة</span>
                </div>
              </div>
              <ArrowRight className="row-arrow" />
            </button>

            {countries.map(c => (
              <button
                className="country-row"
                key={c.name}
                onClick={() => openCountry(c.name)}
              >
                <div className="country-flag">{c.flag}</div>
                <div className="country-details">
                  <b style={{ color: c.color }}>{c.name}</b>
                  <div className="country-stats">
                    <span><Users /> {c.users} مستخدم</span>
                    <span><MessageCircle /> {c.rooms} غرفة</span>
                  </div>
                </div>
                <ArrowRight className="row-arrow" />
              </button>
            ))}

            <button className="country-row support-country" onClick={() => setPage("support")}>
              <div className="country-flag support-icon"><ShieldCheck /></div>
              <div className="country-details">
                <b>غرفة الدعم الفني</b>
                <div className="country-stats">
                  <span><Users /> فريق الدعم</span>
                  <span><MessageCircle /> استقبال المساعدة</span>
                </div>
              </div>
              <ArrowRight className="row-arrow" />
            </button>
          </div>

          <div className="total-bar">
            <span><Users /> 1886 مستخدم</span>
            <span><MessageCircle /> 203 غرفة</span>
          </div>
        </>
      )}

      {page === "rooms" && (
        <>
          <div className="page-heading">
            <button className="back-button" onClick={() => setPage("home")}>
              <ArrowRight />
            </button>
            <div>
              <h2>غرف {country}</h2>
              <small>اختر الغرفة التي تريد دخولها</small>
            </div>
            <span className="country-heading-flag">
              {countries.find(c => c.name === country)?.flag || "⭐"}
            </span>
          </div>

          <div className="room-list">
            <button className="room-card support-room" onClick={() => setPage("support")}>
              <div className="room-avatar"><ShieldCheck /></div>
              <div className="room-text">
                <b>غرفة الدعم الفني</b>
                <small>مساعدة الأعضاء وخدمة المستخدمين</small>
                <small>فريق الدعم الفني</small>
              </div>
              <span className="room-enter">دخول</span>
            </button>

            {selectedRooms.map((r, i) => (
              <div className="room-card" key={r.name}>
                <div className="room-avatar" style={{ background: r.color }}>
                  <Headphones />
                </div>
                <div className="room-text">
                  <b>{r.name}</b>
                  <small>{r.topic}</small>
                  <small><Users size={13} /> {r.users} متواجدون</small>
                </div>
                <button className="room-enter" onClick={() => {
                  setNotice(user ? "الغرفة الصوتية لم يتم ربطها بعد." : "سجّل الدخول أولاً");
                }}>
                  دخول
                </button>
              </div>
            ))}

            {selectedRooms.length === 0 && (
              <p className="empty-message">لا توجد غرف تجريبية لهذا البلد حالياً.</p>
            )}
          </div>
        </>
      )}

      {page === "support" && (
        <>
          <div className="page-heading">
            <button className="back-button" onClick={() => setPage("home")}>
              <ArrowRight />
            </button>
            <div>
              <h2>الدعم الفني</h2>
              <small>مركز مساعدة أعضاء هوانا</small>
            </div>
            <div className="support-heading-icon"><ShieldCheck /></div>
          </div>

          <div className="support-banner">
            <ShieldCheck size={34} />
            <div>
              <b>مرحباً بك في الدعم الفني</b>
              <p>هنا يستطيع الأعضاء طلب المساعدة من فريق الدعم.</p>
            </div>
          </div>

          <div className="section-title">
            <h2>فريق الدعم</h2>
            <span>{staff.length} مشرف تجريبي</span>
          </div>

          {staff.map((name, i) => (
            <div className="staff-row" key={i}>
              <div className="staff-avatar"><ShieldCheck /></div>
              <div>
                <b>{name}</b>
                <small>مشرف دعم فني - عرض تجريبي</small>
              </div>
            </div>
          ))}

          {staff.length === 0 && (
            <p className="empty-message">لم تتم إضافة مشرفي دعم بعد.</p>
          )}

          <div className="support-note">
            <b>هل تحتاج إلى مساعدة؟</b>
            <p>يمكنك التواصل مع أحد مشرفي الدعم عند تفعيل نظام المحادثة.</p>
          </div>

          <div className="owner-panel">
            <div className="owner-title">
              <Crown />
              <div>
                <b>إدارة فريق الدعم</b>
                <small>واجهة إعدادات المالك - تجريبية حالياً</small>
              </div>
            </div>

            <label>اسم العضو المراد ترقيته</label>
            <input
              value={staffName}
              onChange={e => setStaffName(e.target.value)}
              placeholder="اكتب اسم العضو"
            />

            <label className="permission">
              <input
                type="checkbox"
                checked={canCreateRooms}
                onChange={e => setCanCreateRooms(e.target.checked)}
              />
              السماح بإنشاء الغرف
            </label>

            <label className="permission">
              <input
                type="checkbox"
                checked={canGrantRanks}
                onChange={e => setCanGrantRanks(e.target.checked)}
              />
              السماح بمنح الرتب
            </label>

            <button className="add-staff-button" onClick={addStaff}>
              <UserPlus size={18} />
              إضافة مشرف دعم
            </button>

            <p className="hint">
              هذه صلاحيات عرض تجريبية فقط. لن تصبح الترقيات حقيقية إلا بعد ربطها بقاعدة البيانات والتحقق من صلاحية المالك.
            </p>
          </div>
        </>
      )}

      {page === "login" && (
        <div className="login-panel">
          <div className="login-icon"><LogIn /></div>
          <h2>الدخول إلى هوانا</h2>
          <p>اكتب الاسم الذي تريد الظهور به داخل التطبيق.</p>

          <label>اسم المستخدم</label>
          <input
            value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder="اكتب اسمك هنا"
            disabled={busy || !!user}
          />

          {user ? (
            <>
              <p>أنت مسجل الدخول باسم {username}</p>
              <button className="primary-button" onClick={signOut}>
                <LogOut size={18} /> تسجيل الخروج
              </button>
            </>
          ) : (
            <button className="primary-button" onClick={signIn} disabled={busy}>
              {busy ? "جاري الدخول..." : "متابعة"}
            </button>
          )}
        </div>
      )}

      {page === "more" && (
        <div className="more-panel">
          <h2>المزيد</h2>
          <button onClick={() => setPage("support")}><ShieldCheck /> الدعم الفني</button>
          <button onClick={() => setPage("login")}><Settings /> الحساب والإعدادات</button>
          <button onClick={() => setNotice("سيتم تجهيز المفضلة لاحقاً")}><Heart /> المفضلة</button>
          <button onClick={() => setNotice("سيتم تجهيز البحث لاحقاً")}><Search /> البحث</button>
        </div>
      )}

      {notice && (
        <div className="notice">
          <span>{notice}</span>
          <button onClick={() => setNotice("")}><X size={16} /></button>
        </div>
      )}

      <nav className="bottom-nav">
        <button className={page === "more" ? "active" : ""} onClick={() => setPage("more")}>
          <MoreHorizontal /><span>المزيد</span>
        </button>
        <button onClick={() => setNotice("سيتم تجهيز البحث لاحقاً")}>
          <Search /><span>بحث</span>
        </button>
        <button onClick={() => setNotice("سيتم تجهيز المفضلة لاحقاً")}>
          <Heart /><span>المفضلة</span>
        </button>
        <button className={page === "home" || page === "rooms" ? "active" : ""} onClick={() => setPage("home")}>
          <Home /><span>الغرف</span>
        </button>
      </nav>

      <footer>هوانا © 2026 — صداقة • احترام • أمان</footer>
    </main>
  );
}
