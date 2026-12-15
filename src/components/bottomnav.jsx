import { NavLink } from "react-router-dom";
import { translations } from "../language/BottomnavLanguage";

function Bottomnav() {
  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang] || translations.rus;

  const menu = [
    {
      name: t.Home,
      icon: "fa-solid fa-house",
      path: "/home",
    },
    {
      name: t.Stores,
      icon: "fa-solid fa-store",
      path: "/stores",
    },
    {
      name: t.Messages,
      icon: "fa-solid fa-comment",
      path: "/chatmenu",
    },
    {
      name: t.Orders,
      icon: "fa-solid fa-box",
      path: "/myorders",
    },
    {
      name: t.Favorites,
      icon: "fa-solid fa-heart",
      path: "/favorites",
    },
    {
      name: t.Profile,
      icon: "fa-solid fa-user",
      path: "/profile",
    },
  ];

  return (
    <nav className="market-bottom-nav">
      {menu.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          className={({ isActive }) =>
            `market-bottom-item ${isActive ? "active" : ""}`
          }
        >
          <i className={item.icon}></i>
          <span>{item.name}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export default Bottomnav;
