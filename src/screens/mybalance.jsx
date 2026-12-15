import { useNavigate } from "react-router-dom";
import { translations } from "../language/MybalanceLanguage";

function Mybalance() {
  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang] || translations.rus;

  const navigate = useNavigate();

  return (
    <div className="balance-page">
      <div className="balance-container">
        <button className="balance-back" onClick={() => navigate(-1)}>
          <i className="fa-solid fa-arrow-left"></i>
          {t.Back}
        </button>

        <div className="balance-heading">
          <p>{t.WalletSubtitle}</p>
          <h1>{t.MyBalance}</h1>
          <span>{t.ManageFunds}</span>
        </div>

        <div className="balance-card">
          <div className="balance-card-top">
            <div className="balance-card-logo">
              MarketGo<span>.</span>
            </div>
            <i className="fa-solid fa-wifi"></i>
          </div>

          <div className="balance-chip">
            <i className="fa-solid fa-sim-card"></i>
          </div>

          <p className="balance-card-number">
            •••• &nbsp; •••• &nbsp; •••• &nbsp; 4829
          </p>

          <div className="balance-card-bottom">
            <div>
              <span>{t.CardHolder}</span>
              <strong>{t.CardUser}</strong>
            </div>
            <div className="visa-logo">VISA</div>
          </div>
        </div>

        <div className="balance-amount-card">
          <div>
            <p>{t.AvailableBalance}</p>
            <h2></h2>
          </div>
          <div className="balance-wallet-icon">
            <i className="fa-solid fa-wallet"></i>
          </div>
        </div>

        <button className="balance-add-button">
          <i className="fa-solid fa-plus"></i>
          {t.TopUpBalance}
        </button>

        <div className="balance-history">
          <h3>{t.RecentOperations}</h3>

          <div className="balance-operation">
            <div className="balance-operation-icon">
              <i className="fa-solid fa-plus"></i>
            </div>
            <div>
              <strong>{t.BalanceTopUp}</strong>
              <span>{t.TopUpDate}</span>
            </div>
            <b>+5 000 {t.Som}</b>
          </div>

          <div className="balance-operation">
            <div className="balance-operation-icon">
              <i className="fa-solid fa-bag-shopping"></i>
            </div>
            <div>
              <strong>{t.ProductPurchase}</strong>
              <span>{t.PurchaseDate}</span>
            </div>
            <b className="balance-minus">−2 800 {t.Som}</b>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Mybalance;
