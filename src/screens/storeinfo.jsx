import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { translations } from "../language/StoreinfoLanguage";

const USERS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/users";
const PRODUCTS_URL = "https://6af02a41b9925b27ce173abb.mockapi.io/products";
const BUSINESS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/buisness";

function Storeinfo() {
  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang] || translations.rus;

  const navigate = useNavigate();
  const { id } = useParams();

  const [store, setStore] = useState(null);
  const [seller, setSeller] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(12);

  useEffect(() => {
    let cancelled = false;

    const getStoreInfo = async () => {
      try {
        const storeResponse = await axios.get(`${BUSINESS_URL}/${id}`);
        const currentStore = storeResponse.data;

        if (cancelled) return;

        setStore(currentStore);

        const [usersResponse, productsResponse] = await Promise.all([
          axios.get(USERS_URL),
          axios.get(PRODUCTS_URL),
        ]);

        if (cancelled) return;

        const currentSeller = usersResponse.data.find(
          (item) => String(item.id) === String(currentStore.userId),
        );

        setSeller(currentSeller || null);

        const storeProducts = productsResponse.data.filter(
          (item) => String(item.userId) === String(currentStore.userId),
        );

        setProducts(storeProducts);
        setVisibleCount(12);
      } catch (error) {
        console.error("Ошибка загрузки магазина:", error);

        if (!cancelled) {
          alert(t.LoadStoreError);
          navigate("/stores");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    getStoreInfo();

    return () => {
      cancelled = true;
    };
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="storeinfo-page">
        <main className="storeinfo-container">
          <p>{t.LoadingStore}</p>
        </main>
      </div>
    );
  }

  if (!store) {
    return null;
  }

  return (
    <div className="storeinfo-page">
      <main className="storeinfo-container">
        <button className="storeinfo-back" onClick={() => navigate(-1)}>
          <i className="fa-solid fa-arrow-left"></i>
          {t.Back}
        </button>

        <div className="storeinfo-cover">
          <img
            src={store.avatar || "https://placehold.co/900x350?text=Store"}
            alt={store.name}
          />
        </div>

        <div className="storeinfo-main">
          <div className="storeinfo-name">
            <div>
              <span>{t.StoreLabel}</span>
              <h1>{store.name}</h1>
              <p>{store.category}</p>
            </div>

            <div className="storeinfo-rating">
              <i className="fa-solid fa-store"></i>
              {t.StoreBadge}
            </div>
          </div>

          <p className="storeinfo-description">
            {store.description || t.DefaultDescription}
          </p>

          <div className="storeinfo-details">
            <div>
              <i className="fa-solid fa-location-dot"></i>
              <section>
                <span>{t.StoreAddress}</span>
                <strong>{store.adrescompany || t.AddressNotSpecified}</strong>
              </section>
            </div>

            <div>
              <i className="fa-solid fa-user"></i>
              <section>
                <span>{t.Seller}</span>
                <strong>
                  {seller
                    ? `${seller.firstname || ""} ${seller.lastname || ""}`.trim()
                    : t.NotSpecified}
                </strong>
              </section>
            </div>

            <div>
              <i className="fa-solid fa-phone"></i>
              <section>
                <span>{t.SellerPhone}</span>
                <strong>{seller?.numberphone || t.NotSpecified}</strong>
              </section>
            </div>
          </div>
        </div>

        <div className="storeinfo-products-heading">
          <div>
            <span>{t.StoreCollection}</span>
            <h2>{t.AllProducts}</h2>
          </div>

          <p>
            {products.length} {t.ProductsCount}
          </p>
        </div>

        <div className="storeinfo-products">
          {products.length === 0 ? (
            <div className="storeinfo-empty">
              <i className="fa-solid fa-box-open"></i>
              <h3>{t.NoProductsTitle}</h3>
              <p>{t.NoProductsDesc}</p>
            </div>
          ) : (
            products.slice(0, visibleCount).map((product) => (
              <div className="storeinfo-product-card" key={product.id}>
                <div className="storeinfo-product-image">
                  <img
                    src={
                      product.avatar ||
                      "https://placehold.co/600x600?text=Product"
                    }
                    alt={product.name}
                  />
                </div>

                <div className="storeinfo-product-text">
                  <h3>{product.name}</h3>

                  <strong>
                    {Number(product.price || 0).toLocaleString("ru-RU")} {t.Som}
                  </strong>

                  <button onClick={() => navigate(`/product/${product.id}`)}>
                    {t.ViewProduct}
                    <i className="fa-solid fa-arrow-right"></i>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {products.length > visibleCount && (
          <button
            className="storeinfo-load-more"
            onClick={() => setVisibleCount((prev) => prev + 12)}
          >
            {lang === "eng" ? "Load more" : "Показать ещё"}
          </button>
        )}
      </main>
    </div>
  );
}

export default Storeinfo;
