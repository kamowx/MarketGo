import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Bottomnav from "../components/bottomnav";
import axios from "axios";
import { translations } from "../language/MyordersLanguage";

const USERS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/users";
const ORDERS_URL = "https://6af02a41b9925b27ce173abb.mockapi.io/orders";

function Myorders() {
  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang] || translations.rus;

  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("Все");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const getOrders = async () => {
      const uid = String(localStorage.getItem("uid") || "").replaceAll('"', "");

      if (!uid) {
        navigate("/", { replace: true });
        setLoading(false);
        return;
      }

      try {
        const usersResponse = await axios.get(USERS_URL);

        const currentUser = usersResponse.data.find(
          (item) => String(item.uid).replaceAll('"', "") === uid,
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

        const ordersResponse = await axios.get(ORDERS_URL);

        const userOrders = ordersResponse.data.filter(
          (item) =>
            String(item.buyerid || item.buyerId || item.userId) ===
            String(currentUser.id),
        );

        userOrders.sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
        );

        if (!cancelled) {
          setOrders(userOrders);
        }
      } catch (error) {
        console.error("Ошибка получения заказов:", error);
        alert(t.LoadOrdersError);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    getOrders();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const getStatusName = (orderStatus) => {
    if (
      [
        "Ожидание возврата",
        "Возврат оформлен",
        "Возврат завершён",
        "Возврат завершен",
        "Возвращено",
      ].includes(orderStatus)
    ) {
      return "Возврат";
    }

    if (
      orderStatus === "Ожидание" ||
      orderStatus === "Новый" ||
      orderStatus === "Ожидание курьера"
    ) {
      return "Заказан";
    }

    if (
      orderStatus === "Подтверждено" ||
      orderStatus === "Подтвержденный" ||
      orderStatus === "Подтверждённый" ||
      orderStatus === "Курьер принял заказ" ||
      orderStatus === "Едет" ||
      orderStatus === "В пути" ||
      orderStatus === "Получить" ||
      orderStatus === "Передано" ||
      orderStatus === "На дороге" ||
      orderStatus === "Приехал"
    ) {
      return "Едет";
    }

    if (
      orderStatus === "Получено" ||
      orderStatus === "Завершен" ||
      orderStatus === "Завершено"
    ) {
      return "Получено";
    }

    return orderStatus;
  };

  const getProducts = (order) => {
    if (Array.isArray(order.products)) {
      return order.products;
    }

    if (Array.isArray(order.storeOrders)) {
      return order.storeOrders.flatMap((store) => store.products || []);
    }

    if (order.name) {
      return [
        {
          id: order.productId,
          name: order.name,
          avatar: order.avatar,
          price: order.price,
          quantity: order.quantity || 1,
        },
      ];
    }

    return [];
  };

  const filteredOrders = orders.filter((item) => {
    const products = getProducts(item);

    const matchesSearch =
      (item.namecompany || "").toLowerCase().includes(search.toLowerCase()) ||
      products.some((product) =>
        (product.name || product.title || "")
          .toLowerCase()
          .includes(search.toLowerCase()),
      );

    const orderStatus = getStatusName(item.orderstatus);

    const matchesStatus = status === "Все" || orderStatus === status;

    return matchesSearch && matchesStatus;
  });

  const statusLabels = {
    Все: t.All,
    Заказан: t.Ordered,
    Едет: t.OnTheWay,
    Получено: t.Received,
    Возврат: t.Return,
  };

  return (
    <div className="market-page">
      <main className="market-container orders-container">
        <div className="market-page-heading">
          <p>{t.YourPurchases}</p>
          <h1>{t.MyOrders}</h1>
          <span>{t.TrackOrders}</span>
        </div>

        <div className="market-search">
          <i className="fa-solid fa-magnifying-glass"></i>
          <input
            placeholder={t.SearchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="market-categories order-categories">
          {["Все", "Заказан", "Едет", "Получено", "Возврат"].map((item) => (
            <button
              key={item}
              className={status === item ? "active" : ""}
              onClick={() => setStatus(item)}
            >
              {statusLabels[item]}
            </button>
          ))}
        </div>

        <div className="market-section-title">
          <div>
            <p>{t.PurchaseHistory}</p>
            <h2>{t.YourOrders}</h2>
          </div>

          <span>
            {filteredOrders.length} {t.OrdersCount}
          </span>
        </div>

        <div className="market-order-list">
          {loading ? (
            <div className="market-empty-orders">
              <i className="fa-solid fa-spinner fa-spin"></i>
              <p>{t.LoadingOrders}</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="market-empty-orders">
              <i className="fa-solid fa-bag-shopping"></i>
              <h3>{t.NoOrdersYet}</h3>
              <p>{t.OrdersAppearHere}</p>
            </div>
          ) : (
            filteredOrders.map((item) => {
              const products = getProducts(item);
              const currentStatus = getStatusName(item.orderstatus);

              return (
                <div
                  className="market-order-card"
                  key={item.id}
                  onClick={() => navigate(`/orderstatus/${item.id}`)}
                >
                  <div className="market-order-images">
                    {products.slice(0, 3).map((product, index) => (
                      <img
                        key={product.id || index}
                        src={product.avatar}
                        alt={product.name || product.title}
                      />
                    ))}
                  </div>

                  <div className="market-order-info">
                    <p>
                      {t.OrderNumber}
                      {item.id}
                    </p>
                    <h3>{item.namecompany || t.Store}</h3>
                    <span>
                      {products.length} {t.ProductsCount}
                    </span>

                    <span>
                      {t.Date}:{" "}
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString("ru-RU")
                        : t.NotSpecified}
                    </span>

                    <strong>
                      {Number(
                        item.totalPrice ?? item.price ?? 0,
                      ).toLocaleString("ru-RU")}{" "}
                      {t.Som}
                    </strong>
                  </div>

                  <div
                    className={`market-order-status status-${
                      currentStatus === "Едет"
                        ? "moving"
                        : currentStatus === "Получено"
                          ? "done"
                          : "new"
                    }`}
                  >
                    {statusLabels[currentStatus] || currentStatus}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>

      <Bottomnav />
    </div>
  );
}

export default Myorders;
