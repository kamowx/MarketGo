import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Bottomnav from "../components/bottomnav";
import axios from "axios";
import { translations } from "../language/StoresLanguage";

const USERS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/users";
const BUSINESS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/buisness";
const PRODUCTS_URL = "https://6af02a41b9925b27ce173abb.mockapi.io/products";

function Stores() {
  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang] || translations.rus;

  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Все");

  const [stores, setStores] = useState([]);
  const [products, setProducts] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [subscriptions, setSubscriptions] = useState([]);
  const [subscriptionLoading, setSubscriptionLoading] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const getData = async () => {
      const uid = String(localStorage.getItem("uid") || "").replaceAll('"', "");

      if (!uid) {
        navigate("/", { replace: true });
        setLoading(false);
        return;
      }

      try {
        const [usersResponse, businessResponse, productsResponse] =
          await Promise.all([
            axios.get(USERS_URL),
            axios.get(BUSINESS_URL),
            axios.get(PRODUCTS_URL),
          ]);

        const currentUser = usersResponse.data.find(
          (item) => String(item.uid) === uid,
        );

        if (!currentUser) {
          if (!cancelled) {
            alert(t.UserNotFound);
            localStorage.removeItem("uid");
            navigate("/signin", { replace: true });
          }
          return;
        }

        if (currentUser.role === "admin") {
          navigate("/admin", { replace: true });
          return;
        }

        if (cancelled) return;

        setUser(currentUser);
        setStores(businessResponse.data);
        setProducts(productsResponse.data);

        setSubscriptions(
          Array.isArray(currentUser.subscriptions)
            ? currentUser.subscriptions
            : [],
        );
      } catch (error) {
        console.error("Ошибка загрузки магазинов:", error);

        if (error.response?.status === 429) {
          alert(t.TooManyRequests);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    getData();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const getSubscriptionStoreId = (subscription) => {
    if (typeof subscription === "object" && subscription !== null) {
      return String(subscription.storeId);
    }

    return String(subscription);
  };

  const isSubscribed = (storeId) => {
    return subscriptions.some(
      (subscription) =>
        getSubscriptionStoreId(subscription) === String(storeId),
    );
  };

  const getSubscriptionDate = (storeId) => {
    const subscription = subscriptions.find(
      (item) => getSubscriptionStoreId(item) === String(storeId),
    );

    if (
      subscription &&
      typeof subscription === "object" &&
      subscription.subscribedAt
    ) {
      return new Date(subscription.subscribedAt).toLocaleString(
        lang === "rus" ? "ru-RU" : lang === "eng" ? "en-US" : "ru-RU",
        {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        },
      );
    }

    return null;
  };

  const toggleSubscription = async (store) => {
    if (!user || subscriptionLoading !== null) return;

    const storeId = String(store.id);

    let updatedSubscriptions;

    if (isSubscribed(storeId)) {
      updatedSubscriptions = subscriptions.filter(
        (item) => getSubscriptionStoreId(item) !== storeId,
      );
    } else {
      updatedSubscriptions = [
        ...subscriptions,
        {
          storeId,
          subscribedAt: new Date().toISOString(),
        },
      ];
    }

    try {
      setSubscriptionLoading(storeId);

      const response = await axios.put(`${USERS_URL}/${user.id}`, {
        subscriptions: updatedSubscriptions,
      });

      setSubscriptions(updatedSubscriptions);

      setUser((prev) => ({
        ...prev,
        ...response.data,
        subscriptions: updatedSubscriptions,
      }));
    } catch (error) {
      console.error("Ошибка подписки на магазин:", error);
      alert("Не удалось изменить подписку. Попробуйте снова.");
    } finally {
      setSubscriptionLoading(null);
    }
  };

  const getPromotedCount = (store) => {
    const now = new Date();

    return products.filter((product) => {
      const isSameSeller = String(product.userId) === String(store.userId);

      const isPromoted = product.promote === true || product.promote === "true";

      const isPromotionActive =
        product.promotefinishdate && new Date(product.promotefinishdate) > now;

      return isSameSeller && isPromoted && isPromotionActive;
    }).length;
  };

  const filteredStores = stores
    .filter((store) => {
      const matchesSearch = (store.name || "")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesCategory = category === "Все" || store.category === category;

      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => getPromotedCount(b) - getPromotedCount(a));

  const subscribedStores = filteredStores.filter((store) =>
    isSubscribed(store.id),
  );

  const otherStores = filteredStores.filter((store) => !isSubscribed(store.id));

  const renderStore = (store) => {
    const promotedCount = getPromotedCount(store);
    const isVip = promotedCount > 0;
    const subscribed = isSubscribed(store.id);
    const subscriptionDate = getSubscriptionDate(store.id);

    return (
      <div className="store-card" key={store.id}>
        <div className="store-card-image">
          <img
            src={store.avatar || "https://placehold.co/700x400?text=Store"}
            alt={store.name}
          />

          {isVip && (
            <span className="store-vip-label">
              <i className="fa-solid fa-bullhorn"></i>
              VIP · {promotedCount}
            </span>
          )}
        </div>

        <div className="store-card-info">
          <div className="store-card-name">
            <h3>{store.name}</h3>
          </div>

          <p>{store.category}</p>

          <div className="store-card-address">
            <i className="fa-solid fa-location-dot"></i>
            {store.adrescompany || t.AddressNotSpecified}
          </div>

          {isVip && (
            <div className="store-promoted-count">
              <i className="fa-solid fa-bullhorn"></i>
              {t.PromotedProductsCount}: {promotedCount}
            </div>
          )}

          {subscribed && subscriptionDate && (
            <div className="store-subscription-date">
              <i className="fa-regular fa-clock"></i>
              Подписка с: {subscriptionDate}
            </div>
          )}

          <button
            className={
              subscribed
                ? "store-subscribe-button subscribed"
                : "store-subscribe-button"
            }
            onClick={() => toggleSubscription(store)}
            disabled={subscriptionLoading !== null}
            style={{
              width: "100%",
              marginTop: "10px",
              marginBottom: "10px",
              padding: "11px",
              border: subscribed ? "1px solid #cccccc" : "1px solid #111111",
              borderRadius: "0",
              background: subscribed ? "#f2f2f2" : "#111111",
              color: subscribed ? "#111111" : "#ffffff",
              cursor: subscriptionLoading !== null ? "not-allowed" : "pointer",
              opacity: subscriptionLoading === String(store.id) ? 0.6 : 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
          >
            {subscriptionLoading === String(store.id) ? (
              <i className="fa-solid fa-spinner fa-spin"></i>
            ) : subscribed ? (
              <>
                <i className="fa-solid fa-user-minus"></i>
                Отписаться
              </>
            ) : (
              <>
                <i className="fa-solid fa-user-plus"></i>
                Подписаться
              </>
            )}
          </button>

          <button onClick={() => navigate(`/storeinfo/${store.id}`)}>
            {t.OpenStore}
            <i className="fa-solid fa-arrow-right"></i>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="stores-page">
      <main className="stores-container">
        <button className="stores-back" onClick={() => navigate(-1)}>
          <i className="fa-solid fa-arrow-left"></i> {t.Back}
        </button>

        <div className="stores-heading">
          <p>{t.MarketplaceLabel}</p>
          <h1>{t.AllStores}</h1>
          <span>{t.Subtitle}</span>
        </div>

        <div className="stores-search">
          <i className="fa-solid fa-magnifying-glass"></i>
          <input
            placeholder={t.SearchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="stores-categories">
          {[t.All, t.Clothes, t.Shoes, t.Accessories].map((item, index) => {
            const categories = ["Все", "Одежда", "Обувь", "Аксессуары"];

            return (
              <button
                key={item}
                className={category === categories[index] ? "active" : ""}
                onClick={() => setCategory(categories[index])}
              >
                {item}
              </button>
            );
          })}
        </div>

        {!loading && subscribedStores.length > 0 && (
          <>
            <div className="stores-title">
              <h2>
                <i className="fa-solid fa-heart"></i> Мои подписки
              </h2>

              <span>{subscribedStores.length} магазинов</span>
            </div>

            <div className="stores-grid" style={{ marginBottom: "30px" }}>
              {subscribedStores.map((store) => renderStore(store))}
            </div>
          </>
        )}

        <div className="stores-title">
          <h2>{t.PopularStores}</h2>

          <span>
            {filteredStores.length} {t.StoresCount}
          </span>
        </div>

        <div className="stores-grid">
          {loading ? (
            <p>{t.LoadingStores}</p>
          ) : filteredStores.length === 0 ? (
            <div className="stores-empty">
              <i className="fa-solid fa-store"></i>
              <h3>{t.StoresNotFound}</h3>
              <p>{t.TryAnotherSearch}</p>
            </div>
          ) : otherStores.length > 0 ? (
            otherStores.map((store) => renderStore(store))
          ) : subscribedStores.length > 0 ? (
            <div className="stores-empty">
              <i className="fa-solid fa-heart"></i>
              <h3>Вы подписаны на все найденные магазины</h3>
            </div>
          ) : null}
        </div>
      </main>

      <Bottomnav />
    </div>
  );
}

export default Stores;
