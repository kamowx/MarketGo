import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebase/firebase-config";
import axios from "axios";
import { translations } from "../language/SigninLanguage";

const USER_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/users";

function Signin() {
  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang] || translations.rus;

  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const allUser = async () => {
    try {
      const response = await axios.get(USER_URL);
      setUsers(response.data);
    } catch (error) {
      console.error("Ошибка загрузки пользователей:", error);
    }
  };

  const getUserByUid = async (uid) => {
    const response = await axios.get(USER_URL);

    return response.data.find((item) => item.uid === uid);
  };

  const createUser = async (userData) => {
    const response = await axios.post(USER_URL, userData);

    return response.data;
  };

  const loginWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const googleUser = result.user;

      localStorage.setItem("uid", googleUser.uid);

      let existingUser = await getUserByUid(googleUser.uid);

      if (!existingUser) {
        const nameParts = (googleUser.displayName || "").split(" ");

        existingUser = await createUser({
          uid: googleUser.uid,
          firstname: nameParts[0] || "",
          lastname: nameParts.slice(1).join(" "),
          email: googleUser.email || "",
          avatar: googleUser.photoURL || "",
          numberphone: googleUser.phoneNumber || "",
          role: "user",
          city: "Не выбрано",
          status: "Подтвержденный",
          balance: "0",
          adres: "Адреса нет",
          createdAt: new Date().toISOString(),
        });
      }

      localStorage.setItem("uid", JSON.stringify(existingUser.uid));

      alert(t.GoogleLoginSuccess);

      navigate("/profile");
    } catch (error) {
      console.error("Ошибка входа через Google:", error);
      alert(t.GoogleLoginError);
    }
  };

  useEffect(() => {
    allUser();
  }, []);

  useEffect(() => {
    const uid = localStorage.getItem("uid");

    if (uid) {
      navigate("/home");
    }
  }, [navigate]);
  return (
    <div className="admin-signup-page">
      <div className="admin-signup-left">
        <div className="admin-signup-logo">
          MarketGo<span>.</span>
        </div>

        <div className="admin-signup-left-content">
          <p className="admin-signup-small">{t.UserRole}</p>

          <h1>
            {t.HeadingTop}
            <br />
            {t.HeadingBottom}
          </h1>

          <p className="admin-signup-left-text">
            {t.LeftTextBefore} <b>{t.RegisterBold}</b> {t.LeftTextAfter}
          </p>
        </div>

        <div className="admin-signup-left-bottom">{t.LeftBottom}</div>
      </div>

      <div className="admin-signup-right">
        <div className="admin-signup-form-container">
          <p className="admin-signup-form-small">{t.Welcome}</p>

          <h2>{t.FormTitle}</h2>

          <p className="admin-signup-form-description">{t.ViaGoogle}</p>

          <div className="admin-signup-form">
            <button className="admin-signup-button" onClick={loginWithGoogle}>
              <div className="google-logo" style={{ fontSize: "20px" }}>
                <span className="g-first">G</span>
                <span className="o-first">o</span>
                <span className="o-second">o</span>
                <span className="g-second">g</span>
                <span className="l-letter">l</span>
                <span className="e-letter">e</span>
              </div>
              <span>→</span>
            </button>
          </div>

          <p className="admin-signup-bottom-text">MarketGO</p>
        </div>
      </div>
    </div>
  );
}

export default Signin;
