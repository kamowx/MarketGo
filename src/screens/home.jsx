import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import Bottomnav from "../components/bottomnav";
import axios from "axios";
import { translations } from "../language/HomeLanguage";

const USERS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/users";
const BUSINESS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/buisness";
const PRODUCTS_URL = "https://6af02a41b9925b27ce173abb.mockapi.io/products";
const FAVORITES_URL =
  "https://6ad252f566cd28aed82de514.mockapi.io/favoritesmerketgo";
const ORDERS_URL = "https://6af02a41b9925b27ce173abb.mockapi.io/orders";

function Home() {
  const navigate = useNavigate();

  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang];

  const [category, setCategory] = useState("Все");
  const [user, setUser] = useState(null);
  const [businesses, setBusinesses] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState([]);
  const [sellerUsers, setSellerUsers] = useState([]);
  const [favoritesStats, setFavoritesStats] = useState({});
  const [returnsStats, setReturnsStats] = useState({});

  // СТАТИСТИКА ИЗБРАННОГО
  const getFavoritesStats = async () => {
    try {
      const response = await axios.get(FAVORITES_URL);

      const stats = {};

      response.data.forEach((item) => {
        const productId = String(item.productId);

        stats[productId] = (stats[productId] || 0) + 1;
      });

      setFavoritesStats(stats);
    } catch (error) {
      console.error("GET FAVORITES STATS ERROR:", error);
    }
  };

  // СТАТИСТИКА ВОЗВРАТОВ
  const getReturnsStats = async () => {
    try {
      const response = await axios.get(ORDERS_URL);

      const stats = {};

      response.data.forEach((order) => {
        const status = String(order.orderstatus || "").toLowerCase();
        const returnStatus = String(order.returnStatus || "").toLowerCase();

        const isRejected =
          status.includes("отклон") || returnStatus.includes("отклон");

        if (isRejected) return;

        const isReturn =
          returnStatus !== "" ||
          status.includes("возврат") ||
          order.returnPaymentStatus === "paid";

        if (!isReturn) return;

        if (Array.isArray(order.products)) {
          order.products.forEach((product) => {
            const productId = String(product.id || product.productId || "");

            if (!productId) return;

            stats[productId] = (stats[productId] || 0) + 1;
          });
        } else if (Array.isArray(order.storeOrders)) {
          order.storeOrders.forEach((storeOrder) => {
            if (Array.isArray(storeOrder.products)) {
              storeOrder.products.forEach((product) => {
                const productId = String(product.id || product.productId || "");

                if (!productId) return;

                stats[productId] = (stats[productId] || 0) + 1;
              });
            } else {
              const productId = String(
                storeOrder.productId || order.productId || "",
              );

              if (!productId) return;

              stats[productId] = (stats[productId] || 0) + 1;
            }
          });
        } else {
          const productId = String(order.productId || "");

          if (!productId) return;

          stats[productId] = (stats[productId] || 0) + 1;
        }
      });

      setReturnsStats(stats);
    } catch (error) {
      console.error("GET RETURNS STATS ERROR:", error);
    }
  };

  // ПОЛУЧАЕМ ТОВАРЫ
  const getProducts = async () => {
    try {
      const [productsResponse, usersResponse, businessResponse] =
        await Promise.all([
          axios.get(PRODUCTS_URL),
          axios.get(USERS_URL),
          axios.get(BUSINESS_URL),
        ]);

      const now = new Date();

      const checkedProducts = await Promise.all(
        productsResponse.data.map(async (item) => {
          if (
            (item.promote === true || item.promote === "true") &&
            item.promotefinishdate &&
            new Date(item.promotefinishdate) <= now
          ) {
            try {
              const response = await axios.put(`${PRODUCTS_URL}/${item.id}`, {
                ...item,
                promote: false,
              });

              return response.data;
            } catch (error) {
              console.error("Ошибка завершения продвижения:", error);
              return item;
            }
          }

          return item;
        }),
      );

      setProducts(checkedProducts);
      setSellerUsers(usersResponse.data);
      setBusinesses(businessResponse.data);
    } catch (error) {
      console.error("GET PRODUCTS ERROR:", error);
      alert("Не удалось загрузить товары");
    } finally {
      setLoading(false);
    }
  };

  // ИЗБРАННОЕ ПОЛЬЗОВАТЕЛЯ
  const getFavorites = async (uid) => {
    try {
      const response = await axios.get(FAVORITES_URL);

      const userFavorites = response.data.filter(
        (item) => String(item.fuid) === String(uid),
      );

      setFavorites(userFavorites);
    } catch (error) {
      console.error("GET FAVORITES ERROR:", error);
    }
  };

  // ДОБАВИТЬ ИЛИ УДАЛИТЬ ИЗБРАННОЕ
  const toggleFavorite = async (product) => {
    const uid = String(localStorage.getItem("uid") || "").replaceAll('"', "");

    if (!uid) {
      navigate("/");
      return;
    }

    const existingFavorite = favorites.find(
      (item) => String(item.productId) === String(product.id),
    );

    try {
      if (existingFavorite) {
        await axios.delete(`${FAVORITES_URL}/${existingFavorite.id}`);

        setFavorites((prev) =>
          prev.filter((item) => String(item.productId) !== String(product.id)),
        );
      } else {
        const response = await axios.post(FAVORITES_URL, {
          createdAt: new Date().toISOString(),
          fuid: uid,
          productId: String(product.id),
        });

        setFavorites((prev) => [...prev, response.data]);
      }

      getFavoritesStats();
    } catch (error) {
      console.error("TOGGLE FAVORITE ERROR:", error);
      alert("Не удалось изменить избранное");
    }
  };

  // ФИЛЬТРАЦИЯ ТОВАРОВ
  const filteredProducts = products
    .filter((item) => {
      const matchesStatus = item.status === "Подтвержден";

      const matchesCategory = category === "Все" || item.category === category;

      const matchesSearch = (item.name || "")
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesStatus && matchesCategory && matchesSearch;
    })
    .sort((a, b) => Number(b.views || 0) - Number(a.views || 0));

  // ПРОДВИГАЕМЫЕ ТОВАРЫ
  const promotedProducts = products.filter(
    (item) =>
      item.status === "Подтвержден" &&
      (item.promote === true || item.promote === "true") &&
      item.promotefinishdate &&
      new Date(item.promotefinishdate) > new Date(),
  );

  //  ПОЛЬЗОВАТЕЛЯ
  const getUser = async () => {
    const uid = String(localStorage.getItem("uid") || "").replaceAll('"', "");

    if (!uid) {
      navigate("/");
      return;
    }

    try {
      const response = await axios.get(USERS_URL);

      const currentUser = response.data.find(
        (item) => String(item.uid) === uid,
      );

      if (!currentUser) {
        console.error("Пользователь с таким uid не найден в MockAPI");
        return;
      }

      setUser(currentUser);

      if (currentUser.role === "admin") {
        navigate("/");
        return;
      }

      getFavorites(uid);
    } catch (error) {
      console.error("GET USER ERROR:", error);
    }
  };

  useEffect(() => {
    getUser();
    getProducts();
    getFavoritesStats();
    getReturnsStats();
  }, []);

  return (
    <div className="market-page">
      <header className="market-header">
        <Link to="/home" className="market-logo">
          MarketGo<span>.</span>
        </Link>
        <div className="language-buttons">
          <button
            className={
              (localStorage.getItem("language") || "rus") === "rus"
                ? "active"
                : ""
            }
            onClick={() => {
              localStorage.setItem("language", "rus");
              window.location.reload();
            }}
          >
            🇷🇺 Русский
          </button>

          <button
            className={
              localStorage.getItem("language") === "eng" ? "active" : ""
            }
            onClick={() => {
              localStorage.setItem("language", "eng");
              window.location.reload();
            }}
          >
            🇬🇧 English
          </button>
        </div>
        <Link to="/profile" className="market-profile">
          {user ? (
            user.avatar ? (
              <img
                className="market-profile"
                src={user.avatar}
                alt="Фото профиля"
              />
            ) : (
              <i className="fa-solid fa-user"></i>
            )
          ) : (
            <i className="fa-solid fa-user"></i>
          )}
        </Link>
      </header>

      <main className="market-container">
        <div className="market-welcome">
          <div>
            <p>{t.Hello}</p>
            <h1>{t.Theme}</h1>
          </div>
        </div>

        <div className="market-search">
          <i className="fa-solid fa-magnifying-glass"></i>
          <input
            type="text"
            placeholder={t.SearchProduct}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="market-categories">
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

        {/* ПРОДВИГАЕМЫЕ ТОВАРЫ */}
        {!loading && promotedProducts.length > 0 && (
          <>
            <div className="market-section-title">
              <div>
                <p>{t.Advertisement}</p>
                <h2>{t.PromotedProducts}</h2>
              </div>

              <span>{promotedProducts.length} товаров</span>
            </div>

            <div className="market-products">
              {promotedProducts.map((item) => {
                const seller = sellerUsers.find(
                  (user) => String(user.id) === String(item.userId),
                );

                const buisness = businesses.find(
                  (business) => String(business.userId) === String(item.userId),
                );

                return (
                  <div
                    className="market-product-card promoted-product-card"
                    key={item.id}
                    style={{
                      border: `2px solid ${item.promotecolor || "#ff0000"}`,
                    }}
                  >
                    <div className="market-product-image">
                      <img src={item.avatar} alt={item.name} />

                      <span className="promoted-label">
                        <i className="fa-solid fa-bullhorn"></i> Vip
                      </span>
                    </div>

                    <div className="market-product-info storeinfo-product-text">
                      <p>
                        {item.category} · <b>({buisness?.rating || "Новый"})</b>
                      </p>

                      <h3>{item.namecompany}</h3>

                      <strong>
                        {Number(item.discount) > 0 && (
                          <del>
                            {Number(
                              item.originalPrice ?? item.price,
                            ).toLocaleString("ru-RU")}{" "}
                            сом
                          </del>
                        )}{" "}
                        {Number(item.price).toLocaleString("ru-RU")} сом
                      </strong>

                      <br />

                      <small>
                        <b>{item.weight}кг</b>{" "}
                        <small>{seller?.city || t.CityNotSpecified}</small>
                      </small>

                      <br />

                      <button onClick={() => navigate(`/product/${item.id}`)}>
                        Посмотреть товар
                        <i className="fa-solid fa-arrow-right"></i>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ОБЫЧНЫЕ ТОВАРЫ */}
        <div className="market-section-title">
          <div>
            <p> {t.OurCollection}</p>
            <h2> {t.PopularProducts}</h2>
          </div>

          <span>{filteredProducts.length} товаров</span>
        </div>

        {loading ? (
          <p> {t.LoadingProducts}...</p>
        ) : (
          <div className="market-products">
            {filteredProducts.map((item) => {
              const isFavorite = favorites.some(
                (favorite) => String(favorite.productId) === String(item.id),
              );

              const seller = sellerUsers.find(
                (user) => String(user.id) === String(item.userId),
              );

              const buisness = businesses.find(
                (business) => String(business.userId) === String(item.userId),
              );

              return (
                <div className="market-product-card" key={item.id}>
                  <div className="market-product-image">
                    <img src={item.avatar} alt={item.name} />

                    <button
                      className={`market-favorite-button ${
                        isFavorite ? "favorite-active" : ""
                      }`}
                      onClick={() => toggleFavorite(item)}
                    >
                      <i
                        className={
                          isFavorite
                            ? "fa-solid fa-heart"
                            : "fa-regular fa-heart"
                        }
                      ></i>
                    </button>
                  </div>

                  {item.status === "Заблокирован" && (
                    <small className="text-com">
                      <details>
                        <summary style={{ color: "red" }}>
                          Важное примечание
                        </summary>
                        Этот товар заблокирован, его нельзя получить. Будьте
                        осторожны
                      </details>
                    </small>
                  )}

                  {buisness?.status === "Заблокирован" && (
                    <small className="text-com">
                      <details>
                        <summary style={{ color: "red" }}>
                          Важное примечание
                        </summary>
                        Этот магазин заблокирован, его нельзя заказывать. Будьте
                        осторожны.
                      </details>
                    </small>
                  )}

                  <div className="market-product-info storeinfo-product-text">
                    <p>
                      {item.category} · <b>({buisness?.rating || "Новый"})</b>{" "}
                      <small className="views">
                        {item.views || 0}
                        <i className="fa-solid fa-eye"></i>
                      </small>
                      <small className="product-favorites-count">
                        {favoritesStats[String(item.id)] || 0}
                        <i className="fa-solid fa-heart"></i>
                      </small>
                      <small className="product-returns-count">
                        {returnsStats[String(item.id)] || 0}
                        <i className="fa-solid fa-rotate-left"></i>
                      </small>
                      <br />
                    </p>

                    <h3>{item.namecompany}</h3>

                    <strong>
                      {Number(item.discount) > 0 && (
                        <del>
                          {Number(
                            item.originalPrice ?? item.price,
                          ).toLocaleString("ru-RU")}{" "}
                          сом
                        </del>
                      )}{" "}
                      <strong>
                        {Number(item.price).toLocaleString("ru-RU")} сом
                      </strong>
                      {Number(item.discount) > 0 && (
                        <span className="seller-product-discount">
                          -{item.discount}%
                        </span>
                      )}
                    </strong>

                    <br />

                    <small>
                      <b>
                        {" "}
                        <small>{item.weight}кг</small>{" "}
                      </b>

                      <small>{seller?.city || t.CityNotSpecified}</small>
                    </small>

                    <br />

                    <button onClick={() => navigate(`/product/${item.id}`)}>
                      {t.ViewProduct}
                      <i className="fa-solid fa-arrow-right"></i>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!loading && filteredProducts.length === 0 && (
          <div className="seller-empty">
            <i className="fa-solid fa-box-open"></i>
            <h3>{t.ProductNotFound}</h3>
            <p>Попробуйте выбрать другую категорию или изменить поиск</p>
          </div>
        )}
      </main>

      <Bottomnav />
    </div>
  );
}

export default Home;
