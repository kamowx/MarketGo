import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { translations } from "../language/ProductLanguage";
import axios from "axios";

const USERS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/users";
const PRODUCTS_URL = "https://6af02a41b9925b27ce173abb.mockapi.io/products";
const BUSINESS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/buisness";
const ORDERS_URL = "https://6af02a41b9925b27ce173abb.mockapi.io/orders";
const COMPLAINTS_URL = "https://6b09a6496a4ecd58b007c788.mockapi.io/complaints";

function Product() {
  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang] || translations.rus;

  // ПЕРЕВОД КАТЕГОРИЙ
  const translateCategory = (category) => {
    if (lang === "rus") return category;

    const categories = {
      "Мужская одежда": "Men's clothing",
      "Женская одежда": "Women's clothing",
      "Детская одежда": "Children's clothing",
      "Мужская обувь": "Men's shoes",
      "Женская обувь": "Women's shoes",
      "Детская обувь": "Children's shoes",
      Обувь: "Shoes",
      Одежда: "Clothing",
      Аксессуары: "Accessories",
    };

    return categories[category] || category;
  };

  // ПЕРЕВОД ЦВЕТОВ
  const translateColor = (color) => {
    if (lang === "rus") return color;

    const colors = {
      Чёрный: "Black",
      Черный: "Black",
      Белый: "White",
      Коричневый: "Brown",
      Красный: "Red",
      Серый: "Gray",
      Синий: "Blue",
      Зелёный: "Green",
      Зеленый: "Green",
      Жёлтый: "Yellow",
      Желтый: "Yellow",
      Розовый: "Pink",
      Оранжевый: "Orange",
      Фиолетовый: "Purple",
      Голубой: "Light blue",
      Бежевый: "Beige",
    };

    return colors[color] || color;
  };

  const navigate = useNavigate();
  const { id } = useParams();

  const [loading, setLoading] = useState(true);

  const [otherBranchProducts, setOtherBranchProducts] = useState([]);

  const [starVal, setStarVal] = useState("-1");
  const [reviewText, setReviewText] = useState("");

  const [product, setProduct] = useState(null);
  const [user, setUser] = useState(null);
  const [business, setBusiness] = useState(null);
  const [similarProducts, setSimilarProducts] = useState([]);

  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [showReviews, setShowReviews] = useState(false);

  // Жалобы на товары
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [complaintReason, setComplaintReason] = useState("");
  const [customComplaintReason, setCustomComplaintReason] = useState("");
  const [sendingComplaint, setSendingComplaint] = useState(false);

  const complaintReasons = [
    "Мошенничество",
    "Обман о товаре",
    "Игнорирование заказа в ожидании",
    "Свой вариант",
  ];

  const [cartCount, setCartCount] = useState(0);

  const getCartCount = (currentBusinessId = business?.id) => {
    if (!currentBusinessId) {
      setCartCount(0);
      return;
    }

    try {
      const cartKey = `cart_${currentBusinessId}`;
      const cart = JSON.parse(localStorage.getItem(cartKey) || "[]");

      const count = cart.reduce(
        (sum, item) => sum + Number(item.quantity || 1),
        0,
      );

      setCartCount(count);
    } catch (error) {
      setCartCount(0);
    }
  };

  // Получение товара
  const getProduct = async () => {
    try {
      const uid = localStorage.getItem("uid")?.replaceAll('"', "");

      if (!uid) {
        navigate("/");
        return;
      }

      const productResponse = await axios.get(`${PRODUCTS_URL}/${id}`);

      setProduct(productResponse.data);

      const allProductsResponse = await axios.get(PRODUCTS_URL);

      const currentProduct = productResponse.data;

      const similar = allProductsResponse.data.filter(
        (item) =>
          String(item.id) !== String(currentProduct.id) &&
          String(item.category).trim().toLowerCase() ===
            String(currentProduct.category).trim().toLowerCase(),
      );

      setSimilarProducts(similar);

      const currentProductName = String(currentProduct.name || "")
        .trim()
        .toLowerCase();

      const currentProductImage = String(
        currentProduct.avatar || currentProduct.images?.[0] || "",
      ).trim();

      const otherBranches = allProductsResponse.data.filter((item) => {
        const itemName = String(item.name || "")
          .trim()
          .toLowerCase();

        const itemImage = String(item.avatar || item.images?.[0] || "").trim();

        const itemQuantity = Number(item.quantity || 0);

        return (
          String(item.id) !== String(currentProduct.id) &&
          String(item.userId) === String(currentProduct.userId) &&
          itemName === currentProductName &&
          itemImage === currentProductImage &&
          String(item.fillial || "").trim() !==
            String(currentProduct.fillial || "").trim() &&
          String(item.fillial || "").trim() !== "" &&
          itemQuantity > 0
        );
      });

      setOtherBranchProducts(otherBranches);

      const usersResponse = await axios.get(USERS_URL);

      const currentUser = usersResponse.data.find(
        (item) => String(item.uid).replaceAll('"', "") === String(uid),
      );

      if (!currentUser) {
        alert(t.UserNotFound);
        navigate("/");
        return;
      }

      setUser(currentUser);

      const businessResponse = await axios.get(BUSINESS_URL);

      const currentBusiness = businessResponse.data.find(
        (item) => String(item.userId) === String(productResponse.data.userId),
      );

      setBusiness(currentBusiness || null);

      if (currentBusiness) {
        getCartCount(currentBusiness.id);
      }
    } catch (error) {
      console.log("Ошибка получения данных:", error);
      alert(t.LoadError);
      navigate("/home");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getProduct();
  }, [id]);

  // ПОДСЧЁТ ПРОСМОТРОВ ТОВАРА
  useEffect(() => {
    if (!product || !user) {
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const ordersResponse = await axios.get(ORDERS_URL);

        const alreadyViewed = ordersResponse.data.some(
          (item) =>
            String(item.productId) === String(product.id) &&
            String(item.userId) === String(user.id) &&
            item.type === "view",
        );

        if (alreadyViewed) {
          return;
        }

        const today = new Date();

        const day = String(today.getDate()).padStart(2, "0");
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const year = today.getFullYear();

        const ordersdate = `${day} ${month} ${year}`;

        await axios.post(ORDERS_URL, {
          productId: product.id,
          userId: user.id,
          ordersdate: ordersdate,
          type: "view",
        });

        const updatedProduct = await axios.put(
          `${PRODUCTS_URL}/${product.id}`,
          {
            ...product,
            views: Number(product.views || 0) + 1,
          },
        );

        setProduct(updatedProduct.data);

        console.log("Просмотр товара засчитан!");
      } catch (error) {
        console.log("Ошибка подсчёта просмотров:", error);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [product?.id, user?.id]);

  // Фотографии товара
  const images = product
    ? product.avatar
      ? [product.avatar]
      : product.images || []
    : [];

  // Цвета товара
  const colors = product
    ? Array.isArray(product.color)
      ? product.color
      : product.color
        ? [product.color]
        : []
    : [];

  // Размеры товара
  const sizes = product
    ? Array.isArray(product.size)
      ? product.size
      : product.size
        ? [product.size]
        : []
    : [];

  useEffect(() => {
    if (product) {
      setSelectedColor(colors[0] || "");
      setSelectedSize(sizes[0] || "");
      setSelectedImage(0);
      setQuantity(1);
    }
  }, [product]);

  // Цвета
  const getColorValue = (color) => {
    const colorNames = {
      Чёрный: "#111111",
      Черный: "#111111",
      Белый: "#eeeeee",
      Коричневый: "#795548",
      Красный: "#c62828",
      Серый: "#888888",
      Синий: "#1565c0",
      Зелёный: "#2e7d32",
      Зеленый: "#2e7d32",
      Жёлтый: "#fdd835",
      Желтый: "#fdd835",
      Розовый: "#ec407a",
    };

    return colorNames[color] || color;
  };

  // Баланс
  const balance = Number(user?.balance || 0);

  // Общая сумма
  const total = Number(product?.price || 0) * quantity;

  const formatPrice = (price) => Number(price).toLocaleString("ru-RU");

  // Отзывы магазина
  const businessReviews = Array.isArray(business?.review)
    ? business.review
    : [];

  // Количество оценок
  const reviewsCount = Number(business?.quantityrating || 0);

  const ratingCounts = [1, 2, 3, 4, 5].map((star) => ({
    star,
    count: (Array.isArray(business?.allrating)
      ? business.allrating
      : []
    ).filter(
      (item) => Number(typeof item === "object" ? item.rating : item) === star,
    ).length,
  }));

  // Рейтинг магазина
  const businessRating =
    reviewsCount > 0 ? Number(business?.rating || 0).toFixed(1) : t.New;

  // ОТПРАВКА ИЛИ ИЗМЕНЕНИЕ ОЦЕНКИ МАГАЗИНА
  const sendRating = async () => {
    if (!business) {
      alert(t.StoreNotFound);
      return;
    }

    if (starVal === "-1") {
      alert(t.SelectRating);
      return;
    }

    if (!user?.id) {
      alert(t.UserNotFound);
      return;
    }

    try {
      const oldRatings = Array.isArray(business.allrating)
        ? business.allrating
        : [];

      const userRatingIndex = oldRatings.findIndex(
        (item) => String(item.userId) === String(user.id),
      );

      const newRating = {
        userId: user.id,
        rating: Number(starVal),
      };

      let updatedRatings = [...oldRatings];

      if (userRatingIndex !== -1) {
        updatedRatings[userRatingIndex] = newRating;
      } else {
        updatedRatings.push(newRating);
      }

      const quantityrating = updatedRatings.length;

      const allSum = updatedRatings.reduce(
        (sum, item) => sum + Number(item.rating),
        0,
      );

      const rating = allSum / quantityrating;

      const updatedBusiness = {
        ...business,
        rating: rating.toFixed(1),
        quantityrating: String(quantityrating),
        allrating: updatedRatings,
      };

      const response = await axios.put(
        `${BUSINESS_URL}/${business.id}`,
        updatedBusiness,
      );

      setBusiness(response.data);

      alert(userRatingIndex !== -1 ? t.RatingUpdated : t.RatingSent);
    } catch (error) {
      console.log("Ошибка отправки оценки:", error);
      alert(t.RatingError);
    }
  };

  // ОТПРАВКА ОТЗЫВА
  const sendReview = async () => {
    if (!business) {
      alert(t.StoreNotFound);
      return;
    }

    if (!reviewText.trim()) {
      alert(t.WriteReviewError);
      return;
    }

    // ПРОВЕРКА БЛОКИРОВКИ КОММЕНТАРИЕВ
    if (user?.reviewStatus === "Заблокирован") {
      alert(
        lang === "eng"
          ? "You are blocked from writing reviews."
          : "Вам запрещено оставлять отзывы. Ваш аккаунт заблокирован для комментариев.",
      );
      return;
    }

    try {
      const oldReviews = Array.isArray(business.review) ? business.review : [];

      const newReview = {
        firstname:
          user?.firstname || user?.firstName || user?.name || "Покупатель",
        userId: user.id,
        uid: user.uid || "",
        reviews: reviewText.trim(),
        status: "Опубликован",
        createdAt: new Date().toISOString(),
      };

      const updatedBusiness = {
        ...business,
        review: [...oldReviews, newReview],
      };

      const response = await axios.put(
        `${BUSINESS_URL}/${business.id}`,
        updatedBusiness,
      );

      setBusiness(response.data);
      setReviewText("");

      alert(t.ReviewSent);
    } catch (error) {
      console.log("Ошибка отправки отзыва:", error);
      alert(t.ReviewError);
    }
  };

  // ЖАЛОБА НА ОТЗЫВ МАГАЗИНА
  const reportReview = async (review, reviewIndex) => {
    if (!user || !business || !product) {
      alert(t.DataError);
      return;
    }

    if (review?.status === "Пожалован") {
      return;
    }

    const reviewTextValue =
      typeof review === "string"
        ? review
        : review.reviews || review.text || review.comment || "";

    const reason = window.prompt(
      lang === "eng"
        ? "Why are you reporting this review?"
        : "Укажите причину жалобы на этот отзыв:",
    );

    if (!reason || !reason.trim()) return;

    try {
      const complaint = {
        userId: user.id,
        numberphone: user.numberphone || "",
        type: "review",
        targetType: "review",
        reviewIndex,
        reviewAuthorId: typeof review === "object" ? review.userId || "" : "",
        reviewAuthorUid: typeof review === "object" ? review.uid || "" : "",
        reviewText: reviewTextValue,
        reviewAuthor:
          typeof review === "string"
            ? "Покупатель"
            : review.firstname ||
              review.name ||
              review.userName ||
              "Покупатель",
        productId: product.id,
        businessId: business.id,
        sellerId: product.userId,
        reason: reason.trim(),
        createdAt: new Date().toISOString(),
        status: "На рассмотрении",
      };

      await axios.post(COMPLAINTS_URL, complaint);

      const oldReviews = Array.isArray(business.review) ? business.review : [];
      const updatedReviews = oldReviews.map((item, index) => {
        if (index !== reviewIndex) return item;

        if (typeof item === "string") {
          return {
            firstname: "Покупатель",
            reviews: item,
            status: "Пожалован",
          };
        }

        return { ...item, status: "Пожалован" };
      });

      const response = await axios.put(`${BUSINESS_URL}/${business.id}`, {
        ...business,
        review: updatedReviews,
      });

      setBusiness(response.data);
      alert(
        lang === "eng"
          ? "Report sent. Review status changed to Reported."
          : "Жалоба отправлена. Статус отзыва изменён на «Пожалован».",
      );
    } catch (error) {
      console.log("Ошибка жалобы на отзыв:", error);
      alert(
        lang === "eng"
          ? "Could not report this review."
          : "Не удалось пожаловаться на отзыв.",
      );
    }
  };

  // ОТПРАВКА ЖАЛОБЫ НА ТОВАР
  const sendComplaint = async () => {
    if (!complaintReason) {
      alert(t.SelectComplaint);
      return;
    }

    if (complaintReason === "Свой вариант" && !customComplaintReason.trim()) {
      alert(t.WriteComplaint);
      return;
    }

    if (!user || !product || !business) {
      alert(t.DataError);
      return;
    }

    if (!COMPLAINTS_URL) {
      alert(t.Error);
      return;
    }

    const complaint = {
      userId: user.id,
      numberphone: user.numberphone || "",
      productId: product.id,
      businessId: business.id,
      sellerId: product.userId,
      reason:
        complaintReason === "Свой вариант"
          ? customComplaintReason.trim()
          : complaintReason,
      createdAt: new Date().toISOString(),
    };

    try {
      setSendingComplaint(true);
      await axios.post(COMPLAINTS_URL, complaint);

      alert(t.ComplaintSent);
      setShowComplaintModal(false);
      setComplaintReason("");
      setCustomComplaintReason("");
    } catch (error) {
      console.log("Ошибка отправки жалобы:", error);
      alert(t.ComplaintError);
    } finally {
      setSendingComplaint(false);
    }
  };

  // Добавление товара в корзину
  const addToCart = () => {
    if (!user) {
      alert(t.UserNotFound);
      return;
    }

    if (!business) {
      alert(t.SellerStoreError);
      return;
    }

    if (!selectedColor || !selectedSize) {
      alert(t.SelectColorSize);
      return;
    }

    try {
      const cartKey = `cart_${business.id}`;

      let savedCart = [];

      try {
        savedCart = JSON.parse(localStorage.getItem(cartKey) || "[]");

        if (!Array.isArray(savedCart)) {
          savedCart = [];
        }
      } catch {
        savedCart = [];
      }

      const existingIndex = savedCart.findIndex(
        (item) =>
          String(item.id) === String(product.id) &&
          String(item.color) === String(selectedColor) &&
          String(item.size) === String(selectedSize),
      );

      if (existingIndex !== -1) {
        savedCart[existingIndex].quantity =
          Number(savedCart[existingIndex].quantity || 1) + Number(quantity);
      } else {
        savedCart.push({
          id: product.id,
          userId: product.userId,

          avatar: product.avatar,
          name: product.name,
          description: product.description,
          category: product.category,

          price: Number(product.price),
          weight: Number(product.weight || 0),

          color: selectedColor,
          size: selectedSize,
          quantity: Number(quantity),

          namecompany: business.name || product.namecompany || "",
          adrescompany: business.adrescompany || "",
          avatarcompany: business.avatar || "",
          categorycompany: business.category || "",
          businessId: business.id,
        });
      }

      localStorage.setItem(cartKey, JSON.stringify(savedCart));

      getCartCount(business.id);

      setShowModal(true);
    } catch (error) {
      console.log("Ошибка добавления в корзину:", error);
      alert(t.CartError);
    }
  };

  if (loading) {
    return (
      <div className="product-loading">
        <div className="product-loading-spinner"></div>
        <p>{t.Loading}</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="product-page">
        <h2>{t.NotFound}</h2>
        <button onClick={() => navigate("/home")}>{t.Home}</button>
      </div>
    );
  }

  return (
    <div className="product-page">
      <main className="product-container">
        <div className="product-top-actions">
          <button className="product-back" onClick={() => navigate(-1)}>
            <i className="fa-solid fa-arrow-left"></i>
            {t.Back}
          </button>

          <Link to={`/cart/${business?.id}`} className="product-cart-link">
            <i className="fa-solid fa-cart-shopping"></i>
            {t.Cart}
            <span>{cartCount}</span>
          </Link>
        </div>

        <div className="product-layout">
          {/* ФОТО ТОВАРА */}
          <div className="product-gallery">
            <div className="product-main-image">
              <img src={images[selectedImage]} alt={product.name} />
            </div>
            <div className="product-thumbnails">
              {images.map((image, index) => (
                <button
                  key={index}
                  className={selectedImage === index ? "selected" : ""}
                  onClick={() => setSelectedImage(index)}
                >
                  <img src={image} alt={`${product.name} ${index + 1}`} />
                </button>
              ))}
            </div>

            {/* ПОХОЖИЕ ТОВАРЫ */}
            <div className="product-similar">
              {otherBranchProducts.length > 0 && (
                <div className="product-similar">
                  <h2>
                    {lang === "eng"
                      ? "Available in other branches"
                      : "Есть в других филиалах"}
                  </h2>

                  <div className="product-similar-list">
                    {otherBranchProducts.map((item) => (
                      <div className="product-similar-card" key={item.id}>
                        <Link to={`/product/${item.id}`}>
                          <div className="product-similar-image">
                            <img
                              src={item.avatar || item.images?.[0]}
                              alt={item.name}
                            />
                          </div>

                          <div className="product-similar-info">
                            <h3>{item.name}</h3>

                            <strong>
                              {Number(item.price).toLocaleString("ru-RU")}{" "}
                              {t.Som}
                            </strong>

                            <span>
                              {lang === "eng" ? "Branch:" : "Филиал:"}{" "}
                              {item.fillial}
                            </span>

                            <span>
                              {lang === "eng" ? "Available:" : "В наличии:"}{" "}
                              {item.quantity} {lang === "eng" ? "pcs." : "шт"}
                            </span>
                          </div>
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <h2>{t.Similar}</h2>

              {similarProducts.length === 0 ? (
                <p>{t.NoSimilar}</p>
              ) : (
                <div className="product-similar-list">
                  {similarProducts.map((item) => (
                    <div className="product-similar-card" key={item.id}>
                      <Link to={`/product/${item.id}`}>
                        <div className="product-similar-image">
                          <img
                            src={item.avatar || item.images?.[0]}
                            alt={item.name}
                          />
                        </div>

                        <div className="product-similar-info">
                          <span>{translateCategory(item.category)}</span>
                          <h3>{item.name}</h3>
                          <strong>
                            {Number(item.price).toLocaleString("ru-RU")} {t.Som}
                          </strong>
                        </div>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ИНФОРМАЦИЯ О ТОВАРЕ */}
          <div className="product-information">
            <span className="product-category">
              {translateCategory(product.category)}
            </span>

            <h1>{product.name}</h1>

            {/* РЕЙТИНГ И ОТЗЫВЫ МАГАЗИНА */}
            <div className="product-rating">
              <strong>{businessRating}</strong>
              <i className="fa-solid fa-star"></i>
              <span>
                {reviewsCount} {t.Ratings}
              </span>
            </div>

            {/* РАСПРЕДЕЛЕНИЕ ОЦЕНОК ОТ 1 ДО 5 */}
            <div className="product-rating-distribution">
              {ratingCounts.map(({ star, count }) => (
                <div className="product-rating-row" key={star}>
                  <span className="product-rating-star">{star} ★</span>

                  <div className="product-rating-bar">
                    <div
                      className="product-rating-bar-fill"
                      style={{
                        width: `${
                          reviewsCount > 0 ? (count / reviewsCount) * 100 : 0
                        }%`,
                      }}
                    />
                  </div>

                  <span className="product-rating-count">{count}</span>
                </div>
              ))}
            </div>

            <div className="star-wrap">
              <input
                className="star"
                checked={starVal === "-1"}
                onChange={(e) => setStarVal(e.target.value)}
                type="radio"
                value="-1"
                id="skip-star"
                name="star-radio"
                autoComplete="off"
              />
              <label className="star-label hidden"></label>

              {[1, 2, 3, 4, 5].map((num) => (
                <span
                  key={num}
                  className={`star-item ${
                    Number(starVal) >= num ? "star-selected" : ""
                  }`}
                >
                  <input
                    className="star"
                    checked={starVal === String(num)}
                    onChange={(e) => setStarVal(e.target.value)}
                    type="radio"
                    id={`st-${num}`}
                    value={String(num)}
                    name="star-radio"
                    autoComplete="off"
                  />
                  <label className="star-label" htmlFor={`st-${num}`}>
                    <div className="star-shape"></div>
                  </label>
                </span>
              ))}

              <label className="skip-button" htmlFor="skip-star">
                &times;
              </label>
            </div>

            <div id="result">
              {starVal === "-1"
                ? t.NotSelected
                : `${t.YourChoice}: ${starVal} / 5.`}
            </div>

            <button className="product-order-button" onClick={sendRating}>
              {t.SendRating}
            </button>

            <div className="product-write-review">
              <h3>{t.WriteReview}</h3>

              <textarea
                className="product-review-textarea"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder={t.ReviewPlaceholder}
              />

              <button className="product-review-submit" onClick={sendReview}>
                {t.SendReview}
              </button>

              <button
                className="product-review-submit-d"
                onClick={() => setShowComplaintModal(true)}
              >
                {t.SendComplaint}
              </button>
            </div>

            <button
              className="product-reviews-link"
              onClick={() => setShowReviews(true)}
            >
              {t.ViewReviews}
              <i className="fa-solid fa-arrow-right"></i>
            </button>

            <h2 className="product-price">
              {formatPrice(product.price)} {t.Som}
            </h2>

            <div className="product-divider"></div>

            {/* ЦВЕТ */}
            <div className="product-option">
              <div className="product-option-heading">
                <strong>{t.Color}</strong>
                <span>{translateColor(selectedColor)}</span>
              </div>

              <div className="product-colors">
                {colors.map((color, index) => (
                  <button
                    key={index}
                    className={selectedColor === color ? "selected" : ""}
                    style={{ background: getColorValue(color) }}
                    onClick={() => setSelectedColor(color)}
                    title={translateColor(color)}
                  >
                    {selectedColor === color && (
                      <i
                        className={`fa-solid fa-check ${
                          color === "Белый" ? "dark-check" : ""
                        }`}
                      ></i>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <h1>{product.quantity | ("0" == "Нет в наличии")}шт</h1>

            {/* РАЗМЕР */}
            <div className="product-option">
              <div className="product-option-heading">
                <strong>{t.Size}</strong>
                <span>{selectedSize}</span>
              </div>

              <div className="product-sizes">
                {sizes.map((size, index) => (
                  <button
                    key={index}
                    className={selectedSize === size ? "selected" : ""}
                    onClick={() => setSelectedSize(size)}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* КОЛИЧЕСТВО */}
            <div className="product-option">
              <div className="product-option-heading">
                <strong>{t.Quantity}</strong>
              </div>

              <div className="product-quantity">
                <button
                  onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                  disabled={quantity === 1}
                >
                  <i className="fa-solid fa-minus"></i>
                </button>

                <span>{quantity}</span>

                <button onClick={() => setQuantity((prev) => prev + 1)}>
                  <i className="fa-solid fa-plus"></i>
                </button>
              </div>
            </div>

            {/* БАЛАНС */}
            <div className="product-balance">
              <div>
                <span>{t.MyBalance}</span>
                <strong>
                  {formatPrice(balance)} {t.Som}
                </strong>
              </div>

              <i className="fa-solid fa-wallet"></i>
            </div>

            {/* ИТОГО */}
            <div className="product-total">
              <span>{t.Total}</span>
              <strong>
                {formatPrice(total)} {t.Som}
              </strong>
            </div>

            <button className="product-order-button" onClick={addToCart}>
              <i className="fa-solid fa-bag-shopping"></i>
              {t.AddCart}
            </button>

            <div className="product-store">
              <i className="fa-solid fa-store"></i>
              {t.Store}: <strong>{product.namecompany}</strong>
            </div>

            <button
              className="product-chat-button"
              onClick={() => {
                if (String(user?.id) === String(product.userId)) {
                  alert(t.CannotMessageSelf);
                  return;
                }

                navigate(`/chatseller/${product.id}`);
              }}
            >
              <i className="fa-regular fa-comment-dots"></i>
              {t.WriteSeller}
            </button>
          </div>
        </div>

        {/* МОДАЛЬНОЕ ОКНО ЖАЛОБЫ */}
        {showComplaintModal && (
          <div
            className="product-modal-overlay"
            onClick={() => !sendingComplaint && setShowComplaintModal(false)}
          >
            <div
              className="product-modal product-complaint-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="product-modal-close"
                onClick={() => setShowComplaintModal(false)}
                disabled={sendingComplaint}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>

              <div className="product-modal-icon">
                <i className="fa-solid fa-flag"></i>
              </div>

              <h2>{t.ComplaintTitle}</h2>
              <p>{t.ComplaintDescription}</p>

              <div className="product-complaint-reasons">
                {complaintReasons.map((reason) => (
                  <label
                    key={reason}
                    className={
                      complaintReason === reason
                        ? "product-complaint-reason selected"
                        : "product-complaint-reason"
                    }
                  >
                    <input
                      type="radio"
                      name="complaintReason"
                      value={reason}
                      checked={complaintReason === reason}
                      onChange={() => setComplaintReason(reason)}
                    />
                    <span>
                      {reason === "Мошенничество"
                        ? t.Fraud
                        : reason === "Обман о товаре"
                          ? t.ProductDeception
                          : reason === "Игнорирование заказа в ожидании"
                            ? t.IgnoringOrder
                            : t.CustomReason}
                    </span>
                  </label>
                ))}
              </div>

              {complaintReason === "Свой вариант" && (
                <textarea
                  className="product-complaint-textarea"
                  value={customComplaintReason}
                  onChange={(e) => setCustomComplaintReason(e.target.value)}
                  placeholder={t.CustomReasonPlaceholder}
                  rows={4}
                />
              )}

              <div className="product-modal-actions">
                <button
                  className="product-modal-cancel"
                  onClick={() => setShowComplaintModal(false)}
                  disabled={sendingComplaint}
                >
                  {t.Cancel}
                </button>
                <button
                  className="product-modal-pay"
                  onClick={sendComplaint}
                  disabled={sendingComplaint}
                >
                  {sendingComplaint ? t.Sending : t.SendComplaint}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* МОДАЛЬНОЕ ОКНО ОТЗЫВОВ */}
        {showReviews && (
          <div
            className="product-modal-overlay"
            onClick={() => setShowReviews(false)}
          >
            <div
              className="product-modal product-reviews-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="product-modal-close"
                onClick={() => setShowReviews(false)}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>

              <h2>{t.ReviewsTitle}</h2>

              <div className="product-reviews-summary">
                <strong>{businessRating}</strong>
                <i className="fa-solid fa-star"></i>
                <span>
                  {reviewsCount} {t.Ratings}
                </span>
              </div>

              {businessReviews.length === 0 ? (
                <div className="product-reviews-empty">
                  <i className="fa-regular fa-comment-dots"></i>
                  <h3>{t.NoReviews}</h3>
                  <p>{t.NoReviewsDescription}</p>
                </div>
              ) : (
                <div className="product-reviews-list">
                  {businessReviews.map((review, index) => (
                    <div
                      className="product-review-item"
                      key={review.id || index}
                    >
                      <div className="product-review-item-top">
                        <strong>
                          {typeof review === "string"
                            ? t.ComplaintBuyer
                            : review.firstname ||
                              review.name ||
                              review.userName ||
                              t.ComplaintBuyer}
                        </strong>
                      </div>

                      <p>
                        {typeof review === "string"
                          ? review
                          : review.reviews ||
                            review.text ||
                            review.comment ||
                            t.ReviewWithoutText}
                      </p>

                      <div className="product-review-report-row">
                        <span
                          style={{
                            color:
                              typeof review === "object" &&
                              review.status === "Пожалован"
                                ? "#d00000"
                                : "#16803c",
                            fontWeight: "bold",
                          }}
                        >
                          {(typeof review === "object" && review.status) ||
                            "Опубликован"}
                        </span>

                        {(typeof review === "string" ||
                          String(review.userId || "") !==
                            String(user?.id || "")) &&
                          !(
                            typeof review === "object" &&
                            review.status === "Пожалован"
                          ) && (
                            <button
                              type="button"
                              className="product-review-report-button"
                              onClick={() => reportReview(review, index)}
                            >
                              <i className="fa-solid fa-flag"></i>
                              {lang === "eng"
                                ? "Report review"
                                : "Пожаловаться"}
                            </button>
                          )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                className="product-modal-cancel"
                onClick={() => setShowReviews(false)}
              >
                {t.Close}
              </button>
            </div>
          </div>
        )}

        {/* МОДАЛЬНОЕ ОКНО ПОСЛЕ ДОБАВЛЕНИЯ */}
        {showModal && (
          <div
            className="product-modal-overlay"
            onClick={() => setShowModal(false)}
          >
            <div className="product-modal" onClick={(e) => e.stopPropagation()}>
              <button
                className="product-modal-close"
                onClick={() => setShowModal(false)}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>

              <div className="product-modal-icon">
                <i className="fa-solid fa-basket-shopping"></i>
              </div>

              <h2>{t.AddedTitle}</h2>

              <p>{t.AddedDescription}</p>

              <div className="product-modal-product">
                <img src={images[0]} alt={product.name} />

                <div>
                  <strong>{product.name}</strong>
                  <span>
                    {t.Color}: {translateColor(selectedColor)}
                  </span>
                  <span>
                    {t.Size}: {selectedSize}
                  </span>
                  <span>
                    {t.Quantity}: {quantity} {t.Pieces}
                  </span>
                  <span>
                    {t.Weight}: {Number(product.weight || 0) * quantity} кг
                  </span>
                </div>
              </div>

              <div className="product-modal-row">
                <span>{t.Cost}</span>
                <strong>
                  {formatPrice(total)} {t.Som}
                </strong>
              </div>

              <div className="product-modal-row">
                <span>{t.CartProducts}</span>
                <strong>
                  {cartCount} {t.Pieces}
                </strong>
              </div>

              <div className="product-modal-actions">
                <button
                  className="product-modal-cancel"
                  onClick={() => setShowModal(false)}
                >
                  {t.ContinueShopping}
                </button>

                <button
                  className="product-modal-pay"
                  onClick={() => navigate(`/cart/${business.id}`)}
                >
                  {t.GoToCart}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default Product;
