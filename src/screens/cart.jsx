import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { translations } from "../language/CartLanguage";

const USERS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/users";
const BUSINESS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/buisness";
const PRODUCTS_URL = "https://6af02a41b9925b27ce173abb.mockapi.io/products";

function Cart() {
  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang] || translations.rus;

  const navigate = useNavigate();
  const { businessId } = useParams();

  const [products, setProducts] = useState([]);
  const [buyerCity, setBuyerCity] = useState("");
  const [sellerCity, setSellerCity] = useState("");

  const [stockProducts, setStockProducts] = useState(null);
  const [stockError, setStockError] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);

  const cartKey = businessId ? `cart_${businessId}` : null;

  const getCart = () => {
    if (!cartKey) {
      setProducts([]);
      return;
    }

    try {
      const savedCart = JSON.parse(localStorage.getItem(cartKey) || "[]");

      setProducts(Array.isArray(savedCart) ? savedCart : []);
    } catch {
      setProducts([]);
    }
  };

  const getCities = async () => {
    try {
      const uid = String(localStorage.getItem("uid") || "").replaceAll('"', "");

      if (!uid || !businessId) return;

      const [usersResponse, businessResponse] = await Promise.all([
        axios.get(USERS_URL),
        axios.get(BUSINESS_URL),
      ]);

      const users = usersResponse.data;
      const businesses = businessResponse.data;

      const buyer = users.find((item) => String(item.uid) === uid);

      const business = businesses.find(
        (item) => String(item.id) === String(businessId),
      );

      const seller = users.find(
        (item) => String(item.id) === String(business?.userId),
      );

      setBuyerCity(buyer?.city || "");
      setSellerCity(seller?.city || "");
    } catch (error) {
      console.error("GET CITIES ERROR:", error);
    }
  };

  const getStockProducts = async () => {
    try {
      setStockError(false);

      const response = await axios.get(PRODUCTS_URL);

      setStockProducts(response.data);

      return response.data;
    } catch (error) {
      console.error("GET STOCK ERROR:", error);

      setStockError(true);

      return null;
    }
  };

  useEffect(() => {
    getCart();
    getCities();
    getStockProducts();
  }, [cartKey]);

  const saveCart = (newProducts) => {
    setProducts(newProducts);

    if (cartKey) {
      localStorage.setItem(cartKey, JSON.stringify(newProducts));
    }
  };

  const getProductStock = (item, stockList = stockProducts) => {
    if (!stockList) return null;

    const product = stockList.find(
      (product) => String(product.id) === String(item.id),
    );

    if (!product) return 0;

    return Math.max(0, Number(product.quantity || 0));
  };

  const getCartQuantity = (item) => {
    return Math.max(1, Number(item.quantity || 1));
  };

  const isUnavailable = (item, stockList = stockProducts) => {
    const stock = getProductStock(item, stockList);

    return stock !== null && stock <= 0;
  };

  const isAvailable = (item, stockList = stockProducts) => {
    const stock = getProductStock(item, stockList);

    return stock !== null && stock > 0;
  };

  const changeQuantity = (id, color, size, amount) => {
    const newProducts = products.map((item) => {
      if (
        String(item.id) === String(id) &&
        item.color === color &&
        item.size === size
      ) {
        const currentQuantity = getCartQuantity(item);

        const stock = getProductStock(item);

        let newQuantity = Math.max(1, currentQuantity + amount);

        if (amount > 0 && stock !== null) {
          if (stock <= 0) {
            return item;
          }

          if (newQuantity > stock) {
            alert(
              lang === "eng"
                ? `Only ${stock} pieces available`
                : `В наличии только ${stock} шт`,
            );

            return item;
          }
        }

        return {
          ...item,
          quantity: newQuantity,
        };
      }

      return item;
    });

    saveCart(newProducts);
  };

  const removeProduct = (id, color, size) => {
    const newProducts = products.filter(
      (item) =>
        !(
          String(item.id) === String(id) &&
          item.color === color &&
          item.size === size
        ),
    );

    saveCart(newProducts);
  };

  const availableProducts = products.filter((item) => isAvailable(item));

  const unavailableProducts = products.filter((item) => isUnavailable(item));

  const totalPrice = availableProducts.reduce(
    (sum, item) => sum + Number(item.price || 0) * getCartQuantity(item),
    0,
  );

  const totalWeight = availableProducts.reduce(
    (sum, item) => sum + Number(item.weight || 0) * getCartQuantity(item),
    0,
  );

  const totalQuantity = availableProducts.reduce(
    (sum, item) => sum + getCartQuantity(item),
    0,
  );

  const deliveryPrice = totalWeight * 100;

  const sameCity =
    buyerCity.trim().toLowerCase() === sellerCity.trim().toLowerCase() &&
    buyerCity.trim() !== "" &&
    sellerCity.trim() !== "";

  const cityExtra = buyerCity && sellerCity && !sameCity ? 100 : 0;

  const totalWithCityExtra = totalPrice + cityExtra;

  const handleCheckout = async () => {
    const latestStock = await getStockProducts();

    if (!latestStock) {
      alert(
        lang === "eng"
          ? "Could not check product availability"
          : "Не удалось проверить наличие товаров",
      );
      return;
    }

    const missingProducts = products.filter((item) =>
      isUnavailable(item, latestStock),
    );

    const remainingProducts = products.filter((item) =>
      isAvailable(item, latestStock),
    );

    if (missingProducts.length > 0) {
      setShowStockModal(true);
      return;
    }

    if (remainingProducts.length === 0) {
      alert(lang === "eng" ? "No products available" : "Нет товаров в наличии");
      return;
    }

    const exceedsStock = remainingProducts.some(
      (item) => getCartQuantity(item) > getProductStock(item, latestStock),
    );

    if (exceedsStock) {
      alert(
        lang === "eng"
          ? "Some products have insufficient stock. Reduce the quantity."
          : "Некоторых товаров осталось меньше. Уменьшите количество.",
      );
      return;
    }

    navigate(`/checkout/${businessId}`);
  };

  const continueWithoutUnavailable = async () => {
    const latestStock = await getStockProducts();

    if (!latestStock) {
      alert(
        lang === "eng"
          ? "Could not check availability"
          : "Не удалось проверить наличие товаров",
      );
      return;
    }

    const remainingProducts = products.filter((item) =>
      isAvailable(item, latestStock),
    );

    if (remainingProducts.length === 0) {
      saveCart([]);

      setShowStockModal(false);

      alert(
        lang === "eng"
          ? "All products are out of stock"
          : "Все товары закончились",
      );

      return;
    }

    const exceedsStock = remainingProducts.some(
      (item) => getCartQuantity(item) > getProductStock(item, latestStock),
    );

    if (exceedsStock) {
      setShowStockModal(false);

      alert(
        lang === "eng"
          ? "Reduce the quantity of products with insufficient stock"
          : "Уменьшите количество товаров, которых осталось меньше",
      );

      return;
    }

    saveCart(remainingProducts);

    setShowStockModal(false);

    navigate(`/checkout/${businessId}`);
  };

  if (!businessId) {
    return (
      <div className="cart-page">
        <div className="cart-container">
          <div className="cart-empty">
            <i className="fa-solid fa-cart-shopping"></i>

            <h2>{t.StoreCartTitle}</h2>

            <p>{t.StoreCartDescription}</p>

            <Link to="/home" className="cart-back-button">
              {t.GoToStores}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="cart-container">
        <div className="cart-header">
          <div>
            <h2>{t.MyCart}</h2>
            <p>{t.SelectedStoreProducts}</p>
          </div>

          <Link to="/home" className="cart-back">
            <i className="fa-solid fa-arrow-left"></i>

            {t.ContinueShopping}
          </Link>
        </div>

        {products.length === 0 ? (
          <div className="cart-empty">
            <i className="fa-solid fa-cart-shopping"></i>

            <h2>{t.EmptyCart}</h2>

            <p>{t.EmptyCartDescription}</p>

            <Link to="/home" className="cart-back-button">
              {t.GoToShopping}
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-products">
              <div className="cart-store-name">
                <i className="fa-solid fa-store"></i>

                {products[0]?.namecompany || t.Store}
              </div>

              {products.map((item, index) => {
                const unavailable = isUnavailable(item);

                const stock = getProductStock(item);

                return (
                  <div
                    className="cart-product"
                    key={`${item.id}-${item.color}-${item.size}-${index}`}
                    style={{
                      opacity: unavailable ? 0.65 : 1,
                    }}
                  >
                    <img
                      src={item.avatar}
                      alt={item.name}
                      className="cart-product-image"
                    />

                    <div className="cart-product-info">
                      <h3>{item.name}</h3>

                      <p>
                        {t.Color}: {item.color}
                      </p>

                      <p>
                        {t.Size}: {item.size}
                      </p>

                      <p>
                        {t.Weight}: {item.weight || 0} {t.KgPerPiece}
                      </p>

                      {unavailable && (
                        <p
                          style={{
                            color: "red",
                            fontWeight: "bold",
                          }}
                        >
                          <i className="fa-solid fa-circle-xmark"></i>{" "}
                          {lang === "eng" ? "Out of stock" : "Нет в наличии"}
                        </p>
                      )}

                      {!unavailable && stock !== null && (
                        <p
                          style={{
                            color: "#777",
                            fontSize: "13px",
                          }}
                        >
                          {lang === "eng"
                            ? `Available: ${stock} pcs`
                            : `В наличии: ${stock} шт`}
                        </p>
                      )}

                      <strong>
                        {Number(item.price).toLocaleString("ru-RU")} {t.Som}
                      </strong>

                      <div className="cart-quantity">
                        <button
                          disabled={unavailable}
                          onClick={() =>
                            changeQuantity(item.id, item.color, item.size, -1)
                          }
                        >
                          -
                        </button>

                        <span>{getCartQuantity(item)}</span>

                        <button
                          disabled={
                            unavailable ||
                            (stock !== null && getCartQuantity(item) >= stock)
                          }
                          onClick={() =>
                            changeQuantity(item.id, item.color, item.size, 1)
                          }
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="cart-product-right">
                      <strong>
                        {(
                          Number(item.price) * getCartQuantity(item)
                        ).toLocaleString("ru-RU")}{" "}
                        {t.Som}
                      </strong>

                      <button
                        className="cart-remove"
                        onClick={() =>
                          removeProduct(item.id, item.color, item.size)
                        }
                      >
                        <i className="fa-solid fa-trash"></i>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="cart-summary">
              <h3>{t.YourOrder}</h3>

              <div className="cart-summary-row">
                <span>{t.BuyerCity}</span>

                <strong>{buyerCity || t.NotSpecified}</strong>
              </div>

              <div className="cart-summary-row">
                <span>{t.SellerCity}</span>

                <strong>{sellerCity || t.NotSpecified}</strong>
              </div>

              <div className="cart-summary-row">
                <span>{t.ProductsCount}</span>

                <strong>{totalQuantity}</strong>
              </div>

              <div className="cart-summary-row">
                <span>{t.TotalWeight}</span>

                <strong>
                  {totalWeight.toFixed(2)} {t.Kg}
                </strong>
              </div>

              <div className="cart-summary-row">
                <span>{t.ProductsCost}</span>

                <strong>
                  {totalPrice.toLocaleString("ru-RU")} {t.Som}
                </strong>
              </div>

              <div className="cart-summary-row">
                <span>{t.CityExtra}</span>

                <strong>
                  {cityExtra.toLocaleString("ru-RU")} {t.Som}
                </strong>
              </div>

              <div className="cart-summary-row">
                <span>{t.DeliveryEstimate}</span>

                <strong>
                  {deliveryPrice.toLocaleString("ru-RU")} {t.Som}
                </strong>
              </div>

              <div className="cart-summary-total">
                <span>{t.TotalForProducts}</span>

                <strong>
                  {totalWithCityExtra.toLocaleString("ru-RU")} {t.Som}
                </strong>
              </div>

              {unavailableProducts.length > 0 && (
                <p
                  style={{
                    color: "red",
                    fontSize: "13px",
                  }}
                >
                  <i className="fa-solid fa-circle-info"></i>{" "}
                  {lang === "eng"
                    ? `${unavailableProducts.length} unavailable products are not included in the total`
                    : `Товаров не в наличии: ${unavailableProducts.length}. Они не включены в расчёт.`}
                </p>
              )}

              {stockError && (
                <p style={{ color: "red" }}>
                  {lang === "eng"
                    ? "Could not load availability"
                    : "Не удалось загрузить наличие товаров"}
                </p>
              )}

              <button className="cart-checkout-button" onClick={handleCheckout}>
                {t.ProceedToCheckout}

                <i className="fa-solid fa-arrow-right"></i>
              </button>

              <p className="cart-summary-note">{t.DeliveryNote}</p>
            </div>
          </div>
        )}
      </div>

      {showStockModal && (
        <div className="cart-stock-overlay">
          <div className="cart-stock-modal">
            <div className="cart-stock-icon">
              <i className="fa-solid fa-box-open"></i>
            </div>

            <h2>
              {lang === "eng"
                ? "Some products are unavailable"
                : "Некоторых товаров нет в наличии"}
            </h2>

            <p>
              {lang === "eng"
                ? "Remove unavailable products and continue with the remaining items?"
                : "Убрать товары, которых нет в наличии, и продолжить оформление остальных?"}
            </p>

            <div className="cart-stock-list">
              {unavailableProducts.map((item, index) => (
                <div
                  className="cart-stock-item"
                  key={`${item.id}-${item.color}-${item.size}-${index}`}
                >
                  <img src={item.avatar} alt={item.name} />

                  <div>
                    <strong>{item.name}</strong>

                    <p>{lang === "eng" ? "Out of stock" : "Нет в наличии"}</p>
                  </div>

                  <i className="fa-solid fa-circle-xmark"></i>
                </div>
              ))}
            </div>

            <div className="cart-stock-actions">
              <button
                className="cart-stock-cancel"
                onClick={() => setShowStockModal(false)}
              >
                {lang === "eng" ? "Cancel" : "Отмена"}
              </button>

              <button
                className="cart-stock-confirm"
                onClick={continueWithoutUnavailable}
              >
                {lang === "eng" ? "Yes, continue" : "Да, продолжить"}

                <i className="fa-solid fa-arrow-right"></i>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Cart;
