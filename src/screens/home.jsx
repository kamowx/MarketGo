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
const COMPLAINTS_URL = "https://6b09a6496a4ecd58b007c788.mockapi.io/complaints";

function Home() {
  const navigate = useNavigate();

  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang] || translations.rus;
  const isEng = lang === "eng";

  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [selectedCity, setSelectedCity] = useState("");

  const [category, setCategory] = useState("Все");
  const [user, setUser] = useState(null);
  const [businesses, setBusinesses] = useState([]);

  const [products, setProducts] = useState([]);
  const [productPage, setProductPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMoreProducts, setHasMoreProducts] = useState(true);

  const PRODUCTS_PER_PAGE = 12;

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState([]);
  const [sellerUsers, setSellerUsers] = useState([]);
  const [favoritesStats, setFavoritesStats] = useState({});
  const [returnsStats, setReturnsStats] = useState({});
  const [myComments, setMyComments] = useState([]);
  const [myComplaints, setMyComplaints] = useState([]);
  const [showComments, setShowComments] = useState(false);
  const [showComplaints, setShowComplaints] = useState(false);
  const [showStorePublications, setShowStorePublications] = useState(false);
  const [currentTime, setCurrentTime] = useState(Date.now());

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

  const getMyActivity = async (currentUser) => {
    try {
      const [businessResponse, complaintsResponse, productsResponse] =
        await Promise.all([
          axios.get(BUSINESS_URL),
          axios.get(COMPLAINTS_URL),
          axios.get(PRODUCTS_URL),
        ]);

      const myIds = [currentUser.id, currentUser.uid]
        .filter(
          (value) => value !== undefined && value !== null && value !== "",
        )
        .map(String);

      const comments = [];

      businessResponse.data.forEach((business) => {
        if (!Array.isArray(business.review)) return;

        business.review.forEach((review, index) => {
          if (!review || typeof review !== "object") return;

          if (!myIds.includes(String(review.userId || review.uid || "")))
            return;

          comments.push({
            id: `${business.id}-${index}`,
            businessId: business.id,
            businessName: business.name || (isEng ? "Store" : "Магазин"),
            text: review.reviews || review.text || review.comment || "",
            status: review.status || (isEng ? "Published" : "Опубликован"),
            createdAt: review.createdAt || "",
          });
        });
      });

      setMyComments(comments);

      const reviewComplaints = complaintsResponse.data
        .filter(
          (complaint) =>
            myIds.includes(String(complaint.userId || "")) &&
            (complaint.type === "review" || complaint.targetType === "review"),
        )
        .map((complaint) => {
          const product = productsResponse.data.find(
            (item) => String(item.id) === String(complaint.productId),
          );

          const business = businessResponse.data.find(
            (item) => String(item.id) === String(complaint.businessId),
          );

          return {
            ...complaint,
            productName: product?.name || (isEng ? "Product" : "Товар"),
            businessName: business?.name || (isEng ? "Store" : "Магазин"),
            status:
              complaint.status || (isEng ? "Under review" : "На рассмотрении"),
          };
        });

      setMyComplaints(reviewComplaints);
    } catch (error) {
      console.error("GET MY ACTIVITY ERROR:", error);
    }
  };

  const loadMoreProducts = () => {
    if (loading || loadingMore || !hasMoreProducts) return;

    getProducts(productPage + 1);
  };

  const getProducts = async (page = 1) => {
    try {
      if (page === 1) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      const [productsResponse, usersResponse, businessResponse] =
        await Promise.all([
          axios.get(PRODUCTS_URL, {
            params: {
              page: page,
              limit: PRODUCTS_PER_PAGE,
            },
          }),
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

      if (page === 1) {
        setProducts(checkedProducts);
      } else {
        setProducts((prev) => {
          const existingIds = new Set(prev.map((item) => String(item.id)));

          const newProducts = checkedProducts.filter(
            (item) => !existingIds.has(String(item.id)),
          );

          return [...prev, ...newProducts];
        });
      }

      setSellerUsers(usersResponse.data);
      setBusinesses(businessResponse.data);

      setProductPage(page);

      setHasMoreProducts(productsResponse.data.length === PRODUCTS_PER_PAGE);
    } catch (error) {
      console.error("GET PRODUCTS ERROR:", error);

      alert(isEng ? "Failed to load products" : "Не удалось загрузить товары");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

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

  const getProductCityValue = (product) => {
    const productCity = String(product.fillial || "").trim();

    if (productCity) {
      return productCity;
    }

    return String(
      sellerUsers.find((item) => String(item.id) === String(product.userId))
        ?.city || "",
    ).trim();
  };

  const getProductCity = (product) => {
    const city = getProductCityValue(product);

    if (isEng) {
      if (city === "Бишкек") return "Bishkek";
      if (city === "Ош") return "Osh";
      if (city === "Манас") return "Manas";
    }

    return city;
  };

  const filteredProducts = products
    .filter((item) => {
      const matchesStatus = item.status === "Подтвержден";

      const matchesCategory = category === "Все" || item.category === category;

      const matchesSearch = (item.name || "")
        .toLowerCase()
        .includes(search.toLowerCase());

      const price = Number(item.price || 0);

      const matchesMinPrice = minPrice === "" || price >= Number(minPrice);

      const matchesMaxPrice = maxPrice === "" || price <= Number(maxPrice);

      const productCity = getProductCityValue(item);

      const matchesCity =
        selectedCity === "" ||
        productCity.toLowerCase() === selectedCity.toLowerCase();

      return (
        matchesStatus &&
        matchesCategory &&
        matchesSearch &&
        matchesMinPrice &&
        matchesMaxPrice &&
        matchesCity
      );
    })
    .sort((a, b) => Number(b.views || 0) - Number(a.views || 0));

  const promotedProducts = products.filter(
    (item) =>
      item.status === "Подтвержден" &&
      (item.promote === true || item.promote === "true") &&
      item.promotefinishdate &&
      new Date(item.promotefinishdate) > new Date(),
  );

  const popularBusinesses = [...businesses]
    .filter((business) => business.status !== "Заблокирован")
    .sort((a, b) => Number(b.views || 0) - Number(a.views || 0))
    .slice(0, 3);

  const subscribedPublications = businesses.filter((business) => {
    const subscriptions = Array.isArray(user?.subscriptions)
      ? user.subscriptions
      : [];

    const subscription = subscriptions.find((item) => {
      const storeId =
        typeof item === "object" && item !== null ? item.storeId : item;

      return String(storeId) === String(business.id);
    });

    if (!subscription || typeof subscription !== "object") {
      return false;
    }

    const subscribedAt = new Date(subscription.subscribedAt).getTime();

    if (!Number.isFinite(subscribedAt)) {
      return false;
    }

    const passed24Hours = currentTime - subscribedAt >= 24 * 60 * 60 * 1000;

    return (
      passed24Hours &&
      business.status !== "Заблокирован" &&
      (String(business.publicationphoto || "").trim() ||
        String(business.publicationtext || "").trim() ||
        String(business.namepromo || "").trim())
    );
  });

  const copyPromo = async (promo) => {
    try {
      await navigator.clipboard.writeText(String(promo));
      alert(isEng ? "Promo code copied!" : "Промокод скопирован!");
    } catch (error) {
      console.error("COPY PROMO ERROR:", error);
      alert(
        isEng ? "Failed to copy promo code" : "Не удалось скопировать промокод",
      );
    }
  };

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
      getMyActivity(currentUser);

      if (currentUser.role === "admin") {
        navigate("/");
        return;
      }

      getFavorites(uid);
    } catch (error) {
      console.error("GET USER ERROR:", error);
    }
  };

  const getFavorites = async (uid) => {
    try {
      const response = await axios.get(FAVORITES_URL);

      setFavorites(
        response.data.filter((item) => String(item.fuid) === String(uid)),
      );
    } catch (error) {
      console.error("GET FAVORITES ERROR:", error);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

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

        <div className="market-header-activity">
          <button
            type="button"
            onClick={() => setShowStorePublications(true)}
            title={
              isEng
                ? "Subscribed stores' publications"
                : "Публикации подписанных магазинов"
            }
          >
            <i className="fa-solid fa-bell"></i>
            {subscribedPublications.length > 0 && (
              <span>{subscribedPublications.length}</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowComments(true)}
            title={isEng ? "My comments" : "Мои комментарии"}
          >
            <i className="fa-solid fa-comments"></i>
            {myComments.length > 0 && <span>{myComments.length}</span>}
          </button>

          <button
            type="button"
            onClick={() => setShowComplaints(true)}
            title={isEng ? "My reports" : "Мои жалобы"}
          >
            <i className="fa-solid fa-flag"></i>
            {myComplaints.length > 0 && <span>{myComplaints.length}</span>}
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

        <div className="market-ad-carousel">
          <div className="market-ad-track">
            {popularBusinesses.map((business, index) => (
              <div
                className={`market-ad-slide ${
                  index === 0
                    ? "market-ad-slide-red"
                    : index === 1
                      ? "market-ad-slide-black"
                      : "market-ad-slide-white"
                }`}
                key={business.id}
              >
                <div className="market-ad-content">
                  <span className="market-ad-label">
                    MARKETGO • ПОПУЛЯРНЫЙ МАГАЗИН
                  </span>

                  <h2>
                    {business.name || "МАГАЗИН"}
                    <span>.</span>
                  </h2>

                  <p>
                    {business.category ||
                      "Открой свой новый стиль вместе с MarketGo"}
                  </p>

                  <button onClick={() => navigate(`/storeinfo/${business.id}`)}>
                    ОТКРЫТЬ МАГАЗИН ↗
                  </button>
                </div>

                <div className="market-ad-icon">
                  <img src={business.avatar} alt={business.name} />
                </div>
              </div>
            ))}
          </div>

          {popularBusinesses.length > 1 && (
            <>
              <button
                className="market-ad-arrow market-ad-prev"
                onClick={(e) => {
                  const carousel = e.currentTarget.parentElement;
                  const track = carousel.querySelector(".market-ad-track");

                  track.scrollBy({
                    left: -track.clientWidth,
                    behavior: "smooth",
                  });
                }}
              >
                <i className="fa-solid fa-chevron-left"></i>
              </button>

              <button
                className="market-ad-arrow market-ad-next"
                onClick={(e) => {
                  const carousel = e.currentTarget.parentElement;
                  const track = carousel.querySelector(".market-ad-track");

                  track.scrollBy({
                    left: track.clientWidth,
                    behavior: "smooth",
                  });
                }}
              >
                <i className="fa-solid fa-chevron-right"></i>
              </button>
            </>
          )}

          <div className="market-ad-dots">
            {popularBusinesses.map((business, index) => (
              <button
                key={business.id}
                onClick={(e) => {
                  const carousel = e.currentTarget.parentElement.parentElement;
                  const track = carousel.querySelector(".market-ad-track");

                  track.scrollTo({
                    left: track.clientWidth * index,
                    behavior: "smooth",
                  });
                }}
              ></button>
            ))}
          </div>

          <span className="market-ad-tag"></span>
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

        <div className="market-price-filter">
          <label>
            {isEng ? "Minimum price" : "Минимальная цена"}: {minPrice || 0}{" "}
            {isEng ? "KGS" : "сом"}
          </label>

          <input
            type="range"
            min="0"
            max="50000"
            step="100"
            value={minPrice || 0}
            onChange={(e) => setMinPrice(e.target.value)}
          />

          <br />

          <label>
            {isEng ? "Maximum price" : "Максимальная цена"}: {maxPrice || 50000}{" "}
            {isEng ? "KGS" : "сом"}
          </label>

          <input
            type="range"
            min="0"
            max="50000"
            step="100"
            value={maxPrice || 50000}
            onChange={(e) => setMaxPrice(e.target.value)}
          />
        </div>

        <div className="market-city-filter">
          <button
            type="button"
            className={selectedCity === "" ? "active" : ""}
            onClick={() => setSelectedCity("")}
          >
            {isEng ? "All" : "Все"}
          </button>

          <button
            type="button"
            className={selectedCity === "Бишкек" ? "active" : ""}
            onClick={() =>
              setSelectedCity(selectedCity === "Бишкек" ? "" : "Бишкек")
            }
          >
            {isEng ? "Bishkek" : "Бишкек"}
          </button>

          <button
            type="button"
            className={selectedCity === "Ош" ? "active" : ""}
            onClick={() => setSelectedCity(selectedCity === "Ош" ? "" : "Ош")}
          >
            {isEng ? "Osh" : "Ош"}
          </button>

          <button
            type="button"
            className={selectedCity === "Манас" ? "active" : ""}
            onClick={() =>
              setSelectedCity(selectedCity === "Манас" ? "" : "Манас")
            }
          >
            {isEng ? "Manas" : "Манас"}
          </button>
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

        {!loading && promotedProducts.length > 0 && (
          <>
            <div className="market-section-title">
              <div>
                <p>{t.Advertisement}</p>
                <h2>{t.PromotedProducts}</h2>
              </div>

              <span>
                {promotedProducts.length} {t.ProductsCount}
              </span>
            </div>

            <div className="market-products">
              {promotedProducts.map((item) => {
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
                        {t.Categories?.[item.category] || item.category} ·{" "}
                        <b>({buisness?.rating || "Новый"})</b>
                      </p>

                      <h3>{item.namecompany}</h3>

                      <strong>
                        {Number(item.discount) > 0 && (
                          <del>
                            {Number(
                              item.originalPrice ?? item.price,
                            ).toLocaleString("ru-RU")}{" "}
                            {isEng ? "KGS" : "сом"}
                          </del>
                        )}{" "}
                        {Number(item.price).toLocaleString("ru-RU")}{" "}
                        {isEng ? "KGS" : "сом"}
                      </strong>

                      <br />

                      <small>
                        <b>{item.weight}кг</b> {getProductCity(item)}
                      </small>
                      <br />

                      {Number(item.quantity) < 6 && (
                        <small style={{ color: "red", fontWeight: "bold" }}>
                          {isEng ? "Low stock" : "Осталось мало"}
                        </small>
                      )}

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

        <div className="market-section-title">
          <div>
            <p>{t.OurCollection}</p>
            <h2>{t.PopularProducts}</h2>
          </div>

          <span>
            {filteredProducts.length} {t.ProductsCount}
          </span>
        </div>

        {loading ? (
          <p>{t.LoadingProducts}...</p>
        ) : (
          <div className="market-products">
            {filteredProducts.map((item) => {
              const isFavorite = favorites.some(
                (favorite) => String(favorite.productId) === String(item.id),
              );

              const buisness = businesses.find(
                (business) => String(business.userId) === String(item.userId),
              );

              return (
                <div className="market-product-card" key={item.id}>
                  <div className="market-product-image">
                    <img src={item.avatar} alt={item.name} />

                    <button
                      className={`market-favorite-button ${isFavorite ? "favorite-active" : ""}`}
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
                          {t.ImportantNote}
                        </summary>
                        {t.BlockedProduct} осторожны
                      </details>
                    </small>
                  )}

                  {buisness?.status === "Заблокирован" && (
                    <small className="text-com">
                      <details>
                        <summary style={{ color: "red" }}>
                          {t.ImportantNote}
                        </summary>

                        {t.BlockedStore}
                      </details>
                    </small>
                  )}

                  <div className="market-product-info storeinfo-product-text">
                    <p>
                      {t.Categories?.[item.category] || item.category} ·{" "}
                      <b>({buisness?.rating || t.New})</b>{" "}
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
                          {isEng ? "KGS" : "сом"}
                        </del>
                      )}{" "}
                      <strong>
                        {Number(item.price).toLocaleString("ru-RU")}{" "}
                        {isEng ? "KGS" : "сом"}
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
                        <small>{item.weight}кг</small>
                      </b>{" "}
                      {getProductCity(item)}
                    </small>

                    {Number(item.quantity) < 6 && (
                      <small style={{ color: "red", fontWeight: "bold" }}>
                        <br />
                        {isEng ? "Low stock" : "Осталось мало"}
                      </small>
                    )}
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

        {!loading && hasMoreProducts && (
          <div className="market-load-more">
            <button
              type="button"
              onClick={loadMoreProducts}
              disabled={loadingMore}
            >
              {loadingMore ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin"></i>
                  {isEng ? "Loading..." : "Загрузка..."}
                </>
              ) : (
                <>
                  {isEng ? "Show more" : "Показать ещё"}
                  <i className="fa-solid fa-chevron-down"></i>
                </>
              )}
            </button>

            <small>
              {isEng ? "Loaded" : "Загружено"}: {products.length}{" "}
              {isEng ? "products" : "товаров"}
            </small>
          </div>
        )}

        {!loading && filteredProducts.length === 0 && (
          <div className="seller-empty">
            <i className="fa-solid fa-box-open"></i>
            <h3>{t.ProductNotFound}</h3>
            <p>{t.TryAnotherSearch}</p>
          </div>
        )}

        {showComments && (
          <div
            className="market-activity-overlay"
            onClick={() => setShowComments(false)}
          >
            <div
              className="market-activity-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="market-activity-modal-header">
                <h2>
                  {isEng ? "My comments" : "Мои комментарии"} (
                  {myComments.length})
                </h2>

                <button
                  type="button"
                  aria-label={isEng ? "Close" : "Закрыть"}
                  onClick={() => setShowComments(false)}
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>

              {myComments.length === 0 ? (
                <p className="market-activity-empty">
                  {isEng
                    ? "You haven't written any comments yet."
                    : "Вы пока не оставляли комментарии."}
                </p>
              ) : (
                <div className="market-my-activity-list">
                  {myComments.map((comment) => (
                    <div className="market-my-activity-card" key={comment.id}>
                      <strong>{comment.businessName}</strong>
                      <p>{comment.text}</p>

                      <small>
                        {isEng ? "Store ID" : "ID магазина"}:{" "}
                        {comment.businessId}
                      </small>

                      <div className="market-my-activity-status">
                        <span>
                          {isEng ? "Review status:" : "Статус отзыва:"}
                        </span>

                        <b
                          className={
                            comment.status === "Пожалован"
                              ? "reported"
                              : "published"
                          }
                        >
                          {comment.status === "Пожалован"
                            ? isEng
                              ? "Reported"
                              : "Пожалован"
                            : isEng
                              ? "Published"
                              : "Опубликован"}
                        </b>
                      </div>

                      {comment.createdAt && (
                        <small>
                          {new Date(comment.createdAt).toLocaleString(
                            isEng ? "en-US" : "ru-RU",
                          )}
                        </small>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {showStorePublications && (
          <div
            className="market-activity-overlay store-publications-overlay"
            onClick={() => setShowStorePublications(false)}
          >
            <div
              className="market-activity-modal store-publications-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="market-activity-modal-header">
                <h2>
                  {isEng ? "Store publications" : "Публикации магазинов"} (
                  {subscribedPublications.length})
                </h2>
                <button
                  type="button"
                  aria-label={isEng ? "Close" : "Закрыть"}
                  onClick={() => setShowStorePublications(false)}
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>

              {subscribedPublications.length === 0 ? (
                <p className="market-activity-empty">
                  {isEng
                    ? "The stores you follow have no publications yet."
                    : "У магазинов, на которые ты подписан, пока нет публикаций."}
                </p>
              ) : (
                <div className="store-publications-list">
                  {subscribedPublications.map((business) => (
                    <article
                      className="store-publication-card"
                      key={business.id}
                    >
                      {business.publicationphoto ? (
                        <div
                          className="store-publication-banner"
                          style={{
                            backgroundImage: `url("${String(business.publicationphoto).replace(/"/g, "%22")}")`,
                          }}
                        >
                          {business.publicationtext && (
                            <div className="store-publication-banner-text">
                              {business.publicationtext}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="store-publication-text-only">
                          {business.publicationtext}
                        </div>
                      )}

                      {business.namepromo && (
                        <div className="store-publication-promo">
                          <p>{isEng ? "PROMO CODE" : "ПРОМОКОД"}</p>

                          <div className="store-publication-promo-code">
                            <strong>{business.namepromo}</strong>

                            <button
                              type="button"
                              onClick={() => copyPromo(business.namepromo)}
                            >
                              <i className="fa-regular fa-copy"></i>
                              {isEng ? "Copy code" : "Скопировать"}
                            </button>
                          </div>

                          {Number(business.salepromo) > 0 && (
                            <div className="store-publication-promo-sale">
                              <strong>-{business.salepromo}%</strong>
                              <span>{isEng ? "Discount" : "Скидка"}</span>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="store-publication-footer">
                        <div className="store-publication-store-name">
                          {business.avatar && (
                            <img
                              src={business.avatar}
                              alt={business.name || "Store"}
                            />
                          )}
                          <strong>
                            {business.name || (isEng ? "Store" : "Магазин")}
                          </strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(`/storeinfo/${business.id}`)}
                        >
                          {isEng ? "Go to store" : "Перейти в магазин"}
                          <i className="fa-solid fa-arrow-right"></i>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {showComplaints && (
          <div
            className="market-activity-overlay"
            onClick={() => setShowComplaints(false)}
          >
            <div
              className="market-activity-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="market-activity-modal-header">
                <h2>
                  {isEng ? "My review reports" : "Мои жалобы на отзывы"} (
                  {myComplaints.length})
                </h2>

                <button
                  type="button"
                  aria-label={isEng ? "Close" : "Закрыть"}
                  onClick={() => setShowComplaints(false)}
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>

              {myComplaints.length === 0 ? (
                <p className="market-activity-empty">
                  {isEng
                    ? "You haven't reported any reviews yet."
                    : "Вы пока не жаловались на отзывы."}
                </p>
              ) : (
                <div className="market-my-activity-list">
                  {myComplaints.map((complaint) => (
                    <div className="market-my-activity-card" key={complaint.id}>
                      <strong>
                        {isEng ? "Reason:" : "Причина жалобы:"}{" "}
                        {complaint.reason}
                      </strong>

                      <p>
                        {isEng ? "Reported review:" : "Текст отзыва:"}{" "}
                        {complaint.reviewText || "—"}
                      </p>

                      <p>
                        {isEng ? "Review author:" : "Автор отзыва:"}{" "}
                        {complaint.reviewAuthor ||
                          (isEng ? "Buyer" : "Покупатель")}
                      </p>

                      <p>
                        {isEng ? "Store:" : "Магазин:"} {complaint.businessName}
                      </p>

                      <p>
                        {isEng ? "Product:" : "Товар:"} {complaint.productName}
                      </p>

                      <small>
                        {isEng ? "Store ID:" : "ID магазина:"}{" "}
                        {complaint.businessId || "—"}
                      </small>

                      <small>
                        {isEng ? "Product ID:" : "ID товара:"}{" "}
                        {complaint.productId || "—"}
                      </small>

                      <div className="market-my-activity-status">
                        <span>
                          {isEng ? "Report status:" : "Статус жалобы:"}
                        </span>

                        <b
                          className={
                            complaint.status === "Рассмотрено"
                              ? "published"
                              : "pending"
                          }
                        >
                          {complaint.status === "Рассмотрено"
                            ? isEng
                              ? "Reviewed"
                              : "Рассмотрено"
                            : isEng
                              ? "Under review"
                              : "На рассмотрении"}
                        </b>
                      </div>

                      {complaint.createdAt && (
                        <small>
                          {new Date(complaint.createdAt).toLocaleString(
                            isEng ? "en-US" : "ru-RU",
                          )}
                        </small>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <Bottomnav />
    </div>
  );
}

export default Home;
