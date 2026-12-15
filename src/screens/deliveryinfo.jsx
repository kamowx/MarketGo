import { translations } from "../language/DeliveryinfoLanguage";

function Deliveryinfo() {
  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang] || translations.rus;

  return (
    <div className="checkout-page">
      <div className="checkout-container">
        <div className="checkout-left">
          <p className="checkout-small-title">{t.SmallTitle}</p>
          <div className="admin-signup-logo">
            MarketGo<span>.</span>
          </div>
          <h1>
            {t.TitleTop}
            <br />
            {t.TitleBottom}
          </h1>

          <p className="checkout-description">{t.Description}</p>

          <div className="checkout-decoration">{t.Decoration}</div>
        </div>

        <div className="checkout-right">
          <div className="checkout-form">
            <p className="checkout-form-label">{t.FormLabel}</p>

            <h2>{t.FormTitle}</h2>

            <p className="checkout-form-description">{t.FormDescription}</p>

            <div className="checkout-name-row">
              <div className="checkout-field">
                <label>{t.FirstName}</label>
                <input type="text" placeholder={t.FirstNamePlaceholder} />
              </div>

              <div className="checkout-field">
                <label>{t.LastName}</label>
                <input type="text" placeholder={t.LastNamePlaceholder} />
              </div>
            </div>

            <div className="checkout-field">
              <label>{t.PhoneNumber}</label>
              <input type="tel" placeholder={t.PhonePlaceholder} />
            </div>

            <div className="checkout-field">
              <label>{t.Address}</label>
              <input type="text" placeholder={t.AddressPlaceholder} />
            </div>

            <button className="checkout-button">
              {t.Submit} <span>→</span>
            </button>
          </div>

          <p className="checkout-footer">STYLESTORE © 2026</p>
        </div>
      </div>
    </div>
  );
}

export default Deliveryinfo;
