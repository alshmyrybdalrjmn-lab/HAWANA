
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import {
  Crown, Globe2, Headphones, MessageCircle,
  Settings, ShieldCheck, Users, Mic, Image, LogIn, LogOut
} from "lucide-react";

const countries = [
  "اليمن", "السعودية", "العراق", "الأردن",
  "عُمان", "الكويت", "الإمارات", "مصر", "الجزائر"
];

type Room = {
  name: string;
  country: string;
  people: number;
  topic: string;
};

const demoRooms: Room[] = [
  { name: "ديوانية هوانا", country: "اليمن", people: 12, topic: "سوالف وأصدقاء" },
  { name: "ملتقى الأحبة", country: "السعودية", people: 8, topic: "تعارف محترم" },
  { name: "ليالي الرافدين", country: "العراق", people: 5, topic: "جلسة مفتوحة" }
];

export default function App() {
  const [page, setPage] = useState<"home" | "rooms" | "login" | "admin">("home");
  const [country, setCountry] = useState("اليمن");
  const [username, setUsername] = useState("");
  const [user, setUser] = useState<any>(null);
  const [notice, setNotice] = useState("مرحباً بك في هوانا");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setNotice("إعدادات Supabase غير متوفرة");
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      const currentUser = data.session?.user ?? null;
      setUser(currentUser);
      if (currentUser?.user_metadata?.username) {
        setUsername(currentUser.user_metadata.username);
      }
    });

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        const currentUser = session?.user ?? null;
        setUser(currentUser);

        if (currentUser?.user_metadata?.username) {
          setUsername(currentUser.user_metadata.username);
        }
      });

    return () => subscription.unsubscribe();
  }, []);

  async function signIn() {
    const cleanName = username.trim();

    if (!cleanName) {
      setNotice("اكتب اسمك أولاً");
      return;
    }

    if (!supabase) {
      setNotice("إعدادات Supabase غير موجودة");
      return;
    }

    setBusy(true);
    setNotice("جاري تسجيل الدخول...");

    try {
      const { data: sessionData } = await supabase.auth.getSession();

      if (sessionData.session) {
        const { data, error } = await supabase.auth.updateUser({
          data: { username: cleanName }
        });

        if (error) throw error;
        setUser(data.user);
      } else {
        const { data, error } = await supabase.auth.signInAnonymously();

        if (error) throw error;

        const { data: updated, error: updateError } =
          await supabase.auth.updateUser({
            data: { username: cleanName }
          });

        if (updateError) throw updateError;
        setUser(updated.user);
      }

      setUsername(cleanName);
      setNotice("أهلاً بك يا " + cleanName + "، تم تسجيل دخولك بنجاح");
      setPage("home");
    } catch (error: any) {
      setNotice("تعذر تسجيل الدخول: " + error.message);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (!supabase) return;

    const { error } = await supabase.auth.signOut();

    if (error) {
      setNotice("تعذر تسجيل الخروج: " + error.message);
      return;
    }

    setUser(null);
    setUsername("");
    setNotice("تم تسجيل الخروج");
    setPage("home");
  }

  return (
    <main>
      <header>
        <div className="brand">
          <span className="logo">هـ</span>
          <div>
            <b>هــوانــا</b>
            <small>مساحة تجمع القلوب</small>
          </div>
        </div>

        {user ? (
          <button className="outline" onClick={signOut}>
            <LogOut size={17} /> خروج
          </button>
        ) : (
          <button className="outline" onClick={() => setPage("login")}>
            <LogIn size={17} /> دخول
          </button>
        )}
      </header>

      <section className="hero">
        <div className="tag">
          <Headphones size={16} /> دردشة صوتية عربية
        </div>

        <h1>هنا تبدأ <em>حكايتك</em></h1>

        <p>
          ادخل غرفتك، شارك أصدقاءك الحديث، واصنع لحظات جميلة.
        </p>

        <div className="actions">
          <button onClick={() => setPage("rooms")}>
            استكشف الغرف <MessageCircle size={18} />
          </button>
          <button className="ghost" onClick={() => setPage("login")}>
            تسجيل الدخول
          </button>
        </div>

        <div className="notice">{notice}</div>

        {user && (
          <div className="notice">
            مرحباً {username || "عضو هوانا"} ❤️
          </div>
        )}
      </section>

      <nav>
        <button onClick={() => setPage("home")}><Globe2 /> الرئيسية</button>
        <button onClick={() => setPage("rooms")}><Users /> الغرف</button>
        <button onClick={() => setPage("login")}><LogIn /> الدخول</button>
        <button onClick={() => setPage("admin")}><Settings /> الإدارة</button>
      </nav>

      {page === "home" && (
        <section className="section">
          <h2>اختر بلدك</h2>
          <div className="countries">
            {countries.map(c => (
              <button
                className={country === c ? "selected" : ""}
                key={c}
                onClick={() => {
                  setCountry(c);
                  setPage("rooms");
                }}
              >
                {c}<span>دخول</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {page === "rooms" && (
        <section className="section">
          <div className="sectionHead">
            <h2>غرف {country}</h2>
            <span className="live">غرف تجريبية</span>
          </div>

          <div className="rooms">
            {demoRooms.filter(r => r.country === country).map(r => (
              <article className="room" key={r.name}>
                <div className="roomIcon"><Headphones /></div>
                <div className="roomInfo">
                  <b>{r.name}</b>
                  <small>{r.topic}</small>
                  <small>👥 {r.people} متواجدون</small>
                </div>
                <button
                  onClick={() => setNotice(
                    user
                      ? "الغرف الحقيقية لم يتم ربطها بعد بقاعدة البيانات."
                      : "سجّل الدخول أولاً"
                  )}
                >
                  دخول الغرفة
                </button>
              </article>
            ))}
          </div>

          {demoRooms.filter(r => r.country === country).length === 0 && (
            <p className="hint">لا توجد غرف تجريبية لهذا البلد حالياً.</p>
          )}

          <p className="hint">
            الغرف المعروضة تجريبية، وسيتم ربط الغرف الحقيقية بقاعدة البيانات.
          </p>
        </section>
      )}

      {page === "login" && (
        <section className="section form">
          <h2>الدخول إلى هوانا</h2>

          <label>اسمك في هوانا</label>

          <input
            value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder="اكتب اسمك"
            disabled={busy || !!user}
          />

          {user ? (
            <>
              <p>أنت مسجل الدخول باسم {username}</p>
              <button onClick={signOut}>تسجيل الخروج</button>
            </>
          ) : (
            <button onClick={signIn} disabled={busy}>
              {busy ? "جاري الدخول..." : "متابعة"}
            </button>
          )}

          <p className="hint">
            يتم حفظ اسمك ضمن بيانات حسابك في Supabase.
          </p>
        </section>
      )}

      {page === "admin" && (
        <section className="section">
          <h2>لوحة الإدارة</h2>
          <div className="adminGrid">
            <div><ShieldCheck /> إدارة المشرفين والحظر العام</div>
            <div><Crown /> الملفات الملكية</div>
            <div><Image /> الصور والرسائل</div>
            <div><Mic /> صلاحيات الميكروفون</div>
          </div>
          <p className="hint">
            لوحة الإدارة قيد التجهيز.
          </p>
        </section>
      )}

      <footer>
        هوانا © 2026
        <span>صداقة • احترام • أمان</span>
      </footer>
    </main>
  );
}
