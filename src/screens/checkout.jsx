import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { translations } from "../language/CheckoutLanguage";

const USERS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/users";
const ORDERS_URL = "https://6af02a41b9925b27ce173abb.mockapi.io/orders";
const BUSINESS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/buisness";
const PRODUCTS_URL = "https://6af02a41b9925b27ce173abb.mockapi.io/products";

function Checkout() {
  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang] || translations.rus;

  const navigate = useNavigate();
  const { businessId } = useParams();

  const [user, setUser] = useState(null);
  const [seller, setSeller] = useState(null);
  const [business, setBusiness] = useState(null);

  const [products, setProducts] = useState([]);
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const [receivingMethod, setReceivingMethod] = useState("home");
  const [pickupPoints, setPickupPoints] = useState([]);
  const [selectedPickupId, setSelectedPickupId] = useState("");
  const [pickupDeliveryMethod, setPickupDeliveryMethod] = useState("");

  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);

  const cartKey = `cart_${businessId}`;

  const getCheckout = async () => {
    try {
      const uid = localStorage.getItem("uid")?.replaceAll('"', "");

      if (!uid) {
        navigate("/");
        return;
      }

      if (!businessId) {
        navigate("/home");
        return;
      }

      const cart = JSON.parse(localStorage.getItem(cartKey) || "[]");

      if (!Array.isArray(cart) || cart.length === 0) {
        setProducts([]);
        return;
      }
      ////////
      const currentProducts = cart.filter(
        (item) => String(item.businessId) === String(businessId),
      );

      const updatedCartProducts = await Promise.all(
        currentProducts.map(async (item) => {
          try {
            const response = await axios.get(`${PRODUCTS_URL}/${item.id}`);

            return {
              ...item,
              fillial: response.data.fillial || "",
              fillialType: response.data.fillialType || "",
            };
          } catch (error) {
            console.log("Ошибка получения филиала товара:", item.id, error);

            return {
              ...item,
              fillial: item.fillial || "",
            };
          }
        }),
      );

      setProducts(updatedCartProducts);

      if (currentProducts.length === 0) {
        return;
      }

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
      setPhone(currentUser.numberphone || "");
      setAddress(currentUser.adres || "");

      const allPickupPoints = usersResponse.data.filter(
        (item) =>
          item.role === "pickuppoint" && item.status === "Подтвержденный",
      );

      setPickupPoints(allPickupPoints);

      const businessResponse = await axios.get(BUSINESS_URL);

      const currentBusiness = businessResponse.data.find(
        (item) => String(item.id) === String(businessId),
      );

      if (!currentBusiness) {
        alert(t.StoreNotFound);
        navigate("/home");
        return;
      }

      setBusiness(currentBusiness);

      const currentSeller = usersResponse.data.find(
        (item) => String(item.id) === String(currentBusiness.userId),
      );

      if (!currentSeller) {
        alert(t.SellerNotFound);
        navigate("/home");
        return;
      }

      setSeller(currentSeller);
    } catch (error) {
      console.log("Ошибка загрузки оформления:", error);
      alert(t.LoadCheckoutError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getCheckout();
  }, [businessId]);

  const selectedPickup = pickupPoints.find(
    (item) => String(item.id) === String(selectedPickupId),
  );

  const totalPrice = products.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0,
  );

  const buyerCity = String(user?.city || "").trim();
  const sellerCity = String(seller?.city || "").trim();

  const sameCity =
    buyerCity !== "" &&
    sellerCity !== "" &&
    buyerCity.toLowerCase() === sellerCity.toLowerCase();

  const cityExtra = buyerCity && sellerCity && !sameCity ? 100 : 0;

  const totalWithCityExtra = totalPrice + cityExtra;

  const totalWeight = products.reduce(
    (sum, item) => sum + Number(item.weight || 0) * Number(item.quantity || 1),
    0,
  );

  const deliveryPrice = totalWeight * 100;

  const formatPrice = (price) => Number(price || 0).toLocaleString("ru-RU");

  const payOrder = async () => {
    if (paying) return;

    if (!user || !seller || !business) {
      alert(t.PartiesDataError);
      return;
    }

    if (products.length === 0) {
      alert(t.EmptyCart);
      return;
    }

    if (!phone.trim()) {
      alert(t.EnterPhone);
      return;
    }

    if (receivingMethod === "home" && !address.trim()) {
      alert(t.EnterAddress);
      return;
    }

    if (receivingMethod === "pickup") {
      if (!selectedPickupId || !selectedPickup) {
        alert(t.SelectPickupPoint);
        return;
      }

      if (!pickupDeliveryMethod) {
        alert(t.SelectReceivingSubmethod);
        return;
      }
    }

    const buyerBalance = Number(user.balance || 0);

    if (buyerBalance < totalWithCityExtra) {
      alert(
        `${t.InsufficientFundsPrefix} ${formatPrice(
          totalWithCityExtra,
        )} ${t.Som}. ${t.YourBalanceLabel} ${formatPrice(
          buyerBalance,
        )} ${t.Som}`,
      );
      return;
    }

    const sellerBalance = Number(seller.balance || 0);

    const pickupId =
      receivingMethod === "pickup" ? String(selectedPickup.id) : "Нет";

    const statusdostavka =
      receivingMethod === "pickup" ? pickupDeliveryMethod : "Нет";

    const orderAddress =
      receivingMethod === "pickup"
        ? selectedPickup.adres || "Адрес не указан"
        : address.trim();

    const orderProducts = products.map((item) => ({
      id: item.id,
      avatar: item.avatar || "",
      name: item.name || "",
      lastname: item.lastname || "",
      firstname: item.firstname || "",
      price: Number(item.price || 0),
      size: item.size || "",
      color: item.color || "",
      quantity: Number(item.quantity || 1),
      weight: Number(item.weight || 0),
      fillial: item.fillial || "",
    }));

    const productIds = products.map((item) => item.id);

    const storeOrder = {
      businessId: String(business.id),
      sellerId: String(seller.id),

      namecompany: business.name || "",
      adrescompany: business.adrescompany || "",
      numberphonecompany: seller.numberphone || "",

      products: orderProducts,
      productId: productIds,

      productsPrice: totalWithCityExtra,
      totalPrice: totalWithCityExtra,

      allweight: totalWeight,

      pickupId: pickupId,
      statusdostavka: statusdostavka,

      orderstatus: "Ожидание",

      createdAt: new Date().toISOString(),
    };

    const orderData = {
      buyerId: user.id,

      firstname: user.firstname || "",
      lastname: user.lastname || "",

      productId: productIds,

      numberphone: phone.trim(),
      adres: orderAddress,

      allweight: totalWeight,

      namecompany: business.name || "",
      adrescompany: business.adrescompany || "",
      numberphonecompany: seller.numberphone || "",

      products: orderProducts,

      productsPrice: totalWithCityExtra,

      totalPrice: totalWithCityExtra,
      price: totalWithCityExtra,

      storeOrders: [storeOrder],

      pickupId: pickupId,
      statusdostavka: statusdostavka,

      createdAt: new Date().toISOString(),

      orderstatus: "Ожидание",
    };

    setPaying(true);

    let createdOrder = null;
    let sellerUpdated = false;
    let buyerUpdated = false;

    const updatedStocks = [];

    try {
      const stockResponse = await axios.get(PRODUCTS_URL);

      const latestProducts = stockResponse.data;

      const quantitiesByProduct = {};

      for (const item of products) {
        const id = String(item.id);
        const quantity = Number(item.quantity || 1);

        if (!Number.isInteger(quantity) || quantity <= 0) {
          alert(
            lang === "eng"
              ? "Invalid product quantity"
              : "Неправильное количество товара",
          );
          return;
        }

        quantitiesByProduct[id] = (quantitiesByProduct[id] || 0) + quantity;
      }

      for (const [id, requestedQuantity] of Object.entries(
        quantitiesByProduct,
      )) {
        const matches = latestProducts.filter(
          (product) => String(product.id) === id,
        );

        if (matches.length !== 1) {
          alert(
            lang === "eng"
              ? `Product ${id} was not found uniquely`
              : `Не удалось однозначно найти товар ID ${id}`,
          );
          return;
        }

        const product = matches[0];
        const availableQuantity = Number(product.quantity || 0);

        if (
          !Number.isInteger(availableQuantity) ||
          availableQuantity < requestedQuantity
        ) {
          alert(
            lang === "eng"
              ? `${product.name}: only ${availableQuantity} pieces available`
              : `${product.name}: в наличии только ${availableQuantity} шт. Вернитесь в корзину и измените количество.`,
          );
          return;
        }
      }

      for (const [id, requestedQuantity] of Object.entries(
        quantitiesByProduct,
      )) {
        const freshResponse = await axios.get(`${PRODUCTS_URL}/${id}`);

        const currentProduct = freshResponse.data;
        const currentQuantity = Number(currentProduct.quantity || 0);

        if (
          !Number.isInteger(currentQuantity) ||
          currentQuantity < requestedQuantity
        ) {
          throw new Error(`${currentProduct.name}: недостаточно товара`);
        }

        const updatedProduct = {
          ...currentProduct,
          quantity: currentQuantity - requestedQuantity,
        };

        await axios.put(`${PRODUCTS_URL}/${id}`, updatedProduct);

        updatedStocks.push({
          id,
          requestedQuantity,
        });
      }

      const orderResponse = await axios.post(ORDERS_URL, orderData);

      createdOrder = orderResponse.data;

      const updatedBuyer = {
        ...user,
        balance: buyerBalance - totalWithCityExtra,
        numberphone: phone.trim(),
        adres: receivingMethod === "home" ? address.trim() : user.adres || "",
      };

      await axios.put(`${USERS_URL}/${user.id}`, updatedBuyer);

      buyerUpdated = true;

      const updatedSeller = {
        ...seller,
        balance: sellerBalance + totalWithCityExtra,
      };

      await axios.put(`${USERS_URL}/${seller.id}`, updatedSeller);

      sellerUpdated = true;

      setUser(updatedBuyer);
      setSeller(updatedSeller);

      localStorage.removeItem(cartKey);
      setProducts([]);

      alert(t.OrderSuccess);

      navigate(`/orderstatus/${createdOrder.id}`);
    } catch (error) {
      console.log("Ошибка оформления заказа:", error);

      let rollbackFailed = false;

      if (sellerUpdated) {
        try {
          await axios.put(`${USERS_URL}/${seller.id}`, seller);
        } catch (rollbackError) {
          rollbackFailed = true;
          console.log(rollbackError);
        }
      }

      if (buyerUpdated) {
        try {
          await axios.put(`${USERS_URL}/${user.id}`, user);
        } catch (rollbackError) {
          rollbackFailed = true;
          console.log(rollbackError);
        }
      }

      if (createdOrder?.id) {
        try {
          await axios.delete(`${ORDERS_URL}/${createdOrder.id}`);
        } catch (rollbackError) {
          rollbackFailed = true;
          console.log(rollbackError);
        }
      }

      for (const stock of [...updatedStocks].reverse()) {
        try {
          const response = await axios.get(`${PRODUCTS_URL}/${stock.id}`);

          const currentProduct = response.data;

          await axios.put(`${PRODUCTS_URL}/${stock.id}`, {
            ...currentProduct,
            quantity:
              Number(currentProduct.quantity || 0) + stock.requestedQuantity,
          });
        } catch (rollbackError) {
          rollbackFailed = true;
          console.log("Ошибка возврата количества:", rollbackError);
        }
      }

      if (rollbackFailed) {
        alert(
          lang === "eng"
            ? "Order failed and some data could not be restored. Contact support."
            : "Ошибка заказа. Не удалось автоматически восстановить часть данных. Обратитесь в поддержку.",
        );
      } else {
        alert(error.response ? t.OrderError : error.message);
      }
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="checkout-page">
        <div className="checkout-container">
          <p>{t.LoadingCheckout}</p>
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="checkout-page">
        <div className="checkout-container">
          <div className="checkout-empty">
            <i className="fa-solid fa-cart-shopping"></i>
            <h2>{t.EmptyCart}</h2>
            <p>{t.EmptyCartDescription}</p>

            <Link to="/home" className="checkout-back-button">
              {t.GoToShopping}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <div className="checkout-container">
        <div className="checkout-header">
          <div>
            <h2>{t.CheckoutTitle}</h2>
            <p>{t.CheckoutSubtitle}</p>
          </div>

          <Link to={`/cart/${businessId}`} className="checkout-back">
            <i className="fa-solid fa-arrow-left"></i>
            {t.BackToCart}
          </Link>
        </div>

        <div className="checkout-layout">
          <div className="checkout-main">
            <div className="checkout-card">
              <div className="checkout-card-title">
                <i className="fa-solid fa-location-dot"></i>
                <h3>{t.OrderReceiving}</h3>
              </div>

              <div className="checkout-input-group">
                <label>{t.PhoneNumber}</label>

                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t.PhonePlaceholder}
                />
              </div>

              <div className="checkout-input-group">
                <label>{t.WhereToReceive}</label>

                <div className="checkout-receiving-options">
                  <button
                    type="button"
                    className={receivingMethod === "home" ? "active" : ""}
                    onClick={() => {
                      setReceivingMethod("home");
                      setSelectedPickupId("");
                      setPickupDeliveryMethod("");
                    }}
                  >
                    <i className="fa-solid fa-house"></i>
                    {t.ToHome}
                  </button>

                  <button
                    type="button"
                    className={receivingMethod === "pickup" ? "active" : ""}
                    onClick={() => {
                      setReceivingMethod("pickup");
                      setPickupDeliveryMethod("");
                    }}
                  >
                    <i className="fa-solid fa-location-dot"></i>
                    {t.ToPickupPoint}
                  </button>
                </div>
              </div>

              {receivingMethod === "home" && (
                <div className="checkout-input-group">
                  <label>{t.DeliveryAddress}</label>

                  <textarea
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={t.AddressPlaceholder}
                    rows="3"
                  />
                </div>
              )}

              {receivingMethod === "pickup" && (
                <>
                  <div className="checkout-input-group">
                    <label>{t.SelectPickupLabel}</label>

                    <select
                      value={selectedPickupId}
                      onChange={(e) => {
                        setSelectedPickupId(e.target.value);
                        setPickupDeliveryMethod("");
                      }}
                    >
                      <option value="">
                        {t.SelectPickupAddressPlaceholder}
                      </option>

                      {pickupPoints.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.adres || t.AddressNotSpecified} —{" "}
                          {item.firstname || t.PickupPoint}{" "}
                          {item.lastname || ""}
                        </option>
                      ))}
                    </select>

                    {pickupPoints.length === 0 && (
                      <p className="checkout-pickup-empty">
                        {t.NoPickupPoints}
                      </p>
                    )}
                  </div>

                  {selectedPickup && (
                    <div className="checkout-selected-pickup">
                      <div className="checkout-selected-pickup-icon">
                        <i className="fa-solid fa-location-dot"></i>
                      </div>

                      <div>
                        <span>{t.SelectedPickupPoint}</span>

                        <strong>
                          {selectedPickup.firstname} {selectedPickup.lastname}
                        </strong>

                        <p>{selectedPickup.adres || t.AddressNotSpecified}</p>

                        <p>
                          {t.Phone}:{" "}
                          {selectedPickup.numberphone || t.NotSpecified}
                        </p>
                      </div>
                    </div>
                  )}

                  {selectedPickup && (
                    <div className="checkout-input-group">
                      <label>{t.HowToReceive}</label>

                      <div className="checkout-receiving-options">
                        <button
                          type="button"
                          className={
                            pickupDeliveryMethod === "Самовывоз" ? "active" : ""
                          }
                          onClick={() => setPickupDeliveryMethod("Самовывоз")}
                        >
                          <i className="fa-solid fa-person-walking"></i>
                          {t.SelfPickup}
                        </button>

                        <button
                          type="button"
                          className={
                            pickupDeliveryMethod === "Доставка" ? "active" : ""
                          }
                          onClick={() => setPickupDeliveryMethod("Доставка")}
                        >
                          <i className="fa-solid fa-truck-fast"></i>
                          {t.Delivery}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="checkout-card">
              <div className="checkout-card-title">
                <i className="fa-solid fa-store"></i>
                <h3>{t.Store}</h3>
              </div>

              <div className="checkout-store-info">
                {business?.avatar && (
                  <img src={business.avatar} alt={business.name} />
                )}

                <div>
                  <strong>{business?.name || t.Store}</strong>

                  <span>
                    {t.Address}: {business?.adrescompany || t.NotSpecified}
                  </span>

                  <span>
                    {t.SellerPhone}: {seller?.numberphone || t.NotSpecified}
                  </span>

                  <span>
                    {t.SellerCity}: {seller?.city || t.NotSpecified}
                  </span>

                  <span>
                    {t.YourCity}: {user?.city || t.NotSpecified}
                  </span>
                </div>
              </div>
            </div>

            <div className="checkout-card">
              <div className="checkout-card-title">
                <i className="fa-solid fa-box"></i>
                <h3>{t.YourProducts}</h3>
              </div>

              <div className="checkout-products">
                {products.map((item, index) => (
                  <div
                    className="checkout-product"
                    key={`${item.id}-${item.color}-${item.size}-${index}`}
                  >
                    <img src={item.avatar} alt={item.name} />

                    <div className="checkout-product-info">
                      <strong>{item.name}</strong>

                      <span>
                        {t.Color}: {item.color}
                      </span>

                      <span>
                        {t.Size}: {item.size}
                      </span>

                      <span>
                        {t.Quantity}: {item.quantity} {t.Pieces}
                      </span>

                      <span>
                        {t.Weight}:{" "}
                        {(
                          Number(item.weight || 0) * Number(item.quantity || 1)
                        ).toFixed(2)}{" "}
                        {t.Kg}
                      </span>

                      <span>
                        {lang === "eng" ? "Branch" : "Филиал"}:{" "}
                        {item.fillial ||
                          (lang === "eng" ? "Not specified" : "Не указан")}
                      </span>
                    </div>

                    <strong className="checkout-product-price">
                      {formatPrice(Number(item.price) * Number(item.quantity))}{" "}
                      {t.Som}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="checkout-summary">
            <h3>{t.YourOrder}</h3>

            <div className="checkout-summary-row">
              <span>{t.ProductsLabel}</span>

              <strong>
                {products.reduce(
                  (sum, item) => sum + Number(item.quantity || 1),
                  0,
                )}{" "}
                {t.Pieces}
              </strong>
            </div>

            <div className="checkout-summary-row">
              <span>{t.TotalWeight}</span>

              <strong>
                {totalWeight.toFixed(2)} {t.Kg}
              </strong>
            </div>

            <div className="checkout-summary-row">
              <span>{t.ProductsCostWithCity}</span>

              <strong>
                {formatPrice(totalWithCityExtra)} {t.Som}
              </strong>
            </div>

            <div className="checkout-summary-row">
              <span>{t.DeliveryEstimate}</span>

              <strong>
                {formatPrice(deliveryPrice)} {t.Som}
              </strong>
            </div>

            <p className="checkout-delivery-note">{t.DeliveryNote}</p>

            <div className="checkout-balance">
              <span>{t.YourBalance}</span>

              <strong>
                {formatPrice(user?.balance)} {t.Som}
              </strong>
            </div>

            <div className="checkout-summary-total">
              <span>{t.ToPay}</span>

              <strong>
                {formatPrice(totalWithCityExtra)} {t.Som}
              </strong>
            </div>

            <button
              className="checkout-pay-button"
              onClick={payOrder}
              disabled={paying || !user || !seller}
            >
              {paying ? (
                t.Processing
              ) : (
                <>
                  <i className="fa-solid fa-lock"></i>
                  {t.PayOrder}
                </>
              )}
            </button>

            <p className="checkout-safe-text">{t.SafeText}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;
