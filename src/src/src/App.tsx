import { useEffect, useState } from "react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { supabase } from "./supabase";
import {
  Home, Heart, Search, MoreHorizontal, Users, MessageCircle,
  Star, Headphones, ShieldCheck, Crown, ArrowRight,
  Settings, LogIn, LogOut, X, Send
} from "lucide-react";
import "./style.css";

type Page = "home" | "rooms" | "login" | "chat" | "more";

type Country = {
  id: string;
  name: string;
  code: string;
};

type Room = {
  id: string;
  name: string;
  country_id: string | null;
  description: string | null;
  is_active: boolean;
};

type ChatMessage = {
  id: string;
  content: string;
  sender_id: string;
  created_at: string;
};

const flags: Record<string, string> = {
  "العراق": "🇮🇶",
  "مصر": "🇪🇬",
  "السعودية": "🇸🇦",
  "الأردن": "🇯🇴",
  "اليمن": "🇾🇪",
  "عُمان": "🇴🇲",
  "الجزائر": "🇩🇿",
  "الإمارات": "🇦🇪",
  "الكويت": "🇰🇼"
};

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [countries, setCountries] = useState<Country[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [country, setCountry] = useState<Country | null>(null);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [username, setUsername] = useState("");
  const [user, setUser] = useState<any>(null);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  async function loadData() {
    if (!supabase) return;

    const [countryResult, roomResult] = await Promise.all([
      supabase.from("countries").select("id,name,code").order("name"),
      supabase.from("rooms")
        .select("id,name,country_id,description,is_active")
        .eq("is_active", true)
        .order("created_at")
    ]);

    if (countryResult.error) {
      setNotice("تعذر تحميل الدول: " + countryResult.error.message);
    } else {
      setCountries(countryResult.data || []);
    }

    if (roomResult.error) {
      setNotice("تعذر تحميل الغرف: " + roomResult.error.message);
    } else {
      setRooms(roomResult.data || []);
    }

    setLoading(false);
  }

  async function loadProfile(currentUser: any) {
    if (!supabase || !currentUser) return;

    const { data, error } = await supabase
      .from("profiles")
      .select("username,display_name")
      .eq("id", currentUser.id)
      .maybeSingle();

    if (error) {
      setNotice("تعذر قراءة ملف المستخدم: " + error.message);
      return;
    }

    if (data) {
      setUsername(data.display_name || data.username);
      return;
    }

    const savedName =
      currentUser.user_metadata?.username || "عضو هوانا";

    const uniqueUsername = "user_" + currentUser.id.replace(/-/g, "").slice(0, 20);

    const { error: insertError } = await supabase
      .from("profiles")
      .insert({
        id: currentUser.id,
        username: uniqueUsername,
        display_name: savedName,
        role: "member"
      });

    if (insertError) {
      setNotice("تعذر إنشاء الملف الشخصي: " + insertError.message);
      return;
    }

    setUsername(savedName);
  }

  useEffect(() => {
    if (!supabase) {
      setNotice("إعدادات Supabase غير مكتملة");
      setLoading(false);
      return;
    }

    loadData();

    supabase.auth.getSession().then(async ({ data }) => {
      const currentUser = data.session?.user ?? null;
      setUser(currentUser);
      if (currentUser) await loadProfile(currentUser);
    });

    const { data } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const currentUser = session?.user ?? null;
        setUser(currentUser);
        if (currentUser) {
          setTimeout(() => loadProfile(currentUser), 0);
        }
      }
    );

    return () => data.subscription.unsubscribe();
  }, []);

  async function signIn() {
    if (!username.trim()) {
      setNotice("اكتب اسمك أولاً");
      return;
    }

    if (!supabase) return;

    setBusy(true);

    const { data, error } =
      await supabase.auth.signInAnonymously();

    if (error) {
      setNotice("تعذر الدخول: " + error.message);
      setBusy(false);
      return;
    }

    if (data.user) {
      const { error: updateError } =
        await supabase.auth.updateUser({
          data: { username: username.trim() }
        });

      if (updateError) {
        setNotice("تعذر حفظ الاسم: " + updateError.message);
      } else {
        await loadProfile({
          ...data.user,
          user_metadata: { username: username.trim() }
        });
        setNotice("أهلاً بك في هوانا");
        setPage("home");
      }
    }

    setBusy(false);
  }

  async function signOut() {
    if (!supabase) return;

    const { error } = await supabase.auth.signOut();

    if (error) {
      setNotice(error.message);
      return;
    }

    setUser(null);
    setUsername("");
    setActiveRoom(null);
    setMessages([]);
    setPage("home");
    setNotice("تم تسجيل الخروج");
  }

  function openCountry(selected: Country) {
    setCountry(selected);
    setPage("rooms");
    setNotice("");
  }

  async function openRoom(room: Room) {
    if (!user) {
      setNotice("سجّل الدخول أولاً");
      setPage("login");
      return;
    }

    if (!supabase) return;

    setBusy(true);

    const { error } = await supabase
      .from("room_members")
      .upsert({
        room_id: room.id,
        user_id: user.id,
        role: "member"
      }, {
        onConflict: "room_id,user_id",
        ignoreDuplicates: true
      });

    if (error) {
      setNotice("تعذر دخول الغرفة: " + error.message);
      setBusy(false);
      return;
    }

    setActiveRoom(room);
    setMessages([]);
    setPage("chat");
    setBusy(false);
  }

  async function loadMessages(roomId: string) {
    if (!supabase) return;

    const { data, error } = await supabase
      .from("messages")
      .select("id,content,sender_id,created_at")
      .eq("room_id", roomId)
      .order("created_at", { ascending: true })
      .limit(100);

    if (error) {
      setNotice("تعذر تحميل الرسائل: " + error.message);
      return;
    }

    setMessages(data || []);
  }

  useEffect(() => {
    if (page !== "chat" || !activeRoom || !supabase) return;

    loadMessages(activeRoom.id);

    const channel = supabase
      .channel("room-messages-" + activeRoom.id)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: "room_id=eq." + activeRoom.id
        },
        (payload) => {
          const newMessage = payload.new as ChatMessage;

          setMessages(old => {
            if (old.some(m => m.id === newMessage.id)) return old;
            return [...old, newMessage];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [page, activeRoom?.id]);

  async function sendMessage() {
    const content = message.trim();

    if (!content || !activeRoom || !user || !supabase) return;

    setMessage("");

    const { error } = await supabase
      .from("messages")
      .insert({
        room_id: activeRoom.id,
        sender_id: user.id,
        content,
        message_type: "text"
      });

    if (error) {
      setMessage(content);
      setNotice("تعذر إرسال الرسالة: " + error.message);
    }
  }

  async function leaveRoom() {
    if (!supabase || !activeRoom || !user) return;

    const { error } = await supabase
      .from("room_members")
      .delete()
      .eq("room_id", activeRoom.id)
      .eq("user_id", user.id);

    if (error) {
      setNotice("تعذر الخروج من الغرفة: " + error.message);
      return;
    }

    setActiveRoom(null);
    setMessages([]);
    setPage("rooms");
  }

  const countryRooms = rooms.filter(
    room => room.country_id === country?.id
  );

  const salesRooms = rooms.filter(
    room => room.country_id === null
  );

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
          {user ? username || "حسابي" : "دخول"}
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
            <span>اختر الدولة للدخول إلى غرفها</span>
          </div>

          <div className="country-list">

            <div className="section-title">
              <h2>الغرف المستقلة</h2>
            </div>

            {salesRooms.map(room => (
              <div className="room-card" key={room.id}>
                <div className="room-avatar" style={{ background: "#d94c91" }}>
                  <Heart />
                </div>
                <div className="room-text">
                  <b>{room.name}</b>
                  <small>{room.description || "غرفة مستقلة"}</small>
                </div>
                <button className="room-enter" onClick={() => openRoom(room)}>
                  دخول
                </button>
              </div>
            ))}

            {countries.map(c => {
              const count = rooms.filter(
                r => r.country_id === c.id
              ).length;

              return (
                <button
                  className="country-row"
                  key={c.id}
                  onClick={() => openCountry(c)}
                >
                  <div className="country-flag">
                    {flags[c.name] || "🌍"}
                  </div>
                  <div className="country-details">
                    <b>{c.name}</b>
                    <div className="country-stats">
                      <span><MessageCircle /> {count} غرفة</span>
                    </div>
                  </div>
                  <ArrowRight className="row-arrow" />
                </button>
              );
            })}

            <button
              className="country-row support-country"
              onClick={() => setNotice("سيتم ربط مركز الدعم بنظام الإدارة")}
            >
              <div className="country-flag support-icon">
                <ShieldCheck />
              </div>
              <div className="country-details">
                <b>غرفة الدعم الفني</b>
                <div className="country-stats">
                  <span>مركز مساعدة الأعضاء</span>
                </div>
              </div>
              <ArrowRight className="row-arrow" />
            </button>
          </div>

          {loading && <p className="empty-message">جاري تحميل البيانات...</p>}

          {!loading && (
            <div className="total-bar">
              <span><Users /> الدول: {countries.length}</span>
              <span><MessageCircle /> الغرف: {rooms.length}</span>
            </div>
          )}
        </>
      )}

      {page === "rooms" && country && (
        <>
          <div className="page-heading">
            <button className="back-button" onClick={() => setPage("home")}>
              <ArrowRight />
            </button>
            <div>
              <h2>غرف {country.name}</h2>
              <small>اختر الغرفة التي تريد دخولها</small>
            </div>
            <span className="country-heading-flag">
              {flags[country.name] || "🌍"}
            </span>
          </div>

          <div className="room-list">
            {countryRooms.map(room => (
              <div className="room-card" key={room.id}>
                <div className="room-avatar">
                  <Headphones />
                </div>
                <div className="room-text">
                  <b>{room.name}</b>
                  <small>{room.description || "غرفة عامة"}</small>
                </div>
                <button
                  className="room-enter"
                  disabled={busy}
                  onClick={() => openRoom(room)}
                >
                  دخول
                </button>
              </div>
            ))}

            {countryRooms.length === 0 && (
              <p className="empty-message">
                لا توجد غرف في هذه الدولة حالياً.
              </p>
            )}
          </div>
        </>
      )}

      {page === "chat" && activeRoom && (
        <div className="chat-panel">
          <div className="page-heading">
            <button className="back-button" onClick={leaveRoom}>
              <ArrowRight />
            </button>
            <div>
              <h2>{activeRoom.name}</h2>
              <small>غرفة هوانا</small>
            </div>
            <Headphones />
          </div>

          <div
            className="chat-messages"
            style={{
              minHeight: "350px",
              maxHeight: "55vh",
              overflowY: "auto",
              padding: "12px"
            }}
          >
            {messages.length === 0 && (
              <p className="empty-message">
                لا توجد رسائل بعد. كن أول من يرسل تحية!
              </p>
            )}

            {messages.map(m => (
              <div
                key={m.id}
                style={{
                  padding: "10px",
                  margin: "8px 0",
                  borderRadius: "12px",
                  background: m.sender_id === user?.id
                    ? "rgba(190,140,255,.18)"
                    : "rgba(255,255,255,.07)",
                  textAlign: "right"
                }}
              >
                <small style={{ color: "#d9a64d" }}>
                  {m.sender_id === user?.id ? username : "عضو"}
                </small>
                <div style={{ overflowWrap: "anywhere" }}>
                  {m.content}
                </div>
                <small style={{ opacity: .55 }}>
                  {new Date(m.created_at).toLocaleTimeString("ar", {
                    hour: "2-digit",
                    minute: "2-digit"
                  })}
                </small>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: "8px", padding: "10px" }}>
            <input
              value={message}
              onChange={e => setMessage(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") sendMessage();
              }}
              placeholder="اكتب رسالتك..."
              style={{ flex: 1, minWidth: 0 }}
            />
            <button className="primary-button" onClick={sendMessage}>
              <Send size={18} />
            </button>
          </div>

          <p className="hint" style={{ padding: "8px" }}>
            هذه مرحلة المحادثة النصية. الصوت والكاميرا سيضافان في مرحلة لاحقة.
          </p>
        </div>
      )}

      {page === "login" && (
        <div className="login-panel">
          <div className="login-icon"><LogIn /></div>
          <h2>الدخول إلى هوانا</h2>
          <p>اكتب الاسم الذي تريد الظهور به.</p>

          {user ? (
            <>
              <p>أنت مسجل الدخول باسم {username}</p>
              <button className="primary-button" onClick={signOut}>
                <LogOut size={18} /> تسجيل الخروج
              </button>
            </>
          ) : (
            <>
              <label>اسم المستخدم</label>
              <input
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="اكتب اسمك هنا"
                disabled={busy}
              />
              <button
                className="primary-button"
                onClick={signIn}
                disabled={busy}
              >
                {busy ? "جاري الدخول..." : "متابعة"}
              </button>
            </>
          )}
        </div>
      )}

      {page === "more" && (
        <div className="more-panel">
          <h2>المزيد</h2>
          <button onClick={() => setPage("login")}>
            <Settings /> الحساب والإعدادات
          </button>
          <button onClick={() => setNotice("المفضلة قيد التجهيز")}>
            <Heart /> المفضلة
          </button>
          <button onClick={() => setNotice("البحث قيد التجهيز")}>
            <Search /> البحث
          </button>
          {user && (
            <button onClick={signOut}>
              <LogOut /> تسجيل الخروج
            </button>
          )}
        </div>
      )}

      {notice && (
        <div className="notice">
          <span>{notice}</span>
          <button onClick={() => setNotice("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <nav className="bottom-nav">
        <button
          className={page === "more" ? "active" : ""}
          onClick={() => setPage("more")}
        >
          <MoreHorizontal /><span>المزيد</span>
        </button>
        <button onClick={() => setNotice("البحث قيد التجهيز")}>
          <Search /><span>بحث</span>
        </button>
        <button onClick={() => setNotice("المفضلة قيد التجهيز")}>
          <Heart /><span>المفضلة</span>
        </button>
        <button
          className={page === "home" || page === "rooms" ? "active" : ""}
          onClick={() => setPage("home")}
        >
          <Home /><span>الدول</span>
        </button>
      </nav>

      <footer>هوانا © 2026 — صداقة • احترام • أمان</footer>

      <SpeedInsights />
    </main>
  );
}
       
