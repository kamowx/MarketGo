import { translations } from "../language/DeliverysigninLanguage";

function Deliverysignin() {
  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang] || translations.rus;

  return (
    <div className="admin-signup-page">
      {/* 1 часть */}
      <div className="admin-signup-left">
        <div className="admin-signup-logo">
          MarketGo<span>.</span>
        </div>

        <div className="admin-signup-left-content">
          <p className="admin-signup-small">{t.Role}</p>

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

      {/* 2 часть */}
      <div className="admin-signup-right">
        <div className="admin-signup-form-container">
          <p className="admin-signup-form-small">{t.Welcome}</p>

          <h2>{t.FormTitle}</h2>

          <p className="admin-signup-form-description">{t.ViaGoogle}</p>

          <div className="admin-signup-form">
            <button className="admin-signup-button">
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

export default Deliverysignin;
