import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { translations } from "../language/EditprofileLanguage";

const USER_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/users";

function Editprofile() {
  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang] || translations.rus;

  const navigate = useNavigate();

  const [user, setUser] = useState(null);

  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [adres, setAdres] = useState("");
  const [city, setCity] = useState("");
  const [photo, setPhoto] = useState("");

  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photoInput, setPhotoInput] = useState("");

  const [loading, setLoading] = useState(true);

  const getUser = async () => {
    try {
      let uid = localStorage.getItem("uid");

      if (!uid) {
        alert(t.SignInFirst);
        navigate("/signin");
        return;
      }

      try {
        uid = JSON.parse(uid);
      } catch (error) {}

      const response = await axios.get(USER_URL);

      const currentUser = response.data.find(
        (item) => String(item.uid) === String(uid),
      );

      if (!currentUser) {
        alert(t.UserNotFound);
        navigate("/signin");
        return;
      }

      if (currentUser.role === "admin") {
        navigate("/admin", { replace: true });
        return;
      }

      setUser(currentUser);

      setName(currentUser.firstname || "");
      setSurname(currentUser.lastname || "");
      setPhone(currentUser.numberphone || "");
      setEmail(currentUser.email || "");
      setCity(currentUser.city || "");
      setAdres(currentUser.adres || "");
      setPhoto(currentUser.avatar || "");
      setPhotoInput(currentUser.avatar || "");
    } catch (error) {
      console.error("Ошибка загрузки профиля:", error);
      alert(t.LoadDataError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getUser();
  }, []);

  const saveProfile = async () => {
    if (
      !name.trim() ||
      !surname.trim() ||
      !phone.trim() ||
      !email.trim() ||
      !city.trim()
    ) {
      alert(t.FillRequiredFields);
      return;
    }

    if (!user) {
      alert(t.UserNotFound);
      return;
    }

    try {
      const response = await axios.get(USER_URL);

      const emailExists = response.data.find(
        (item) =>
          item.id !== user.id &&
          item.email?.toLowerCase() === email.trim().toLowerCase(),
      );

      if (emailExists) {
        alert(t.EmailExists);
        return;
      }

      const phoneExists = response.data.find(
        (item) => item.id !== user.id && item.numberphone === phone.trim(),
      );

      if (phoneExists) {
        alert(t.PhoneExists);
        return;
      }

      await axios.put(`${USER_URL}/${user.id}`, {
        ...user,
        firstname: name.trim(),
        lastname: surname.trim(),
        numberphone: phone.trim(),
        email: email.trim(),
        adres: adres.trim(),
        city: city.trim(),
        avatar: photo,
      });

      alert(t.ProfileUpdated);
      navigate("/profile");
    } catch (error) {
      console.error("Ошибка сохранения профиля:", error);
      alert(t.SaveError);
    }
  };

  const openPhotoModal = () => {
    setPhotoInput(photo);
    setShowPhotoModal(true);
  };

  const savePhoto = () => {
    setPhoto(photoInput.trim());
    setShowPhotoModal(false);
  };

  if (loading) {
    return <div className="edit-profile-loading">{t.Loading}</div>;
  }

  return (
    <div className="edit-profile-page">
      <div className="edit-profile-container">
        {/* Назад */}
        <button
          className="edit-profile-back"
          onClick={() => navigate("/profile")}
        >
          <i className="fa-solid fa-arrow-left"></i>
        </button>

        <div className="edit-profile-header">
          <h2>{t.EditProfile}</h2>
          <p>{t.EditAccountInfo}</p>
        </div>

        <div className="edit-profile-avatar">
          <div className="edit-profile-avatar-img">
            {photo ? (
              <img src={photo} alt={t.ProfilePhotoAlt} />
            ) : (
              <i className="fa-solid fa-user"></i>
            )}
          </div>

          <button
            type="button"
            className="edit-photo-btn"
            onClick={openPhotoModal}
          >
            {t.ChangePhoto}
          </button>
        </div>
        <div className="edit-profile-form">
          <h3>{t.PersonalInfo}</h3>
          <div className="edit-profile-row">
            <div className="edit-profile-field">
              <label>{t.FirstName}</label>
              <input
                type="text"
                placeholder={t.FirstNamePlaceholder}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="edit-profile-field">
              <label>{t.LastName}</label>
              <input
                type="text"
                placeholder={t.LastNamePlaceholder}
                value={surname}
                onChange={(e) => setSurname(e.target.value)}
              />
            </div>

            <div className="edit-profile-field">
              <label>{t.PhoneNumber}</label>
              <input
                type="tel"
                placeholder={t.PhonePlaceholder}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="edit-profile-field">
              <label>{t.Email}</label>
              <input
                type="email"
                placeholder={t.EmailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="edit-profile-field">
              <label>{t.DeliveryAddress}</label>
              <input
                type="text"
                placeholder={t.AddressPlaceholder}
                value={adres}
                onChange={(e) => setAdres(e.target.value)}
              />
            </div>

            <div className="edit-profile-field">
              <label>{t.City}</label>
              <select
                name="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                id=""
                placeholder={t.AddressPlaceholder}
              >
                <option value="Ош">{t.Osh}</option>
                <option value="Бишкек">{t.Bishkek}</option>
              </select>
            </div>
            <br />
            <br />
            <button
              type="button"
              className="edit-profile-save"
              onClick={saveProfile}
            >
              {t.SaveChanges}
            </button>
            <a href="/profile" className="edit-profile-cancel">
              {t.Cancel}
            </a>
          </div>
        </div>
      </div>

      {showPhotoModal && (
        <div className="edit-photo-modal">
          <div className="edit-photo-modal-content">
            <h3>{t.ChangePhoto}</h3>

            <input
              type="text"
              placeholder={t.PhotoLinkPlaceholder}
              value={photoInput}
              onChange={(e) => setPhotoInput(e.target.value)}
            />

            <div className="edit-photo-modal-actions">
              <button type="button" onClick={() => setShowPhotoModal(false)}>
                {t.Cancel}
              </button>

              <button type="button" onClick={savePhoto}>
                {t.Save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Editprofile;
