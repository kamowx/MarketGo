import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { translations } from "../language/ChatsellerLanguage";

const USERS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/users";
const PRODUCTS_URL = "https://6af02a41b9925b27ce173abb.mockapi.io/products";
const CHATS_URL = "https://6b09a6496a4ecd58b007c788.mockapi.io/chats";
const BUSINESS_URL = "https://6aedd445a677fe0fc14f8ae2.mockapi.io/buisness";

function ChatSeller() {
  const lang = localStorage.getItem("language") || "rus";
  const t = translations[lang] || translations.rus;

  const navigate = useNavigate();
  const { id } = useParams();

  const [product, setProduct] = useState(null);
  const [user, setUser] = useState(null);
  const [counterpart, setCounterpart] = useState(null);
  const [chatRecord, setChatRecord] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [messageActionLoading, setMessageActionLoading] = useState(false);

  const isChatParticipant = (chat, userId) =>
    String(chat.userId) === String(userId) ||
    String(chat.mId) === String(userId);

  const getVipAutoReply = async (
    sellerId,
    oldMessages,
    buyerLanguage = "rus",
  ) => {
    try {
      const autoReplyMessages = oldMessages
        .filter(
          (item) => item.autoReply === true || item.type === "vip_auto_reply",
        )
        .filter((item) => {
          const date = new Date(item.createdAt);
          return !Number.isNaN(date.getTime());
        });

      const lastAutoReply = autoReplyMessages.reduce((latest, item) => {
        if (!latest) return item;

        return new Date(item.createdAt) > new Date(latest.createdAt)
          ? item
          : latest;
      }, null);

      if (lastAutoReply) {
        const lastDate = new Date(lastAutoReply.createdAt);
        const today = new Date();

        const sameDay =
          lastDate.getFullYear() === today.getFullYear() &&
          lastDate.getMonth() === today.getMonth() &&
          lastDate.getDate() === today.getDate();

        if (sameDay) return null;
      }

      const businessResponse = await axios.get(BUSINESS_URL);

      const business = businessResponse.data.find(
        (item) => String(item.userId) === String(sellerId),
      );

      if (!business?.vip) return null;

      const vipExpiration = new Date(business.vip);

      const vipActive =
        !Number.isNaN(vipExpiration.getTime()) &&
        vipExpiration.getTime() > Date.now();

      if (!vipActive) {
        await axios.put(`${BUSINESS_URL}/${business.id}`, {
          ...business,
          vip: "",
          autoReply: "",
          autoReplyRus: "",
          autoReplyEng: "",
        });

        return null;
      }

      const language = buyerLanguage === "eng" ? "eng" : "rus";

      const autoReplyText =
        language === "eng"
          ? String(business.autoReplyEng || "").trim() ||
            "Hello! Thank you for contacting our store. We will reply to you soon."
          : String(business.autoReplyRus || "").trim() ||
            "Здравствуйте! Спасибо за обращение в наш магазин. Мы скоро ответим вам.";

      return {
        id: `vip_${Date.now()}`,
        senderId: sellerId,
        text: autoReplyText,
        createdAt: new Date().toISOString(),
        read: false,
        autoReply: true,
        type: "vip_auto_reply",
      };
    } catch (error) {
      console.log("Ошибка проверки VIP:", error);
      return null;
    }
  };

  useEffect(() => {
    let active = true;

    const loadChat = async () => {
      try {
        const uid = localStorage.getItem("uid")?.replaceAll('"', "");

        if (!uid) {
          navigate("/");
          return;
        }

        const [productResponse, usersResponse, chatsResponse] =
          await Promise.all([
            axios.get(`${PRODUCTS_URL}/${id}`),
            axios.get(USERS_URL),
            axios.get(CHATS_URL),
          ]);

        if (!active) return;

        const currentProduct = productResponse.data;
        const users = usersResponse.data;

        const currentUser = users.find(
          (item) => String(item.uid).replaceAll('"', "") === String(uid),
        );

        if (!currentUser) {
          alert(t.UserNotFound);
          navigate("/");
          return;
        }

        const seller = users.find(
          (item) => String(item.id) === String(currentProduct.userId),
        );

        if (!seller) {
          alert(t.SellerNotFound);
          navigate(-1);
          return;
        }

        const allChats = chatsResponse.data;
        let existingChat = null;

        if (String(currentUser.id) !== String(currentProduct.userId)) {
          existingChat = allChats.find(
            (chat) =>
              String(chat.productId) === String(currentProduct.id) &&
              String(chat.userId) === String(currentUser.id) &&
              String(chat.mId) === String(currentProduct.userId),
          );
        } else {
          const sellerChats = allChats.filter(
            (chat) =>
              String(chat.productId) === String(currentProduct.id) &&
              String(chat.mId) === String(currentUser.id) &&
              isChatParticipant(chat, currentUser.id),
          );

          existingChat = sellerChats[0] || null;

          if (!existingChat) {
            alert(t.ChatNotCreatedByBuyer);
            navigate(-1);
            return;
          }
        }

        if (existingChat) {
          if (!isChatParticipant(existingChat, currentUser.id)) {
            alert(t.NoAccessToChat);
            navigate(-1);
            return;
          }

          if (String(existingChat.productId) !== String(currentProduct.id)) {
            alert(t.WrongChat);
            navigate(-1);
            return;
          }
        }

        const otherUserId =
          String(currentUser.id) === String(currentProduct.userId)
            ? existingChat?.userId
            : currentProduct.userId;

        const otherUser = users.find(
          (item) => String(item.id) === String(otherUserId),
        );

        let loadedMessages =
          existingChat && Array.isArray(existingChat.chat)
            ? existingChat.chat
            : [];

        if (existingChat) {
          let changed = false;

          loadedMessages = loadedMessages.map((item) => {
            const isIncoming = String(item.senderId) !== String(currentUser.id);

            if (isIncoming && item.read !== true) {
              changed = true;
              return { ...item, read: true };
            }

            return item;
          });

          if (changed) {
            const updatedChat = await axios.put(
              `${CHATS_URL}/${existingChat.id}`,
              {
                ...existingChat,
                chat: loadedMessages,
              },
            );

            existingChat = updatedChat.data;
            loadedMessages = Array.isArray(updatedChat.data.chat)
              ? updatedChat.data.chat
              : loadedMessages;
          }
        }

        if (!active) return;

        setProduct(currentProduct);
        setUser(currentUser);
        setCounterpart(otherUser || seller);
        setChatRecord(existingChat);
        setMessages(loadedMessages);
      } catch (error) {
        console.log("Ошибка загрузки чата:", error);
        alert(t.LoadChatError);
        navigate(-1);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadChat();

    return () => {
      active = false;
    };
  }, [id, navigate]);

  const startEditMessage = (item) => {
    if (String(item.senderId) !== String(user?.id)) return;
    if (item.deleted) return;

    setEditingId(String(item.id));
    setEditText(item.text || "");
  };

  const cancelEditMessage = () => {
    setEditingId(null);
    setEditText("");
  };

  const updateMessage = async (messageId) => {
    const text = editText.trim();

    if (!text || !chatRecord || messageActionLoading) return;

    try {
      setMessageActionLoading(true);

      const uid = localStorage.getItem("uid")?.replaceAll('"', "");

      if (!uid || String(user.uid).replaceAll('"', "") !== String(uid)) {
        alert(t.NotAuthorized);
        navigate("/");
        return;
      }

      const usersResponse = await axios.get(USERS_URL);

      const verifiedUser = usersResponse.data.find(
        (item) =>
          String(item.uid).replaceAll('"', "") === String(uid) &&
          String(item.id) === String(user.id),
      );

      if (!verifiedUser) {
        alert(t.UserNotVerified);
        navigate("/");
        return;
      }

      const response = await axios.get(`${CHATS_URL}/${chatRecord.id}`);
      const actualChat = response.data;

      if (
        !isChatParticipant(actualChat, verifiedUser.id) ||
        String(actualChat.productId) !== String(product.id)
      ) {
        alert(t.NoAccessToChat);
        navigate(-1);
        return;
      }

      if (
        String(actualChat.userId) !== String(chatRecord.userId) ||
        String(actualChat.mId) !== String(chatRecord.mId)
      ) {
        alert(t.ParticipantsChanged);
        navigate(-1);
        return;
      }

      const updatedMessages = (actualChat.chat || []).map((item) => {
        if (
          String(item.id) === String(messageId) &&
          String(item.senderId) === String(verifiedUser.id) &&
          !item.deleted
        ) {
          return {
            ...item,
            text,
            edited: true,
            editedAt: new Date().toISOString(),
          };
        }

        return item;
      });

      const updatedChat = await axios.put(`${CHATS_URL}/${actualChat.id}`, {
        ...actualChat,
        chat: updatedMessages,
      });

      setChatRecord(updatedChat.data);
      setMessages(updatedChat.data.chat || updatedMessages);
      cancelEditMessage();
    } catch (error) {
      console.log("Ошибка редактирования сообщения:", error);
      alert(t.UpdateMessageError);
    } finally {
      setMessageActionLoading(false);
    }
  };

  const deleteMessage = async (messageId) => {
    if (!chatRecord || messageActionLoading) return;

    if (!window.confirm(t.DeleteMessageConfirm)) return;

    try {
      setMessageActionLoading(true);

      const uid = localStorage.getItem("uid")?.replaceAll('"', "");

      if (!uid || String(user.uid).replaceAll('"', "") !== String(uid)) {
        alert(t.NotAuthorized);
        navigate("/");
        return;
      }

      const usersResponse = await axios.get(USERS_URL);

      const verifiedUser = usersResponse.data.find(
        (item) =>
          String(item.uid).replaceAll('"', "") === String(uid) &&
          String(item.id) === String(user.id),
      );

      if (!verifiedUser) {
        alert(t.UserNotVerified);
        navigate("/");
        return;
      }

      const response = await axios.get(`${CHATS_URL}/${chatRecord.id}`);
      const actualChat = response.data;

      if (
        !isChatParticipant(actualChat, verifiedUser.id) ||
        String(actualChat.productId) !== String(product.id)
      ) {
        alert(t.NoAccessToChat);
        navigate(-1);
        return;
      }

      if (
        String(actualChat.userId) !== String(chatRecord.userId) ||
        String(actualChat.mId) !== String(chatRecord.mId)
      ) {
        alert(t.ParticipantsChanged);
        navigate(-1);
        return;
      }

      const updatedMessages = (actualChat.chat || []).map((item) => {
        if (
          String(item.id) === String(messageId) &&
          String(item.senderId) === String(verifiedUser.id) &&
          !item.deleted
        ) {
          return {
            ...item,
            text: "Сообщение удалено",
            deleted: true,
            deletedAt: new Date().toISOString(),
          };
        }

        return item;
      });

      const updatedChat = await axios.put(`${CHATS_URL}/${actualChat.id}`, {
        ...actualChat,
        chat: updatedMessages,
      });

      setChatRecord(updatedChat.data);
      setMessages(updatedChat.data.chat || updatedMessages);

      if (String(editingId) === String(messageId)) {
        cancelEditMessage();
      }
    } catch (error) {
      console.log("Ошибка удаления сообщения:", error);
      alert(t.DeleteMessageError);
    } finally {
      setMessageActionLoading(false);
    }
  };

  const sendMessage = async (messageText = message) => {
    const text = messageText.trim();

    if (!text || !product || !user || sending) return;

    try {
      setSending(true);

      const uid = localStorage.getItem("uid")?.replaceAll('"', "");

      if (!uid || String(user.uid).replaceAll('"', "") !== String(uid)) {
        alert(t.NotAuthorized);
        navigate("/");
        return;
      }

      const usersResponse = await axios.get(USERS_URL);

      const verifiedUser = usersResponse.data.find(
        (item) =>
          String(item.uid).replaceAll('"', "") === String(uid) &&
          String(item.id) === String(user.id),
      );

      if (!verifiedUser) {
        alert(t.UserNotVerified);
        navigate("/");
        return;
      }

      const buyerLanguage =
        verifiedUser.language === "eng" || verifiedUser.language === "rus"
          ? verifiedUser.language
          : localStorage.getItem("language") === "eng"
            ? "eng"
            : "rus";

      let updatedMessages = [];
      let response;

      const newMessage = {
        id: Date.now().toString(),
        senderId: verifiedUser.id,
        text,
        createdAt: new Date().toISOString(),
        read: false,
      };

      if (chatRecord) {
        const chatResponse = await axios.get(`${CHATS_URL}/${chatRecord.id}`);

        const actualChat = chatResponse.data;

        if (!isChatParticipant(actualChat, verifiedUser.id)) {
          alert(t.NoAccessToChat);
          navigate(-1);
          return;
        }

        if (String(actualChat.productId) !== String(product.id)) {
          alert(t.ChatForAnotherProduct);
          navigate(-1);
          return;
        }

        if (
          String(actualChat.userId) !== String(chatRecord.userId) ||
          String(actualChat.mId) !== String(chatRecord.mId)
        ) {
          alert(t.ParticipantsChanged);
          navigate(-1);
          return;
        }

        const oldMessages = Array.isArray(actualChat.chat)
          ? actualChat.chat
          : [];

        updatedMessages = [...oldMessages, newMessage];

        if (String(verifiedUser.id) !== String(product.userId)) {
          const autoReply = await getVipAutoReply(
            product.userId,
            oldMessages,
            buyerLanguage,
          );

          if (autoReply) {
            updatedMessages.push(autoReply);
          }
        }

        response = await axios.put(`${CHATS_URL}/${actualChat.id}`, {
          ...actualChat,
          chat: updatedMessages,
        });
      } else {
        if (String(verifiedUser.id) === String(product.userId)) {
          alert(t.SellerCannotMessageSelf);
          return;
        }

        updatedMessages = [newMessage];

        const autoReply = await getVipAutoReply(
          product.userId,
          [],
          buyerLanguage,
        );

        if (autoReply) {
          updatedMessages.push(autoReply);
        }

        response = await axios.post(CHATS_URL, {
          firstname:
            verifiedUser.firstname ||
            verifiedUser.firstName ||
            verifiedUser.name ||
            "Покупатель",
          numberphone: verifiedUser.numberphone || "",
          userId: verifiedUser.id,
          mId: product.userId,
          productId: product.id,
          chat: updatedMessages,
        });
      }

      setChatRecord(response.data);
      setMessages(
        Array.isArray(response.data.chat)
          ? response.data.chat
          : updatedMessages,
      );
      setMessage("");
    } catch (error) {
      console.log("Ошибка отправки сообщения:", error);
      alert(t.SendMessageError);
    } finally {
      setSending(false);
    }
  };

  const formatDateTime = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getUserName = (person, fallback) =>
    person?.firstname || person?.firstName || person?.name || fallback;

  const getAvatar = (person) => person?.avatar || "";

  if (loading) {
    return <div className="chatseller-page">{t.LoadingChat}</div>;
  }

  if (!product || !user) {
    return <div className="chatseller-page">{t.LoadChatFailed}</div>;
  }

  const isSeller = String(user.id) === String(product.userId);

  const counterpartName = getUserName(
    counterpart,
    isSeller ? t.Buyer : t.Seller,
  );

  const counterpartAvatar = getAvatar(counterpart);

  const quickMessages =
    lang === "eng"
      ? [
          "Hello! Is this product available?",
          "What sizes are available?",
          "What colors are available?",
          "Can I order this product?",
          "When can you deliver?",
          "Thank you!",
        ]
      : [
          "Здравствуйте! Этот товар есть в наличии?",
          "Какие размеры есть?",
          "Какие цвета есть?",
          "Можно заказать этот товар?",
          "Когда сможете доставить?",
          "Спасибо!",
        ];

  return (
    <div className="chatseller-page">
      <header className="chatseller-header">
        <button
          className="chatseller-back"
          type="button"
          onClick={() => navigate(-1)}
        >
          <i className="fa-solid fa-arrow-left"></i>
        </button>

        <div className="chatseller-header-avatar">
          {counterpartAvatar ? (
            <img src={counterpartAvatar} alt={counterpartName} />
          ) : (
            <i className="fa-solid fa-user"></i>
          )}
        </div>

        <div className="chatseller-header-info">
          <h1>{counterpartName}</h1>
          <p>{isSeller ? t.Buyer : t.Seller}</p>
        </div>
      </header>

      <main className="chatseller-container">
        <section className="chatseller-product">
          <div className="chatseller-product-image">
            {product.avatar ? (
              <img src={product.avatar} alt={product.name} />
            ) : (
              <i className="fa-solid fa-image"></i>
            )}
          </div>

          <div className="chatseller-product-info">
            <span className="chatseller-product-label">{t.Product}</span>
            <h2>{product.name}</h2>

            <strong>
              {Number(product.price || 0).toLocaleString("ru-RU")} {t.Som}
            </strong>

            <p>
              {t.ProductId}: {product.id}
            </p>
          </div>
        </section>

        <section className="chatseller-chat">
          <div className="chatseller-chat-heading">
            <h2>{t.Chat}</h2>

            <span>
              {messages.length
                ? `${messages.length} ${t.MessagesCount}`
                : t.NewChat}
            </span>
          </div>

          <div className="chatseller-messages">
            {messages.length === 0 ? (
              <div className="chatseller-empty">
                <i className="fa-regular fa-comments"></i>
                <p>{t.WriteFirstMessage}</p>
              </div>
            ) : (
              messages.map((item, index) => {
                const isMyMessage = String(item.senderId) === String(user.id);

                const sender = isMyMessage ? user : counterpart;

                const senderName = getUserName(
                  sender,
                  isMyMessage ? t.You : counterpartName,
                );

                const senderAvatar = getAvatar(sender);

                return (
                  <div
                    className={`chatseller-message-row ${
                      isMyMessage
                        ? "chatseller-message-row-user"
                        : "chatseller-message-row-seller"
                    }`}
                    key={item.id || index}
                  >
                    <div className="chatseller-message-avatar">
                      {senderAvatar ? (
                        <img src={senderAvatar} alt={senderName} />
                      ) : (
                        <i className="fa-solid fa-user"></i>
                      )}
                    </div>

                    <div
                      className={`chatseller-message ${
                        isMyMessage
                          ? "chatseller-message-user"
                          : "chatseller-message-seller"
                      }`}
                    >
                      {String(editingId) === String(item.id) ? (
                        <div className="chatseller-edit-form">
                          <textarea
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            rows={3}
                            autoFocus
                          />

                          <div className="chatseller-edit-actions">
                            <button
                              type="button"
                              onClick={() => updateMessage(item.id)}
                              disabled={
                                !editText.trim() || messageActionLoading
                              }
                            >
                              {t.Save}
                            </button>

                            <button
                              type="button"
                              onClick={cancelEditMessage}
                              disabled={messageActionLoading}
                            >
                              {t.Cancel}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p
                          className={
                            item.deleted ? "chatseller-deleted-text" : ""
                          }
                        >
                          {item.deleted ? t.MessageDeleted : item.text}
                          {item.edited && !item.deleted && (
                            <span className="chatseller-edited-label">
                              {" "}
                              {t.Edited}
                            </span>
                          )}
                        </p>
                      )}

                      <div className="chatseller-message-meta">
                        <span>{formatDateTime(item.createdAt)}</span>

                        {isMyMessage && (
                          <span
                            className={`chatseller-read-status ${
                              item.read ? "is-read" : ""
                            }`}
                          >
                            {item.read ? t.Read : t.Unread}
                          </span>
                        )}

                        {isMyMessage &&
                          !item.deleted &&
                          String(editingId) !== String(item.id) && (
                            <span className="chatseller-message-actions">
                              <button
                                type="button"
                                onClick={() => startEditMessage(item)}
                                disabled={messageActionLoading}
                              >
                                {t.Edit}
                              </button>

                              <button
                                type="button"
                                onClick={() => deleteMessage(item.id)}
                                disabled={messageActionLoading}
                              >
                                {t.Delete}
                              </button>
                            </span>
                          )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="chatseller-quick-messages">
            {quickMessages.map((text, index) => (
              <button
                type="button"
                key={index}
                disabled={sending}
                onClick={() => sendMessage(text)}
              >
                {text}
              </button>
            ))}
          </div>

          <form
            className="chatseller-input-area"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <input
              type="text"
              placeholder={t.MessagePlaceholder}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={sending}
            />

            <button
              type="submit"
              aria-label={t.SendMessage}
              disabled={!message.trim() || sending}
            >
              <i className="fa-solid fa-paper-plane"></i>
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}

export default ChatSeller;
