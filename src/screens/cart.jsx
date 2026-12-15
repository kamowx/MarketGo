import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { translations } from "../language/CartLanguage";

const USERS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/users";
const BUSINESS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/buisness";

function Cart() {
  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang] || translations.rus;

  const navigate = useNavigate();
  const { businessId } = useParams();

  const [products, setProducts] = useState([]);

  const [buyerCity, setBuyerCity] = useState("");
  const [sellerCity, setSellerCity] = useState("");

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

  useEffect(() => {
    getCart();
    getCities();
  }, [cartKey]);

  const saveCart = (newProducts) => {
    setProducts(newProducts);
    if (cartKey) {
      localStorage.setItem(cartKey, JSON.stringify(newProducts));
    }
  };

  const changeQuantity = (id, color, size, amount) => {
    const newProducts = products.map((item) => {
      if (
        String(item.id) === String(id) &&
        item.color === color &&
        item.size === size
      ) {
        return {
          ...item,
          quantity: Math.max(1, Number(item.quantity || 1) + amount),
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

  const totalPrice = products.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0,
  );

  const totalWeight = products.reduce(
    (sum, item) => sum + Number(item.weight || 0) * Number(item.quantity || 1),
    0,
  );

  const deliveryPrice = totalWeight * 100;

  const sameCity =
    buyerCity.trim().toLowerCase() === sellerCity.trim().toLowerCase() &&
    buyerCity.trim() !== "" &&
    sellerCity.trim() !== "";

  const cityExtra = buyerCity && sellerCity && !sameCity ? 100 : 0;

  const totalWithCityExtra = totalPrice + cityExtra;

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

              {products.map((item, index) => (
                <div
                  className="cart-product"
                  key={`${item.id}-${item.color}-${item.size}-${index}`}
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

                    <strong>
                      {Number(item.price).toLocaleString("ru-RU")} {t.Som}
                    </strong>

                    <div className="cart-quantity">
                      <button
                        onClick={() =>
                          changeQuantity(item.id, item.color, item.size, -1)
                        }
                      >
                        -
                      </button>

                      <span>{item.quantity}</span>

                      <button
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
                        Number(item.price) * Number(item.quantity)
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
              ))}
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
                <strong>
                  {products.reduce(
                    (sum, item) => sum + Number(item.quantity || 1),
                    0,
                  )}
                </strong>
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

              <button
                className="cart-checkout-button"
                onClick={() => navigate(`/checkout/${businessId}`)}
              >
                {t.ProceedToCheckout}
                <i className="fa-solid fa-arrow-right"></i>
              </button>

              <p className="cart-summary-note">{t.DeliveryNote}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Cart;
